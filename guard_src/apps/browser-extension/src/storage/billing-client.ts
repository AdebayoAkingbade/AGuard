import type { CommitmentLock } from "@aguard/domain";

const BILLING_URL = String(import.meta.env.VITE_AGUARD_BILLING_URL ?? "").replace(/\/$/, "");
const PUBLIC_KEY = String(import.meta.env.VITE_AGUARD_BILLING_PUBLIC_KEY ?? "");

export interface SignedLockStatus {
  v: 1;
  lockId: string;
  state: "SCHEDULED" | "ACTIVE" | "EXPIRED" | "RELEASED";
  startsAt: string;
  endsAt: string;
  feeKobo: number;
  currency: string;
  releasedAt?: string;
  receiptId?: string;
  issuedAt: string;
}

export function isBillingConfigured(): boolean {
  return BILLING_URL.startsWith("https://") && PUBLIC_KEY.length > 0;
}

/** Verifies an ES256 token from the billing service. Returns null for anything unverifiable. */
export async function verifySignedStatus(token: string, publicKeyBase64 = PUBLIC_KEY): Promise<SignedLockStatus | null> {
  try {
    const parts = token.split(".");
    const [body, signature] = parts;
    if (parts.length !== 2 || !body || !signature) return null;
    const key = await crypto.subtle.importKey(
      "spki",
      fromBase64(publicKeyBase64),
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"],
    );
    const valid = await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      key,
      fromBase64Url(signature),
      new TextEncoder().encode(body),
    );
    return valid ? (JSON.parse(new TextDecoder().decode(fromBase64Url(body))) as SignedLockStatus) : null;
  } catch {
    return null;
  }
}

/** A release is real only if the server signed it for this exact lock. */
export async function hasValidReleaseProof(lock: CommitmentLock): Promise<boolean> {
  if (!lock.serverProof) return false;
  const status = await verifySignedStatus(lock.serverProof);
  return status !== null && status.state === "RELEASED" && status.lockId === lock.id && status.receiptId !== undefined;
}

export async function createServerLock(endsAt: Date): Promise<{ lock: CommitmentLock; status: SignedLockStatus }> {
  const response = await fetch(`${BILLING_URL}/v1/locks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endsAt: endsAt.toISOString() }),
  });
  const json = (await response.json()) as { lockId?: string; lockToken?: string; status?: string; message?: string };
  if (!response.ok || !json.lockId || !json.lockToken || !json.status) {
    throw new Error(json.message ?? "Could not create the lock. Check your connection and try again.");
  }
  const status = await verifySignedStatus(json.status);
  if (!status || status.lockId !== json.lockId) {
    throw new Error("The server's response could not be verified.");
  }
  return {
    status,
    lock: {
      id: status.lockId,
      ownerId: "device",
      kind: "SELF",
      startsAt: status.startsAt,
      endsAt: status.endsAt,
      createdAt: status.issuedAt,
      earlyReleaseFeeMinor: status.feeKobo,
      currency: status.currency,
      serverToken: json.lockToken,
      serverProof: json.status,
      version: 1,
    },
  };
}

/** Pulls the latest signed status; returns the lock updated with any verified release. */
export async function refreshLockFromServer(lock: CommitmentLock): Promise<CommitmentLock> {
  if (!isBillingConfigured() || !lock.serverToken) return lock;
  try {
    const response = await fetch(`${BILLING_URL}/v1/locks/${lock.id}/status`, {
      headers: { Authorization: `Bearer ${lock.serverToken}` },
    });
    if (!response.ok) return lock;
    const { signedStatus } = (await response.json()) as { signedStatus?: string };
    const status = signedStatus ? await verifySignedStatus(signedStatus) : null;
    if (!signedStatus || !status || status.lockId !== lock.id) return lock;
    if (status.state === "RELEASED" && status.releasedAt && status.receiptId) {
      return { ...lock, serverProof: signedStatus, releasedAt: status.releasedAt, releaseReceiptId: status.receiptId, version: lock.version + 1 };
    }
    return { ...lock, serverProof: signedStatus };
  } catch {
    return lock; // offline: keep enforcing the local lock
  }
}

export async function startReleaseCheckout(lock: CommitmentLock, email: string): Promise<string> {
  if (!lock.serverToken) throw new Error("This lock has no server record, so it cannot be released by payment.");
  const response = await fetch(`${BILLING_URL}/v1/locks/${lock.id}/release-checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${lock.serverToken}` },
    body: JSON.stringify({ email }),
  });
  const json = (await response.json()) as { authorizationUrl?: string; message?: string };
  if (!response.ok || !json.authorizationUrl) {
    throw new Error(json.message ?? "Could not start the payment.");
  }
  return json.authorizationUrl;
}

function fromBase64(value: string): ArrayBuffer {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

function fromBase64Url(value: string): ArrayBuffer {
  return fromBase64(value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "="));
}

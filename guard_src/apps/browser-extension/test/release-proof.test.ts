// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateSigningKeyPair, signPayload } from "../../../services/billing/src/signing";

const keys = generateSigningKeyPair();
const { store, area } = vi.hoisted(() => {
  const data: Record<string, unknown> = {};
  return {
    store: data,
    area: {
      get: (key: string) => Promise.resolve(key in data ? { [key]: data[key] } : {}),
      set: (record: Record<string, unknown>) => {
        Object.assign(data, record);
        return Promise.resolve();
      },
    },
  };
});
vi.mock("webextension-polyfill", () => ({ default: { storage: { local: area, sync: area } } }));

const now = new Date("2026-12-20T12:00:00.000Z");
const base = {
  id: "lock-1",
  ownerId: "device",
  kind: "SELF" as const,
  startsAt: "2026-12-20T11:00:00.000Z",
  endsAt: "2027-01-20T11:00:00.000Z",
  createdAt: "2026-12-20T11:00:00.000Z",
  earlyReleaseFeeMinor: 300000,
  currency: "NGN",
  version: 1,
};
const status = (overrides: object = {}) => ({
  v: 1,
  lockId: "lock-1",
  state: "RELEASED",
  startsAt: base.startsAt,
  endsAt: base.endsAt,
  feeKobo: 300000,
  currency: "NGN",
  releasedAt: now.toISOString(),
  receiptId: "ref_1",
  issuedAt: now.toISOString(),
  ...overrides,
});

async function load() {
  vi.resetModules();
  vi.stubEnv("VITE_AGUARD_BILLING_URL", "https://billing.example.com");
  vi.stubEnv("VITE_AGUARD_BILLING_PUBLIC_KEY", keys.publicKeySpkiBase64);
  return {
    billing: await import("../src/storage/billing-client"),
    commitments: await import("../src/storage/commitment-storage"),
  };
}

describe("server-signed release proof", () => {
  beforeEach(() => {
    for (const key of Object.keys(store)) delete store[key];
  });

  it("verifies genuine proofs and rejects forged or foreign ones", async () => {
    const { billing } = await load();
    const good = signPayload(status(), keys.privateKeyPem);
    expect(await billing.verifySignedStatus(good)).toMatchObject({ state: "RELEASED", lockId: "lock-1" });

    const [body, sig] = good.split(".");
    const forgedBody = Buffer.from(JSON.stringify(status({ receiptId: "fake" }))).toString("base64url");
    expect(await billing.verifySignedStatus(`${forgedBody}.${sig}`)).toBeNull();
    expect(await billing.verifySignedStatus(`${body}.AAAA`)).toBeNull();
    const other = generateSigningKeyPair();
    expect(await billing.verifySignedStatus(signPayload(status(), other.privateKeyPem))).toBeNull();
    expect(await billing.verifySignedStatus("garbage")).toBeNull();
  });

  it("ignores a hand-edited release but accepts a signed one", async () => {
    const { commitments } = await load();
    await commitments.saveCommitmentLock({ ...base, releasedAt: now.toISOString(), releaseReceiptId: "fake" });
    const forged = await commitments.getCommitmentLock(now);
    expect(forged?.releasedAt).toBeUndefined();
    expect(await commitments.isProtectionLocked(now)).toBe(true);

    await commitments.saveCommitmentLock({
      ...base,
      releasedAt: now.toISOString(),
      releaseReceiptId: "ref_1",
      serverProof: signPayload(status(), keys.privateKeyPem),
    });
    expect((await commitments.getCommitmentLock(now))?.releasedAt).toBe(now.toISOString());
    expect(await commitments.isProtectionLocked(now)).toBe(false);
  });

  it("rejects a valid release proof that belongs to a different lock", async () => {
    const { commitments } = await load();
    await commitments.saveCommitmentLock({
      ...base,
      releasedAt: now.toISOString(),
      releaseReceiptId: "ref_1",
      serverProof: signPayload(status({ lockId: "someone-elses-lock" }), keys.privateKeyPem),
    });
    expect((await commitments.getCommitmentLock(now))?.releasedAt).toBeUndefined();
  });
});

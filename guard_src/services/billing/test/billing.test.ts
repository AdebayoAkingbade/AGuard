import { createHmac } from "node:crypto";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { BillingConfig } from "../src/config.js";
import type { PaystackGateway, PaystackVerifyResult } from "../src/paystack.js";
import { createBillingServer } from "../src/server.js";
import { BillingService, type SignedLockStatus } from "../src/service.js";
import { generateSigningKeyPair, verifyPayload } from "../src/signing.js";
import { SqliteStore } from "../src/store.js";

const keys = generateSigningKeyPair();
const SECRET = "sk_test_unit";
const config: BillingConfig = {
  port: 0,
  paystackSecretKey: SECRET,
  paystackBaseUrl: "https://paystack.invalid",
  callbackUrl: "https://app.example.com/paid",
  signingPrivateKeyPem: keys.privateKeyPem,
  dbPath: ":memory:",
  allowedOrigins: [],
  fee: { minKobo: 200_000, perDayKobo: 10_000, maxKobo: 5_000_000, currency: "NGN" },
};

class FakePaystack implements PaystackGateway {
  transactions = new Map<string, PaystackVerifyResult>();
  initialize: PaystackGateway["initialize"] = (input) => {
    this.transactions.set(input.reference, {
      status: "abandoned",
      amountKobo: input.amountKobo,
      currency: input.currency,
      reference: input.reference,
      lockId: input.lockId,
    });
    return Promise.resolve({ authorizationUrl: `https://checkout.paystack.com/${input.reference}`, reference: input.reference });
  };
  verify: PaystackGateway["verify"] = (reference) => {
    const found = this.transactions.get(reference);
    return found ? Promise.resolve(found) : Promise.reject(new Error("unknown"));
  };
  pay(reference: string, overrides: Partial<PaystackVerifyResult> = {}): void {
    const tx = this.transactions.get(reference);
    if (tx) this.transactions.set(reference, { ...tx, status: "success", ...overrides });
  }
}

let base = "";
let close: () => Promise<void>;
let paystack: FakePaystack;
let clock = new Date("2026-12-20T12:00:00.000Z");

beforeEach(async () => {
  paystack = new FakePaystack();
  clock = new Date("2026-12-20T12:00:00.000Z");
  const service = new BillingService({ config, store: new SqliteStore(":memory:"), paystack, now: () => clock });
  const server = createBillingServer(service, config);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  close = () => new Promise((resolve) => server.close(() => resolve()));
});
afterEach(async () => close());

interface ApiBody {
  reference: string;
  authorizationUrl: string;
  signedStatus: string;
  error?: string;
  lockId: string;
  lockToken: string;
  status: string;
  feeKobo: number;
}

async function api(path: string, init: RequestInit & { token?: string } = {}) {
  const { token, ...rest } = init;
  const response = await fetch(base + path, {
    ...rest,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(rest.headers ?? {}) },
  });
  return { status: response.status, body: (await response.json()) as ApiBody };
}

async function createLock(days = 30) {
  const endsAt = new Date(clock.getTime() + days * 86_400_000).toISOString();
  const created = await api("/v1/locks", { method: "POST", body: JSON.stringify({ endsAt }) });
  expect(created.status).toBe(201);
  return created.body;
}

const status = (token: string): SignedLockStatus | null => verifyPayload<SignedLockStatus>(token, keys.publicKeySpkiBase64);
const webhook = (reference: string, secret = SECRET) => {
  const raw = JSON.stringify({ event: "charge.success", data: { reference } });
  return api("/v1/webhooks/paystack", { method: "POST", body: raw, headers: { "x-paystack-signature": createHmac("sha512", secret).update(raw).digest("hex") } });
};

describe("billing service", () => {
  it("creates a lock with a server-computed fee and a verifiable signed status", async () => {
    const lock = await createLock(30);
    expect(lock.feeKobo).toBe(300_000);
    const parsed = status(lock.status);
    expect(parsed).toMatchObject({ lockId: lock.lockId, state: "ACTIVE", feeKobo: 300_000, currency: "NGN" });
    expect(parsed?.releasedAt).toBeUndefined();
  });

  it("rejects tampered or foreign signatures", async () => {
    const lock = await createLock();
    const [body, sig] = lock.status.split(".");
    const forged = Buffer.from(JSON.stringify({ ...status(lock.status), state: "RELEASED" })).toString("base64url");
    expect(status(`${forged}.${sig}`)).toBeNull();
    expect(status(`${body}.${generateSigningKeyPair().publicKeySpkiBase64.slice(0, 20)}`)).toBeNull();
    const other = generateSigningKeyPair();
    expect(verifyPayload(lock.status, other.publicKeySpkiBase64)).toBeNull();
  });

  it("validates lock length and requires the lock token", async () => {
    const tooLong = await api("/v1/locks", { method: "POST", body: JSON.stringify({ endsAt: new Date(clock.getTime() + 400 * 86_400_000).toISOString() }) });
    expect(tooLong.status).toBe(400);
    const lock = await createLock();
    expect((await api(`/v1/locks/${lock.lockId}/status`)).status).toBe(404);
    expect((await api(`/v1/locks/${lock.lockId}/status`, { token: "wrong" })).status).toBe(404);
    expect((await api(`/v1/locks/${lock.lockId}/status`, { token: lock.lockToken })).status).toBe(200);
  });

  it("releases only after Paystack confirms a sufficient payment (webhook path)", async () => {
    const lock = await createLock();
    const checkout = await api(`/v1/locks/${lock.lockId}/release-checkout`, { method: "POST", token: lock.lockToken, body: JSON.stringify({ email: "a@b.co" }) });
    expect(checkout.status).toBe(200);
    const reference = checkout.body.reference;
    expect(checkout.body.authorizationUrl).toContain(reference);

    // Opening checkout is not payment.
    let current = await api(`/v1/locks/${lock.lockId}/status`, { token: lock.lockToken });
    expect(status(current.body.signedStatus)?.state).toBe("ACTIVE");

    paystack.pay(reference);
    expect((await webhook(reference)).status).toBe(200);
    current = await api(`/v1/locks/${lock.lockId}/status`, { token: lock.lockToken });
    expect(status(current.body.signedStatus)).toMatchObject({ state: "RELEASED", receiptId: reference });

    // Replaying the webhook is harmless.
    expect((await webhook(reference)).status).toBe(200);
  });

  it("also releases via status polling when the webhook is delayed", async () => {
    const lock = await createLock();
    const checkout = await api(`/v1/locks/${lock.lockId}/release-checkout`, { method: "POST", token: lock.lockToken, body: JSON.stringify({ email: "a@b.co" }) });
    paystack.pay(checkout.body.reference);
    const current = await api(`/v1/locks/${lock.lockId}/status`, { token: lock.lockToken });
    expect(status(current.body.signedStatus)?.state).toBe("RELEASED");
  });

  it("rejects webhooks with a bad signature and never trusts the body", async () => {
    const lock = await createLock();
    const checkout = await api(`/v1/locks/${lock.lockId}/release-checkout`, { method: "POST", token: lock.lockToken, body: JSON.stringify({ email: "a@b.co" }) });
    const reference = checkout.body.reference;
    expect((await webhook(reference, "sk_test_wrong")).status).toBe(401);
    // Valid signature but Paystack says it was not paid: no release.
    expect((await webhook(reference)).status).toBe(200);
    const current = await api(`/v1/locks/${lock.lockId}/status`, { token: lock.lockToken });
    expect(status(current.body.signedStatus)?.state).toBe("ACTIVE");
  });

  it("does not release for an underpayment or wrong currency", async () => {
    for (const override of [{ amountKobo: 1_000 }, { currency: "USD" }]) {
      const lock = await createLock();
      const checkout = await api(`/v1/locks/${lock.lockId}/release-checkout`, { method: "POST", token: lock.lockToken, body: JSON.stringify({ email: "a@b.co" }) });
      const reference = checkout.body.reference;
      paystack.pay(reference, override);
      await webhook(reference).catch(() => undefined);
      const current = await api(`/v1/locks/${lock.lockId}/status`, { token: lock.lockToken });
      expect(status(current.body.signedStatus)?.state).toBe("ACTIVE");
    }
  });

  it("will not take payment for an expired lock and reports expiry", async () => {
    const lock = await createLock(1);
    clock = new Date(clock.getTime() + 2 * 86_400_000);
    const checkout = await api(`/v1/locks/${lock.lockId}/release-checkout`, { method: "POST", token: lock.lockToken, body: JSON.stringify({ email: "a@b.co" }) });
    expect(checkout.status).toBe(409);
    const current = await api(`/v1/locks/${lock.lockId}/status`, { token: lock.lockToken });
    expect(status(current.body.signedStatus)?.state).toBe("EXPIRED");
  });
});

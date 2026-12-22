import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import {
  commitmentState,
  computeReleaseFeeKobo,
  createCommitmentLock,
  releaseWithPayment,
  type CommitmentLock,
  type CommitmentState,
} from "@aguard/domain";
import type { BillingConfig } from "./config.js";
import { isValidPaystackSignature, type PaystackGateway } from "./paystack.js";
import { signPayload } from "./signing.js";
import type { SqliteStore, StoredLock } from "./store.js";

export class BillingError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export interface SignedLockStatus {
  v: 1;
  lockId: string;
  state: CommitmentState;
  startsAt: string;
  endsAt: string;
  feeKobo: number;
  currency: string;
  releasedAt?: string;
  receiptId?: string;
  issuedAt: string;
}

export interface BillingDeps {
  config: BillingConfig;
  store: SqliteStore;
  paystack: PaystackGateway;
  now?: () => Date;
}

const sha256 = (value: string): string => createHash("sha256").update(value).digest("hex");

export class BillingService {
  private readonly now: () => Date;

  constructor(private readonly deps: BillingDeps) {
    this.now = deps.now ?? (() => new Date());
  }

  computeFeeKobo(startsAt: Date, endsAt: Date): number {
    return computeReleaseFeeKobo(startsAt, endsAt, this.deps.config.fee);
  }

  createLock(input: { endsAt: string }): { lockId: string; lockToken: string; status: string; feeKobo: number } {
    const now = this.now();
    const endsAt = new Date(input.endsAt);
    const feeKobo = this.computeFeeKobo(now, endsAt);
    let lock: CommitmentLock;
    try {
      lock = createCommitmentLock(
        { id: randomUUID(), ownerId: "anonymous", kind: "SELF", startsAt: now, endsAt, earlyReleaseFeeMinor: feeKobo, currency: this.deps.config.fee.currency },
        now,
      );
    } catch (error) {
      throw new BillingError(400, "INVALID_LOCK", error instanceof Error ? error.message : "Invalid lock.");
    }
    const lockToken = randomBytes(32).toString("base64url");
    this.deps.store.insertLock({
      id: lock.id,
      tokenHash: sha256(lockToken),
      startsAt: lock.startsAt,
      endsAt: lock.endsAt,
      feeKobo,
      currency: lock.currency,
      createdAt: lock.createdAt,
      releasedAt: null,
      releaseReceiptId: null,
    });
    return { lockId: lock.id, lockToken, status: this.sign(this.requireLock(lock.id)), feeKobo };
  }

  async status(lockId: string, token: string): Promise<string> {
    const stored = this.authenticate(lockId, token);
    if (stored.releasedAt === null) {
      // Covers a delayed webhook: confirm any pending payment directly with Paystack.
      for (const payment of this.deps.store.pendingPaymentsFor(lockId)) {
        await this.confirmPayment(payment.reference).catch(() => undefined);
      }
    }
    return this.sign(this.requireLock(lockId));
  }

  async startReleaseCheckout(lockId: string, token: string, email: string): Promise<{ authorizationUrl: string; reference: string }> {
    const stored = this.authenticate(lockId, token);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      throw new BillingError(400, "INVALID_EMAIL", "A valid email is required for the receipt.");
    }
    if (commitmentState(this.toCommitment(stored), this.now()) !== "ACTIVE") {
      throw new BillingError(409, "NOT_ACTIVE", "This lock is not active, so there is nothing to release.");
    }
    const reference = `aguard_${lockId.slice(0, 8)}_${randomBytes(6).toString("hex")}`;
    const init = await this.deps.paystack.initialize({
      email,
      amountKobo: stored.feeKobo,
      currency: stored.currency,
      reference,
      callbackUrl: this.deps.config.callbackUrl,
      lockId,
    });
    this.deps.store.insertPayment({ reference, lockId, amountKobo: stored.feeKobo, status: "PENDING", createdAt: this.now().toISOString() });
    return init;
  }

  /** Returns true when the request was a genuine Paystack event (even if it changed nothing). */
  async handleWebhook(rawBody: string, signature: string | undefined): Promise<boolean> {
    if (!isValidPaystackSignature(rawBody, signature, this.deps.config.paystackSecretKey)) {
      return false;
    }
    const event = JSON.parse(rawBody) as { event?: string; data?: { reference?: string } };
    if (event.event === "charge.success" && event.data?.reference) {
      await this.confirmPayment(event.data.reference);
    }
    return true;
  }

  /** Never trusts the webhook body: asks Paystack, then checks amount, currency and ownership. */
  async confirmPayment(reference: string): Promise<boolean> {
    const payment = this.deps.store.getPayment(reference);
    if (!payment) return false;
    if (payment.status === "PAID") return true;

    const verified = await this.deps.paystack.verify(reference);
    if (verified.status !== "success") {
      if (verified.status === "failed" || verified.status === "abandoned") {
        this.deps.store.setPaymentStatus(reference, "FAILED");
      }
      return false;
    }
    const stored = this.requireLock(payment.lockId);
    if (verified.lockId !== undefined && verified.lockId !== stored.id) return false;
    if (verified.reference !== reference) return false;

    let released: CommitmentLock;
    try {
      released = releaseWithPayment(
        this.toCommitment(stored),
        { receiptId: reference, lockId: stored.id, status: "PAID", amountMinor: verified.amountKobo, currency: verified.currency },
        this.now(),
      );
    } catch {
      // Underpayment, wrong currency or already-released lock: record it and do not retry forever.
      this.deps.store.setPaymentStatus(reference, "FAILED");
      return false;
    }
    this.deps.store.markReleased(stored.id, released.releasedAt ?? this.now().toISOString(), reference);
    this.deps.store.setPaymentStatus(reference, "PAID");
    return true;
  }

  private authenticate(lockId: string, token: string): StoredLock {
    const stored = this.deps.store.getLock(lockId);
    const expected = Buffer.from(stored?.tokenHash ?? sha256("none"));
    const actual = Buffer.from(sha256(token));
    if (!stored || expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      throw new BillingError(404, "NOT_FOUND", "Lock not found.");
    }
    return stored;
  }

  private requireLock(id: string): StoredLock {
    const stored = this.deps.store.getLock(id);
    if (!stored) throw new BillingError(404, "NOT_FOUND", "Lock not found.");
    return stored;
  }

  private toCommitment(stored: StoredLock): CommitmentLock {
    return {
      id: stored.id,
      ownerId: "anonymous",
      kind: "SELF",
      startsAt: stored.startsAt,
      endsAt: stored.endsAt,
      createdAt: stored.createdAt,
      earlyReleaseFeeMinor: stored.feeKobo,
      currency: stored.currency,
      version: 1,
      ...(stored.releasedAt ? { releasedAt: stored.releasedAt } : {}),
      ...(stored.releaseReceiptId ? { releaseReceiptId: stored.releaseReceiptId } : {}),
    };
  }

  private sign(stored: StoredLock): string {
    const now = this.now();
    const payload: SignedLockStatus = {
      v: 1,
      lockId: stored.id,
      state: commitmentState(this.toCommitment(stored), now),
      startsAt: stored.startsAt,
      endsAt: stored.endsAt,
      feeKobo: stored.feeKobo,
      currency: stored.currency,
      issuedAt: now.toISOString(),
      ...(stored.releasedAt ? { releasedAt: stored.releasedAt } : {}),
      ...(stored.releaseReceiptId ? { receiptId: stored.releaseReceiptId } : {}),
    };
    return signPayload(payload, this.deps.config.signingPrivateKeyPem);
  }
}

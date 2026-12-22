/**
 * Commitment locks: a protection setting that, once set for a date range, cannot be weakened
 * until the range ends. Adults ("SELF") can only weaken it early by paying a release fee.
 * Child profiles ("PARENT") can only be weakened by the parent.
 *
 * This module is pure policy. It does NOT verify payments or sign anything: the backend must be
 * the source of truth for `releaseReceiptId` (see docs in the launch report). Client-side
 * enforcement alone is a speed bump, not a guarantee.
 */

export type CommitmentKind = "SELF" | "PARENT";
export type CommitmentState = "SCHEDULED" | "ACTIVE" | "EXPIRED" | "RELEASED";
export type CommitmentActor = "OWNER" | "PARENT";

export type CommitmentChangeKind =
  | "PAUSE_PROTECTION"
  | "WEAKEN_RULE"
  | "REMOVE_RULE"
  | "LIFT_SUSPENSION"
  | "SHORTEN_LOCK"
  | "CLEAR_LOCK"
  | "ADD_RULE"
  | "STRENGTHEN_RULE"
  | "EXTEND_LOCK";

export interface CommitmentLock {
  id: string;
  ownerId: string;
  kind: CommitmentKind;
  startsAt: string;
  endsAt: string;
  createdAt: string;
  /** Fee in minor currency units (cents/kobo). Must be > 0 for SELF locks, 0 for PARENT locks. */
  earlyReleaseFeeMinor: number;
  currency: string;
  releasedAt?: string;
  releaseReceiptId?: string;
  /** Secret that proves ownership to the billing service. Set only for server-backed locks. */
  serverToken?: string;
  /** Latest server-signed status for this lock; the only accepted evidence of an early release. */
  serverProof?: string;
  version: number;
}

export interface PaymentReceipt {
  receiptId: string;
  lockId: string;
  status: "PAID" | "PENDING" | "FAILED" | "REFUNDED";
  amountMinor: number;
  currency: string;
  paidAt?: string;
}

export type CommitmentErrorCode =
  | "INVALID_RANGE"
  | "RANGE_IN_PAST"
  | "RANGE_TOO_SHORT"
  | "RANGE_TOO_LONG"
  | "INVALID_FEE"
  | "RECEIPT_NOT_PAID"
  | "RECEIPT_MISMATCH"
  | "RECEIPT_INSUFFICIENT"
  | "NOT_ACTIVE"
  | "NOT_EXTENSION";

export class CommitmentError extends Error {
  readonly code: CommitmentErrorCode;

  constructor(code: CommitmentErrorCode, message: string) {
    super(message);
    this.name = "CommitmentError";
    this.code = code;
  }
}

export const MIN_COMMITMENT_MS = 60 * 60 * 1000;
export const MAX_COMMITMENT_MS = 365 * 24 * 60 * 60 * 1000;

export interface CreateCommitmentInput {
  id: string;
  ownerId: string;
  kind: CommitmentKind;
  startsAt: Date;
  endsAt: Date;
  earlyReleaseFeeMinor: number;
  currency: string;
}

export function createCommitmentLock(input: CreateCommitmentInput, now: Date): CommitmentLock {
  const start = input.startsAt.getTime();
  const end = input.endsAt.getTime();

  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    throw new CommitmentError("INVALID_RANGE", "End date must be after start date.");
  }
  if (end <= now.getTime()) {
    throw new CommitmentError("RANGE_IN_PAST", "The lock must end in the future.");
  }
  if (end - start < MIN_COMMITMENT_MS) {
    throw new CommitmentError("RANGE_TOO_SHORT", "A lock must last at least one hour.");
  }
  if (end - start > MAX_COMMITMENT_MS) {
    throw new CommitmentError("RANGE_TOO_LONG", "A lock cannot last longer than 365 days.");
  }

  const fee = input.earlyReleaseFeeMinor;
  if (!Number.isInteger(fee) || fee < 0) {
    throw new CommitmentError("INVALID_FEE", "Fee must be a non-negative whole number.");
  }
  if (input.kind === "SELF" && fee === 0) {
    throw new CommitmentError("INVALID_FEE", "A self-set lock needs an early-release fee above zero.");
  }
  if (input.kind === "PARENT" && fee !== 0) {
    throw new CommitmentError("INVALID_FEE", "Parents release child locks for free; fee must be zero.");
  }

  return {
    id: input.id,
    ownerId: input.ownerId,
    kind: input.kind,
    startsAt: input.startsAt.toISOString(),
    endsAt: input.endsAt.toISOString(),
    createdAt: now.toISOString(),
    earlyReleaseFeeMinor: fee,
    currency: input.currency.toUpperCase(),
    version: 1,
  };
}

export function commitmentState(lock: CommitmentLock, now: Date): CommitmentState {
  if (lock.releasedAt !== undefined) {
    return "RELEASED";
  }
  const t = now.getTime();
  if (t < Date.parse(lock.startsAt)) {
    return "SCHEDULED";
  }
  if (t >= Date.parse(lock.endsAt)) {
    return "EXPIRED";
  }
  return "ACTIVE";
}

export function isCommitmentActive(lock: CommitmentLock | null | undefined, now: Date): boolean {
  return lock != null && commitmentState(lock, now) === "ACTIVE";
}

export interface ChangeDecision {
  allowed: boolean;
  reason: string;
  /** What the person must do to proceed, when the change is denied. */
  requires?: "PAYMENT" | "PARENT";
}

const STRENGTHENING: ReadonlySet<CommitmentChangeKind> = new Set([
  "ADD_RULE",
  "STRENGTHEN_RULE",
  "EXTEND_LOCK",
]);

export function evaluateChange(
  lock: CommitmentLock | null | undefined,
  change: CommitmentChangeKind,
  actor: CommitmentActor,
  now: Date,
): ChangeDecision {
  if (!lock || commitmentState(lock, now) !== "ACTIVE") {
    return { allowed: true, reason: "No active lock." };
  }
  if (STRENGTHENING.has(change)) {
    return { allowed: true, reason: "Making protection stronger is always allowed." };
  }
  if (lock.kind === "PARENT") {
    return actor === "PARENT"
      ? { allowed: true, reason: "Parent may change a child's lock." }
      : { allowed: false, reason: "Only a parent can change this lock.", requires: "PARENT" };
  }
  return {
    allowed: false,
    reason: `Locked until ${lock.endsAt}. Early release requires paying the release fee.`,
    requires: "PAYMENT",
  };
}

export function extendLock(lock: CommitmentLock, newEndsAt: Date, now: Date): CommitmentLock {
  if (commitmentState(lock, now) !== "ACTIVE") {
    throw new CommitmentError("NOT_ACTIVE", "Only an active lock can be extended.");
  }
  if (newEndsAt.getTime() <= Date.parse(lock.endsAt)) {
    throw new CommitmentError("NOT_EXTENSION", "New end date must be later than the current one.");
  }
  if (newEndsAt.getTime() - Date.parse(lock.startsAt) > MAX_COMMITMENT_MS) {
    throw new CommitmentError("RANGE_TOO_LONG", "A lock cannot last longer than 365 days.");
  }
  return { ...lock, endsAt: newEndsAt.toISOString(), version: lock.version + 1 };
}

/** Applies an already server-verified payment receipt. Never trust a receipt you did not verify. */
export function releaseWithPayment(
  lock: CommitmentLock,
  receipt: PaymentReceipt,
  now: Date,
): CommitmentLock {
  if (commitmentState(lock, now) !== "ACTIVE") {
    throw new CommitmentError("NOT_ACTIVE", "Only an active lock can be released early.");
  }
  if (receipt.status !== "PAID") {
    throw new CommitmentError("RECEIPT_NOT_PAID", "Payment has not completed.");
  }
  if (
    receipt.lockId !== lock.id ||
    receipt.currency.toUpperCase() !== lock.currency ||
    lock.releaseReceiptId !== undefined
  ) {
    throw new CommitmentError("RECEIPT_MISMATCH", "Receipt does not match this lock.");
  }
  if (receipt.amountMinor < lock.earlyReleaseFeeMinor) {
    throw new CommitmentError("RECEIPT_INSUFFICIENT", "Payment is less than the release fee.");
  }
  return {
    ...lock,
    releasedAt: now.toISOString(),
    releaseReceiptId: receipt.receiptId,
    version: lock.version + 1,
  };
}

export function parentRelease(lock: CommitmentLock, now: Date): CommitmentLock {
  if (lock.kind !== "PARENT") {
    throw new CommitmentError("RECEIPT_MISMATCH", "Only parent locks can be released by a parent.");
  }
  if (commitmentState(lock, now) !== "ACTIVE") {
    throw new CommitmentError("NOT_ACTIVE", "Only an active lock can be released.");
  }
  return { ...lock, releasedAt: now.toISOString(), version: lock.version + 1 };
}

/**
 * Cross-device merge (e.g. Chrome sync): strictest wins, so editing one device's storage
 * cannot shorten a lock set on another. A release only wins if it carries a receipt (or is a
 * parent release).
 */
export function mergeCommitmentLocks(
  local: CommitmentLock | null,
  remote: CommitmentLock | null,
  now: Date,
): CommitmentLock | null {
  if (!local) return remote;
  if (!remote) return local;
  if (local.id !== remote.id) {
    const localActive = isCommitmentActive(local, now);
    const remoteActive = isCommitmentActive(remote, now);
    if (localActive !== remoteActive) return localActive ? local : remote;
    return Date.parse(local.endsAt) >= Date.parse(remote.endsAt) ? local : remote;
  }

  const legitimateRelease = (lock: CommitmentLock) =>
    lock.releasedAt !== undefined && (lock.releaseReceiptId !== undefined || lock.kind === "PARENT");
  const released = [local, remote].find(legitimateRelease);
  if (released) return released;

  const latestEnd = Date.parse(local.endsAt) >= Date.parse(remote.endsAt) ? local : remote;
  const stripped: CommitmentLock = { ...latestEnd };
  delete stripped.releasedAt;
  delete stripped.releaseReceiptId;
  stripped.version = Math.max(local.version, remote.version);
  return stripped;
}

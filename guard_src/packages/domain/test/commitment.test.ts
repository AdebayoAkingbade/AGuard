import { describe, expect, it } from "vitest";
import {
  CommitmentError,
  commitmentState,
  createCommitmentLock,
  evaluateChange,
  extendLock,
  mergeCommitmentLocks,
  parentRelease,
  releaseWithPayment,
  type CommitmentLock,
} from "../src/commitment.js";

const now = new Date("2026-12-20T12:00:00.000Z");
const day = 24 * 60 * 60 * 1000;

function selfLock(overrides: Partial<CommitmentLock> = {}): CommitmentLock {
  return {
    ...createCommitmentLock(
      {
        id: "lock-1",
        ownerId: "u1",
        kind: "SELF",
        startsAt: now,
        endsAt: new Date(now.getTime() + 30 * day),
        earlyReleaseFeeMinor: 2000,
        currency: "usd",
      },
      now,
    ),
    ...overrides,
  };
}

describe("createCommitmentLock", () => {
  it("rejects invalid ranges, fees and kinds", () => {
    const base = {
      id: "x",
      ownerId: "u",
      kind: "SELF" as const,
      startsAt: now,
      endsAt: new Date(now.getTime() + day),
      earlyReleaseFeeMinor: 500,
      currency: "USD",
    };
    expect(() => createCommitmentLock({ ...base, endsAt: now }, now)).toThrow(CommitmentError);
    expect(() => createCommitmentLock({ ...base, endsAt: new Date(now.getTime() + 400 * day) }, now)).toThrow(/365/);
    expect(() => createCommitmentLock({ ...base, earlyReleaseFeeMinor: 0 }, now)).toThrow(/fee/);
    expect(() => createCommitmentLock({ ...base, kind: "PARENT" }, now)).toThrow(/zero/);
    expect(() => createCommitmentLock({ ...base, endsAt: new Date(now.getTime() + 1000) }, now)).toThrow(/hour/);
  });
});

describe("evaluateChange", () => {
  it("denies weakening an active self lock and demands payment", () => {
    const d = evaluateChange(selfLock(), "PAUSE_PROTECTION", "OWNER", now);
    expect(d).toMatchObject({ allowed: false, requires: "PAYMENT" });
  });

  it("always allows strengthening", () => {
    expect(evaluateChange(selfLock(), "ADD_RULE", "OWNER", now).allowed).toBe(true);
    expect(evaluateChange(selfLock(), "EXTEND_LOCK", "OWNER", now).allowed).toBe(true);
  });

  it("allows changes with no lock, after expiry, or before it starts", () => {
    expect(evaluateChange(null, "PAUSE_PROTECTION", "OWNER", now).allowed).toBe(true);
    const later = new Date(now.getTime() + 31 * day);
    expect(evaluateChange(selfLock(), "PAUSE_PROTECTION", "OWNER", later).allowed).toBe(true);
    const future = selfLock({ startsAt: new Date(now.getTime() + day).toISOString() });
    expect(commitmentState(future, now)).toBe("SCHEDULED");
    expect(evaluateChange(future, "PAUSE_PROTECTION", "OWNER", now).allowed).toBe(true);
  });

  it("lets only the parent change a child's lock", () => {
    const lock: CommitmentLock = { ...selfLock(), kind: "PARENT", earlyReleaseFeeMinor: 0 };
    expect(evaluateChange(lock, "PAUSE_PROTECTION", "OWNER", now)).toMatchObject({ allowed: false, requires: "PARENT" });
    expect(evaluateChange(lock, "PAUSE_PROTECTION", "PARENT", now).allowed).toBe(true);
    expect(commitmentState(parentRelease(lock, now), now)).toBe("RELEASED");
  });
});

describe("releaseWithPayment", () => {
  const paid = { receiptId: "r1", lockId: "lock-1", status: "PAID" as const, amountMinor: 2000, currency: "USD" };

  it("releases only with a matching, sufficient, paid receipt", () => {
    expect(commitmentState(releaseWithPayment(selfLock(), paid, now), now)).toBe("RELEASED");
    expect(() => releaseWithPayment(selfLock(), { ...paid, status: "PENDING" }, now)).toThrow(/Payment/);
    expect(() => releaseWithPayment(selfLock(), { ...paid, amountMinor: 1999 }, now)).toThrow(/less/);
    expect(() => releaseWithPayment(selfLock(), { ...paid, lockId: "other" }, now)).toThrow(/match/);
    expect(() => releaseWithPayment(selfLock(), { ...paid, currency: "NGN" }, now)).toThrow(/match/);
  });
});

describe("extendLock and mergeCommitmentLocks", () => {
  it("extends but never shortens", () => {
    const lock = selfLock();
    expect(extendLock(lock, new Date(now.getTime() + 60 * day), now).version).toBe(2);
    expect(() => extendLock(lock, new Date(now.getTime() + 10 * day), now)).toThrow(/later/);
  });

  it("strictest lock wins across devices and forged releases are ignored", () => {
    const strict = selfLock();
    const shortened = selfLock({ endsAt: new Date(now.getTime() + 2 * day).toISOString() });
    expect(mergeCommitmentLocks(shortened, strict, now)?.endsAt).toBe(strict.endsAt);

    const forged = selfLock({ releasedAt: now.toISOString() });
    const merged = mergeCommitmentLocks(forged, strict, now);
    expect(merged && commitmentState(merged, now)).toBe("ACTIVE");

    const real = selfLock({ releasedAt: now.toISOString(), releaseReceiptId: "r1" });
    const mergedReal = mergeCommitmentLocks(real, strict, now);
    expect(mergedReal && commitmentState(mergedReal, now)).toBe("RELEASED");
  });
});

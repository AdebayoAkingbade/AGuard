import {
  commitmentState,
  isCommitmentActive,
  mergeCommitmentLocks,
  type CommitmentLock,
} from "@aguard/domain";
import browser from "webextension-polyfill";
import { hasValidReleaseProof, isBillingConfigured, refreshLockFromServer } from "./billing-client";

const KEY = "aguard.commitment.v1";

/**
 * Reads the lock from local storage and Chrome Sync storage and merges them (strictest wins),
 * so a lock set in one Chrome profile applies on every signed-in device. Client-side only:
 * uninstalling the extension or using another browser bypasses it until the backend enforces it.
 */
export async function getCommitmentLock(now = new Date()): Promise<CommitmentLock | null> {
  const [local, synced] = await Promise.all([read(browser.storage.local), read(syncArea())]);
  let merged = mergeCommitmentLocks(local, synced, now);
  if (merged && isBillingConfigured() && merged.releasedAt !== undefined && !(await hasValidReleaseProof(merged))) {
    // Release without a server-signed proof is treated as tampering: ignore it.
    const rest = { ...merged };
    delete rest.releasedAt;
    delete rest.releaseReceiptId;
    merged = rest;
  }
  if (merged && JSON.stringify(merged) !== JSON.stringify(local)) {
    await write(browser.storage.local, merged);
  }
  return merged;
}

export async function saveCommitmentLock(lock: CommitmentLock): Promise<void> {
  await Promise.all([write(browser.storage.local, lock), write(syncArea(), lock)]);
}

export async function isProtectionLocked(now = new Date()): Promise<boolean> {
  return isCommitmentActive(await getCommitmentLock(now), now);
}

export async function describeLock(now = new Date()): Promise<{
  state: ReturnType<typeof commitmentState>;
  endsAt: string;
  feeMinor: number;
  currency: string;
} | null> {
  const lock = await getCommitmentLock(now);
  return lock
    ? {
        state: commitmentState(lock, now),
        endsAt: lock.endsAt,
        feeMinor: lock.earlyReleaseFeeMinor,
        currency: lock.currency,
      }
    : null;
}

export function isCommitmentStorageKey(key: string): boolean {
  return key === KEY;
}

function syncArea(): typeof browser.storage.local | null {
  return (browser.storage as { sync?: typeof browser.storage.local }).sync ?? null;
}

async function read(area: typeof browser.storage.local | null): Promise<CommitmentLock | null> {
  if (!area) return null;
  try {
    const record = await area.get(KEY);
    const value: unknown = record[KEY];
    return isLock(value) ? value : null;
  } catch {
    return null;
  }
}

async function write(area: typeof browser.storage.local | null, lock: CommitmentLock): Promise<void> {
  if (!area) return;
  try {
    await area.set({ [KEY]: lock });
  } catch {
    // Sync quota or offline: local copy still enforces; merge repairs on next read.
  }
}

function isLock(value: unknown): value is CommitmentLock {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    (v.kind === "SELF" || v.kind === "PARENT") &&
    typeof v.startsAt === "string" &&
    typeof v.endsAt === "string" &&
    typeof v.earlyReleaseFeeMinor === "number" &&
    typeof v.currency === "string" &&
    typeof v.version === "number"
  );
}

/** Asks the billing service for the latest status (e.g. after paying) and stores any verified release. */
export async function syncLockWithServer(now = new Date()): Promise<CommitmentLock | null> {
  const current = await getCommitmentLock(now);
  if (!current || current.releasedAt !== undefined) return current;
  const updated = await refreshLockFromServer(current);
  if (updated !== current) await saveCommitmentLock(updated);
  return updated;
}

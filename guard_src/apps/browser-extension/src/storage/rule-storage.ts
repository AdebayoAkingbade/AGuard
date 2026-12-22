import type { DecisionRecord, ExtensionRuleSyncResponse, FilterRule } from "@aguard/domain";
import browser from "webextension-polyfill";
import { describeLock } from "./commitment-storage";

const STORAGE_KEYS = {
  decisions: "aguard.decisions.v1",
  paused: "aguard.paused.v1",
  rules: "aguard.rules.v1",
  syncMetadata: "aguard.sync-metadata.v1",
} as const;

const MAX_LOCAL_DECISIONS = 200;

export interface SyncMetadata {
  profileId: string;
  profileVersion: number;
  policyVersion: string;
  syncedAt: string;
}

export async function getRules(): Promise<FilterRule[]> {
  const record = await readStorageRecord(STORAGE_KEYS.rules);
  const value = record[STORAGE_KEYS.rules];
  return isFilterRuleArray(value) ? value : [];
}

export async function setSyncedRules(sync: ExtensionRuleSyncResponse): Promise<void> {
  await writeStorageRecord({
    [STORAGE_KEYS.rules]: sync.rules,
    [STORAGE_KEYS.syncMetadata]: {
      profileId: sync.profileId,
      profileVersion: sync.profileVersion,
      policyVersion: sync.policyVersion,
      syncedAt: sync.syncedAt,
    } satisfies SyncMetadata,
  });
}

export async function getSyncMetadata(): Promise<SyncMetadata | null> {
  const record = await readStorageRecord(STORAGE_KEYS.syncMetadata);
  const value = record[STORAGE_KEYS.syncMetadata];
  return isSyncMetadata(value) ? value : null;
}

export async function appendDecision(record: DecisionRecord): Promise<void> {
  const decisions = await getRecentDecisions();
  await writeStorageRecord({
    [STORAGE_KEYS.decisions]: [record, ...decisions].slice(0, MAX_LOCAL_DECISIONS),
  });
}

export async function getRecentDecisions(): Promise<DecisionRecord[]> {
  const record = await readStorageRecord(STORAGE_KEYS.decisions);
  const value = record[STORAGE_KEYS.decisions];
  return isDecisionRecordArray(value) ? value : [];
}

export async function isFilteringPaused(): Promise<boolean> {
  const record = await readStorageRecord(STORAGE_KEYS.paused);
  return record[STORAGE_KEYS.paused] === true;
}

export class ProtectionLockedError extends Error {
  constructor(readonly endsAt: string) {
    super(`Protection is locked until ${new Date(endsAt).toLocaleString()}.`);
    this.name = "ProtectionLockedError";
  }
}

export async function setFilteringPaused(paused: boolean): Promise<void> {
  if (paused) {
    const lock = await describeLock();
    if (lock?.state === "ACTIVE") {
      throw new ProtectionLockedError(lock.endsAt);
    }
  }
  await writeStorageRecord({ [STORAGE_KEYS.paused]: paused });
}

export function isRulesStorageKey(key: string): boolean {
  return key === STORAGE_KEYS.rules || key === STORAGE_KEYS.paused;
}

export function isExtensionContextInvalidated(caught: unknown): boolean {
  return caught instanceof Error && caught.message.includes("Extension context invalidated");
}

async function readStorageRecord(key: string): Promise<Record<string, unknown>> {
  try {
    return await browser.storage.local.get(key);
  } catch (caught) {
    if (isExtensionContextInvalidated(caught)) {
      return {};
    }

    throw caught;
  }
}

async function writeStorageRecord(record: Record<string, unknown>): Promise<void> {
  try {
    await browser.storage.local.set(record);
  } catch (caught) {
    if (isExtensionContextInvalidated(caught)) {
      return;
    }

    throw caught;
  }
}

function isFilterRuleArray(value: unknown): value is FilterRule[] {
  return Array.isArray(value) && value.every(isFilterRule);
}

function isFilterRule(value: unknown): value is FilterRule {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === "string" &&
    typeof value.profileId === "string" &&
    typeof value.type === "string" &&
    typeof value.value === "string" &&
    typeof value.normalizedValue === "string" &&
    typeof value.action === "string" &&
    typeof value.priority === "number" &&
    typeof value.enabled === "boolean" &&
    Array.isArray(value.platformScope) &&
    Array.isArray(value.languageScope)
  );
}

function isDecisionRecordArray(value: unknown): value is DecisionRecord[] {
  return Array.isArray(value) && value.every(isRecord);
}

function isSyncMetadata(value: unknown): value is SyncMetadata {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.profileId === "string" &&
    typeof value.profileVersion === "number" &&
    typeof value.policyVersion === "string" &&
    typeof value.syncedAt === "string"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

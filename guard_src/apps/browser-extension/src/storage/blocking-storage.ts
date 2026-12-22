import {
  buildBlockRules,
  evaluateChange,
  isCommitmentActive,
  resolveBlockedDomains,
  weakensSelection,
  type BlockSelection,
} from "@aguard/domain";
import browser from "webextension-polyfill";
import { getCommitmentLock } from "./commitment-storage";

const KEY = "aguard.blocking.v1";
export const BLOCKED_PAGE_PATH = "/src/blocked/blocked.html";

export async function getBlockSelection(): Promise<BlockSelection> {
  const record = await browser.storage.local.get(KEY);
  const value = record[KEY] as Partial<BlockSelection> | undefined;
  return { presets: value?.presets ?? [], custom: value?.custom ?? [] };
}

/** Adding sites is always allowed. Removing any is refused while a lock is active. */
export async function setBlockSelection(next: BlockSelection, now = new Date()): Promise<void> {
  const current = await getBlockSelection();
  const lock = await getCommitmentLock(now);
  if (weakensSelection(current, next) && !evaluateChange(lock, "REMOVE_RULE", "OWNER", now).allowed) {
    throw new Error("Blocked sites are locked until your lock ends.");
  }
  await browser.storage.local.set({ [KEY]: next });
  await applyBlocking(now);
}

/** Makes Chrome's network rules match the saved selection. Safe to call often. */
export async function applyBlocking(now = new Date()): Promise<void> {
  const selection = await getBlockSelection();
  const rules = buildBlockRules(resolveBlockedDomains(selection), BLOCKED_PAGE_PATH);
  const existing = await browser.declarativeNetRequest.getDynamicRules();
  await browser.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: existing.map((rule) => rule.id),
    addRules: rules,
  });
  void now;
}

export async function isBlockingLocked(now = new Date()): Promise<boolean> {
  return isCommitmentActive(await getCommitmentLock(now), now);
}

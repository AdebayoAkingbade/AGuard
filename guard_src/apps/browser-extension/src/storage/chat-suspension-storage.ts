import { isSuspended, type ChatSuspension } from "@aguard/domain";
import browser from "webextension-polyfill";

const KEY = "aguard.chat-suspensions.v1";
const MAX_RECORDS = 500;

type SuspensionMap = Record<string, ChatSuspension>;

export async function getSuspensions(): Promise<SuspensionMap> {
  const record = await browser.storage.local.get(KEY);
  const value: unknown = record[KEY];
  return typeof value === "object" && value !== null ? (value as SuspensionMap) : {};
}

export async function getSuspension(threadKey: string): Promise<ChatSuspension | null> {
  return (await getSuspensions())[threadKey] ?? null;
}

export async function saveSuspension(suspension: ChatSuspension, now = new Date()): Promise<void> {
  const all = await getSuspensions();
  const live = Object.fromEntries(Object.entries(all).filter(([, s]) => isSuspended(s, now)));
  live[suspension.threadKey] = suspension;
  const trimmed = Object.entries(live)
    .sort(([, a], [, b]) => Date.parse(b.suspendedAt) - Date.parse(a.suspendedAt))
    .slice(0, MAX_RECORDS);
  await browser.storage.local.set({ [KEY]: Object.fromEntries(trimmed) });
}

const ENABLED_KEY = "aguard.chat-guard.enabled.v1";

/** Reading private chats is opt-in: off until the person turns it on. */
export async function isChatGuardEnabled(): Promise<boolean> {
  const record = await browser.storage.local.get(ENABLED_KEY);
  return record[ENABLED_KEY] === true;
}

export async function setChatGuardEnabled(enabled: boolean): Promise<void> {
  if (!enabled) {
    const { describeLock } = await import("./commitment-storage");
    const lock = await describeLock();
    if (lock?.state === "ACTIVE") {
      throw new Error(`Chat guard is locked on until ${new Date(lock.endsAt).toLocaleString()}.`);
    }
  }
  await browser.storage.local.set({ [ENABLED_KEY]: enabled });
}

import { createAguardApiClient } from "@aguard/api-client";
import browser from "webextension-polyfill";
import { setSyncedRules } from "../storage/rule-storage";

const DEFAULT_API_BASE_URL = "http://localhost:8080";
const SYNC_ALARM = "aguard-sync-rules";

interface RuntimeMessage {
  type?: string;
}

const client = createAguardApiClient({
  baseUrl: extensionApiBaseUrl(),
});

browser.runtime.onInstalled.addListener(() => {
  void browser.alarms.create(SYNC_ALARM, { periodInMinutes: 15 });
  void syncRules();
});

browser.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === SYNC_ALARM) {
    void syncRules();
  }
});

browser.runtime.onMessage.addListener((message: unknown) => {
  if (isRuntimeMessage(message) && message.type === "AGUARD_SYNC_RULES") {
    return syncRules();
  }

  return undefined;
});

function isRuntimeMessage(message: unknown): message is RuntimeMessage {
  return typeof message === "object" && message !== null;
}

async function syncRules(): Promise<{ ok: boolean; error?: string }> {
  try {
    const sync = await client.getExtensionRules();
    await setSyncedRules(sync);
    return { ok: true };
  } catch (caught) {
    return { ok: false, error: caught instanceof Error ? caught.message : "Rule sync failed." };
  }
}

function extensionApiBaseUrl(): string {
  const configuredBaseUrl: unknown = import.meta.env.VITE_AGUARD_API_BASE_URL;
  return typeof configuredBaseUrl === "string" && configuredBaseUrl.length > 0
    ? configuredBaseUrl
    : DEFAULT_API_BASE_URL;
}

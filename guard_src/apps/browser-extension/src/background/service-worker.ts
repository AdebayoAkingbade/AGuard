import { createAguardApiClient } from "@aguard/api-client";
import browser from "webextension-polyfill";
import {
  getExtensionAccessToken,
  getExtensionAuthSnapshot,
  isExtensionAuthEnabled,
  loginWithExtension,
  logoutExtension,
} from "../auth/extension-auth";
import { applyBlocking } from "../storage/blocking-storage";
import { syncLockWithServer } from "../storage/commitment-storage";
import { setSyncedRules } from "../storage/rule-storage";

const DEFAULT_API_BASE_URL = "http://localhost:8080";
const SYNC_ALARM = "aguard-sync-rules";
const ENFORCE_ALARM = "aguard-enforce";

interface RuntimeMessage {
  type?: string;
}

const client = createAguardApiClient({
  baseUrl: extensionApiBaseUrl(),
  accessToken: () => getExtensionAccessToken(),
});

browser.runtime.onInstalled.addListener(() => {
  void browser.alarms.create(SYNC_ALARM, { periodInMinutes: 15 });
  void browser.alarms.create(ENFORCE_ALARM, { periodInMinutes: 1 });
  void syncRules();
  void enforce();
});

browser.runtime.onStartup.addListener(() => {
  void browser.alarms.create(ENFORCE_ALARM, { periodInMinutes: 1 });
  void enforce();
});

/** Keeps the lock in step with the billing service (picks up payments) and re-applies site blocking. */
async function enforce(): Promise<void> {
  try {
    await syncLockWithServer();
    await applyBlocking();
  } catch {
    // Never let a transient failure stop the next tick.
  }
}

browser.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === SYNC_ALARM) {
    void syncRules();
  }
  if (alarm.name === ENFORCE_ALARM) {
    void enforce();
  }
});

browser.runtime.onMessage.addListener((message: unknown) => {
  if (!isRuntimeMessage(message)) {
    return undefined;
  }

  if (message.type === "AGUARD_AUTH_STATE") {
    return getExtensionAuthSnapshot();
  }

  if (message.type === "AGUARD_LOGIN") {
    return loginWithExtension();
  }

  if (message.type === "AGUARD_LOGOUT") {
    return logoutExtension();
  }

  if (message.type === "AGUARD_ENFORCE") {
    return enforce();
  }

  if (message.type === "AGUARD_SYNC_RULES") {
    return syncRules();
  }

  return undefined;
});

function isRuntimeMessage(message: unknown): message is RuntimeMessage {
  return typeof message === "object" && message !== null;
}

async function syncRules(): Promise<{ ok: boolean; error?: string }> {
  try {
    if (isExtensionAuthEnabled() && !(await getExtensionAccessToken())) {
      return { ok: false, error: "Sign in to sync rules." };
    }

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

import type { OidcTokenSet, OidcUserProfile } from "@aguard/security";
import browser from "webextension-polyfill";
import { isExtensionContextInvalidated } from "./rule-storage";

const AUTH_STORAGE_KEY = "aguard.auth.v1";

export interface StoredAuthState {
  tokenSet: OidcTokenSet;
  profile: OidcUserProfile;
  signedInAt: string;
}

export async function getStoredAuth(): Promise<StoredAuthState | null> {
  try {
    const record = await browser.storage.local.get(AUTH_STORAGE_KEY);
    const value = record[AUTH_STORAGE_KEY];
    return isStoredAuthState(value) ? value : null;
  } catch (caught) {
    if (isExtensionContextInvalidated(caught)) {
      return null;
    }

    throw caught;
  }
}

export async function setStoredAuth(authState: StoredAuthState): Promise<void> {
  try {
    await browser.storage.local.set({ [AUTH_STORAGE_KEY]: authState });
  } catch (caught) {
    if (isExtensionContextInvalidated(caught)) {
      return;
    }

    throw caught;
  }
}

export async function clearStoredAuth(): Promise<void> {
  try {
    await browser.storage.local.remove(AUTH_STORAGE_KEY);
  } catch (caught) {
    if (isExtensionContextInvalidated(caught)) {
      return;
    }

    throw caught;
  }
}

function isStoredAuthState(value: unknown): value is StoredAuthState {
  if (!isRecord(value) || !isRecord(value.tokenSet) || !isRecord(value.profile)) {
    return false;
  }

  return (
    typeof value.signedInAt === "string" &&
    typeof value.tokenSet.accessToken === "string" &&
    typeof value.tokenSet.expiresAt === "number" &&
    typeof value.tokenSet.tokenType === "string"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

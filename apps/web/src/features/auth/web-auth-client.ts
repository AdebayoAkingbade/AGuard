"use client";

import {
  buildAuthorizeUrl,
  buildLogoutUrl,
  decodeUserProfile,
  exchangeAuthorizationCode,
  generatePkcePair,
  isTokenExpired,
  parseOAuthRedirect,
  randomUrlSafeString,
  refreshOidcToken,
  type OidcClientConfig,
  type OidcTokenSet,
  type OidcUserProfile,
} from "@aguard/security";

const TOKEN_STORAGE_KEY = "aguard.web.auth.token.v1";
const TRANSACTION_STORAGE_KEY = "aguard.web.auth.transaction.v1";

export interface AuthSnapshot {
  enabled: boolean;
  authenticated: boolean;
  profile: OidcUserProfile;
  expiresAt?: number;
}

interface AuthTransaction {
  codeVerifier: string;
  redirectUri: string;
  returnTo?: string;
  state: string;
}

export function createWebAuthClient() {
  const config = authConfig();

  return {
    enabled: config !== null,
    async accessToken(): Promise<string | undefined> {
      if (!config) {
        return undefined;
      }

      const tokenSet = storedTokenSet();
      if (!tokenSet) {
        return undefined;
      }

      if (!isTokenExpired(tokenSet)) {
        return tokenSet.accessToken;
      }

      if (!tokenSet.refreshToken) {
        clearStoredAuth();
        return undefined;
      }

      const refreshed = await refreshOidcToken(config, tokenSet.refreshToken);
      storeTokenSet(refreshed);
      return refreshed.accessToken;
    },
    async handleRedirect(url = window.location.href): Promise<string | undefined> {
      if (!config) {
        throw new Error("Authentication is not configured.");
      }

      const transaction = storedTransaction();
      if (!transaction) {
        throw new Error("Sign-in session expired. Start sign-in again.");
      }

      const redirect = parseOAuthRedirect(url);
      if (redirect.state !== transaction.state) {
        clearStoredTransaction();
        throw new Error("Sign-in state did not match. Start sign-in again.");
      }

      const tokenSet = await exchangeAuthorizationCode(
        config,
        redirect.code,
        transaction.codeVerifier,
        transaction.redirectUri,
      );
      storeTokenSet(tokenSet);
      clearStoredTransaction();
      return transaction.returnTo;
    },
    login: async (returnTo?: string): Promise<void> => {
      if (!config) {
        throw new Error("Authentication is not configured.");
      }

      const redirectUri = authRedirectUri();
      const state = randomUrlSafeString(24);
      const pkce = await generatePkcePair();
      const returnPath = safeReturnPath(returnTo);
      storeTransaction({
        codeVerifier: pkce.codeVerifier,
        redirectUri,
        ...(returnPath ? { returnTo: returnPath } : {}),
        state,
      });
      window.location.assign(buildAuthorizeUrl(config, redirectUri, state, pkce.codeChallenge));
    },
    logout: (): void => {
      const tokenSet = storedTokenSet();
      clearStoredAuth();
      if (!config) {
        window.location.assign("/");
        return;
      }

      window.location.assign(buildLogoutUrl(config, window.location.origin, tokenSet?.idToken));
    },
    snapshot: (): AuthSnapshot => {
      const tokenSet = storedTokenSet();
      return {
        enabled: config !== null,
        authenticated: tokenSet !== null,
        profile: decodeUserProfile(tokenSet?.idToken),
        ...(tokenSet?.expiresAt ? { expiresAt: tokenSet.expiresAt } : {}),
      };
    },
  };
}

function authConfig(): OidcClientConfig | null {
  const issuer = process.env.NEXT_PUBLIC_AGUARD_AUTH_ISSUER;
  const clientId = process.env.NEXT_PUBLIC_AGUARD_AUTH_CLIENT_ID;
  if (!issuer || !clientId) {
    return null;
  }

  return {
    issuer,
    clientId,
    ...(process.env.NEXT_PUBLIC_AGUARD_AUTH_AUDIENCE
      ? { audience: process.env.NEXT_PUBLIC_AGUARD_AUTH_AUDIENCE }
      : {}),
    scope: process.env.NEXT_PUBLIC_AGUARD_AUTH_SCOPE ?? "openid profile email offline_access",
  };
}

function authRedirectUri(): string {
  return (
    process.env.NEXT_PUBLIC_AGUARD_AUTH_REDIRECT_URI ?? `${window.location.origin}/auth/callback`
  );
}

function safeReturnPath(returnTo: string | undefined): string | undefined {
  if (!returnTo || !returnTo.startsWith("/") || returnTo.startsWith("//")) {
    return undefined;
  }

  if (returnTo.startsWith("/auth/")) {
    return undefined;
  }

  return returnTo;
}

function storedTokenSet(): OidcTokenSet | null {
  return readJson<OidcTokenSet>(TOKEN_STORAGE_KEY);
}

function storeTokenSet(tokenSet: OidcTokenSet): void {
  window.localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(tokenSet));
}

function storedTransaction(): AuthTransaction | null {
  return readJson<AuthTransaction>(TRANSACTION_STORAGE_KEY);
}

function storeTransaction(transaction: AuthTransaction): void {
  window.sessionStorage.setItem(TRANSACTION_STORAGE_KEY, JSON.stringify(transaction));
}

function clearStoredTransaction(): void {
  window.sessionStorage.removeItem(TRANSACTION_STORAGE_KEY);
}

function clearStoredAuth(): void {
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  clearStoredTransaction();
}

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const value = window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : null;
  } catch {
    return null;
  }
}

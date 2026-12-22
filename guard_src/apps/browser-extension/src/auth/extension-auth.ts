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
  type OidcUserProfile,
} from "@aguard/security";
import browser from "webextension-polyfill";
import { clearStoredAuth, getStoredAuth, setStoredAuth } from "../storage/auth-storage";

declare const process: {
  env: Record<string, string | undefined>;
};

const DEFAULT_SCOPE = "openid profile email offline_access";

export interface ExtensionAuthSnapshot {
  enabled: boolean;
  authenticated: boolean;
  profile: OidcUserProfile;
  expiresAt?: number;
}

export function isExtensionAuthEnabled(): boolean {
  return authConfig() !== null;
}

export async function getExtensionAuthSnapshot(): Promise<ExtensionAuthSnapshot> {
  const stored = await getStoredAuth();
  return {
    enabled: isExtensionAuthEnabled(),
    authenticated: stored !== null,
    profile: stored?.profile ?? {},
    ...(stored?.tokenSet.expiresAt ? { expiresAt: stored.tokenSet.expiresAt } : {}),
  };
}

export async function getExtensionAccessToken(): Promise<string | undefined> {
  const config = authConfig();
  if (!config) {
    return undefined;
  }

  const stored = await getStoredAuth();
  if (!stored) {
    return undefined;
  }

  if (!isTokenExpired(stored.tokenSet)) {
    return stored.tokenSet.accessToken;
  }

  if (!stored.tokenSet.refreshToken) {
    await clearStoredAuth();
    return undefined;
  }

  const refreshedTokenSet = await refreshOidcToken(config, stored.tokenSet.refreshToken);
  const refreshedProfile = decodeUserProfile(refreshedTokenSet.idToken);
  await setStoredAuth({
    profile: hasProfileValue(refreshedProfile) ? refreshedProfile : stored.profile,
    signedInAt: stored.signedInAt,
    tokenSet: refreshedTokenSet,
  });
  return refreshedTokenSet.accessToken;
}

export async function loginWithExtension(): Promise<ExtensionAuthSnapshot> {
  const config = authConfig();
  if (!config) {
    throw new Error("Authentication is not configured for this extension build.");
  }

  const redirectUri = browser.identity.getRedirectURL("auth/callback");
  const state = randomUrlSafeString(24);
  const pkce = await generatePkcePair();
  const authorizationUrl = buildAuthorizeUrl(config, redirectUri, state, pkce.codeChallenge);
  const redirectedTo = await browser.identity.launchWebAuthFlow({
    interactive: true,
    url: authorizationUrl,
  });

  const redirect = parseOAuthRedirect(redirectedTo);
  if (redirect.state !== state) {
    throw new Error("Sign-in state did not match. Start sign-in again.");
  }

  const tokenSet = await exchangeAuthorizationCode(
    config,
    redirect.code,
    pkce.codeVerifier,
    redirectUri,
  );
  await setStoredAuth({
    profile: decodeUserProfile(tokenSet.idToken),
    signedInAt: new Date().toISOString(),
    tokenSet,
  });

  return getExtensionAuthSnapshot();
}

export async function logoutExtension(): Promise<ExtensionAuthSnapshot> {
  const config = authConfig();
  const stored = await getStoredAuth();
  await clearStoredAuth();

  if (config) {
    const logoutUrl = buildLogoutUrl(
      config,
      browser.identity.getRedirectURL("auth/logout"),
      stored?.tokenSet.idToken,
    );
    await browser.identity.launchWebAuthFlow({ interactive: false, url: logoutUrl }).catch(() => {
      return undefined;
    });
  }

  return getExtensionAuthSnapshot();
}

function authConfig(): OidcClientConfig | null {
  const issuer = process.env.VITE_AGUARD_AUTH_ISSUER;
  const clientId = process.env.VITE_AGUARD_AUTH_CLIENT_ID;
  if (!issuer || !clientId) {
    return null;
  }

  return {
    clientId,
    issuer,
    ...(process.env.VITE_AGUARD_AUTH_AUDIENCE
      ? { audience: process.env.VITE_AGUARD_AUTH_AUDIENCE }
      : {}),
    scope: process.env.VITE_AGUARD_AUTH_SCOPE ?? DEFAULT_SCOPE,
  };
}

function hasProfileValue(profile: OidcUserProfile): boolean {
  return Boolean(profile.subject ?? profile.email ?? profile.name);
}

const SECRET_KEY_PATTERN = /(token|secret|password|authorization|cookie|api[-_]?key)/i;

export function redactSensitiveFields(input: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(input).map(([key, value]) => [
      key,
      SECRET_KEY_PATTERN.test(key) ? "[REDACTED]" : value,
    ]),
  );
}

export function assertExtensionMessageOrigin(
  senderOrigin: string,
  allowedOrigins: readonly string[],
): void {
  if (!allowedOrigins.includes(senderOrigin)) {
    throw new Error("Extension message origin is not allowed.");
  }
}

export interface OidcClientConfig {
  issuer: string;
  clientId: string;
  audience?: string;
  scope?: string;
}

export interface PkcePair {
  codeVerifier: string;
  codeChallenge: string;
}

export interface OidcTokenSet {
  accessToken: string;
  expiresAt: number;
  tokenType: string;
  idToken?: string;
  refreshToken?: string;
  scope?: string;
}

export interface OidcUserProfile {
  subject?: string;
  email?: string;
  name?: string;
}

export interface TokenEndpointResponse {
  access_token: string;
  expires_in?: number;
  token_type?: string;
  id_token?: string;
  refresh_token?: string;
  scope?: string;
}

export async function generatePkcePair(): Promise<PkcePair> {
  const codeVerifier = randomUrlSafeString(64);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(codeVerifier));
  return {
    codeVerifier,
    codeChallenge: base64UrlEncode(new Uint8Array(digest)),
  };
}

export function randomUrlSafeString(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

export function buildAuthorizeUrl(
  config: OidcClientConfig,
  redirectUri: string,
  state: string,
  codeChallenge: string,
): string {
  const url = new URL(`${normalizedIssuer(config.issuer)}/authorize`);
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", config.scope ?? "openid profile email offline_access");
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");

  if (config.audience?.trim()) {
    url.searchParams.set("audience", config.audience.trim());
  }

  return url.toString();
}

export async function exchangeAuthorizationCode(
  config: OidcClientConfig,
  code: string,
  codeVerifier: string,
  redirectUri: string,
  fetchImpl: typeof fetch = fetch,
): Promise<OidcTokenSet> {
  return requestToken(
    config,
    new URLSearchParams({
      grant_type: "authorization_code",
      client_id: config.clientId,
      code,
      code_verifier: codeVerifier,
      redirect_uri: redirectUri,
    }),
    fetchImpl,
  );
}

export async function refreshOidcToken(
  config: OidcClientConfig,
  refreshToken: string,
  fetchImpl: typeof fetch = fetch,
): Promise<OidcTokenSet> {
  const tokenSet = await requestToken(
    config,
    new URLSearchParams({
      grant_type: "refresh_token",
      client_id: config.clientId,
      refresh_token: refreshToken,
    }),
    fetchImpl,
  );

  return {
    ...tokenSet,
    refreshToken: tokenSet.refreshToken ?? refreshToken,
  };
}

export function buildLogoutUrl(
  config: OidcClientConfig,
  returnTo: string,
  idTokenHint?: string,
): string {
  const url = new URL(`${normalizedIssuer(config.issuer)}/v2/logout`);
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("returnTo", returnTo);
  if (idTokenHint) {
    url.searchParams.set("id_token_hint", idTokenHint);
  }
  return url.toString();
}

export function isTokenExpired(tokenSet: OidcTokenSet, clockSkewMs = 60_000): boolean {
  return tokenSet.expiresAt <= Date.now() + clockSkewMs;
}

export function decodeUserProfile(idToken: string | undefined): OidcUserProfile {
  if (!idToken) {
    return {};
  }

  const [, payload] = idToken.split(".");
  if (!payload) {
    return {};
  }

  try {
    const decoded = JSON.parse(decodeBase64UrlText(payload)) as Record<string, unknown>;
    const profile: OidcUserProfile = {};
    const subject = stringClaim(decoded, "sub");
    const email = stringClaim(decoded, "email");
    const name = stringClaim(decoded, "name");

    if (subject) {
      profile.subject = subject;
    }

    if (email) {
      profile.email = email;
    }

    if (name) {
      profile.name = name;
    }

    return profile;
  } catch {
    return {};
  }
}

export function parseOAuthRedirect(redirectUrl: string): { code: string; state: string } {
  const url = new URL(redirectUrl);
  const error = url.searchParams.get("error");
  if (error) {
    throw new Error(url.searchParams.get("error_description") ?? error);
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state) {
    throw new Error("Authorization redirect did not include code and state.");
  }

  return { code, state };
}

async function requestToken(
  config: OidcClientConfig,
  body: URLSearchParams,
  fetchImpl: typeof fetch,
): Promise<OidcTokenSet> {
  const response = await fetchImpl(`${normalizedIssuer(config.issuer)}/oauth/token`, {
    body,
    headers: {
      accept: "application/json",
      "content-type": "application/x-www-form-urlencoded",
    },
    method: "POST",
  });

  if (!response.ok) {
    throw new Error(`Token request failed with status ${response.status}.`);
  }

  return tokenSetFromResponse((await response.json()) as TokenEndpointResponse);
}

function tokenSetFromResponse(response: TokenEndpointResponse): OidcTokenSet {
  return {
    accessToken: response.access_token,
    expiresAt: Date.now() + (response.expires_in ?? 3600) * 1000,
    tokenType: response.token_type ?? "Bearer",
    ...(response.id_token ? { idToken: response.id_token } : {}),
    ...(response.refresh_token ? { refreshToken: response.refresh_token } : {}),
    ...(response.scope ? { scope: response.scope } : {}),
  };
}

function normalizedIssuer(issuer: string): string {
  return issuer.replace(/\/+$/, "");
}

function base64UrlEncode(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function decodeBase64UrlText(input: string): string {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  return decodeURIComponent(
    Array.from(atob(padded))
      .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`)
      .join(""),
  );
}

function stringClaim(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

import { describe, expect, it, vi } from "vitest";
import {
  buildAuthorizeUrl,
  decodeUserProfile,
  exchangeAuthorizationCode,
  parseOAuthRedirect,
} from "../src/index";

describe("oidc helpers", () => {
  it("builds an authorization URL for PKCE", () => {
    const url = new URL(
      buildAuthorizeUrl(
        {
          audience: "https://api.aguard.test",
          clientId: "client-123",
          issuer: "https://example.auth0.com/",
        },
        "https://app.aguard.test/auth/callback",
        "state-123",
        "challenge-123",
      ),
    );

    expect(url.origin).toBe("https://example.auth0.com");
    expect(url.pathname).toBe("/authorize");
    expect(url.searchParams.get("client_id")).toBe("client-123");
    expect(url.searchParams.get("audience")).toBe("https://api.aguard.test");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
  });

  it("exchanges an authorization code for a token set", async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json({
        access_token: "access-token",
        expires_in: 3600,
        id_token: "id-token",
        refresh_token: "refresh-token",
        token_type: "Bearer",
      }),
    );

    const tokenSet = await exchangeAuthorizationCode(
      { clientId: "client-123", issuer: "https://example.auth0.com/" },
      "code-123",
      "verifier-123",
      "https://app.aguard.test/auth/callback",
      fetchImpl,
    );

    expect(tokenSet.accessToken).toBe("access-token");
    expect(tokenSet.refreshToken).toBe("refresh-token");
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://example.auth0.com/oauth/token",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("parses redirect and id token profile data", () => {
    const payload = btoa(
      JSON.stringify({ email: "test@aguard.test", name: "Test User", sub: "u1" }),
    )
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    expect(parseOAuthRedirect("https://app.aguard.test/auth/callback?code=c1&state=s1")).toEqual({
      code: "c1",
      state: "s1",
    });
    expect(decodeUserProfile(`header.${payload}.signature`)).toEqual({
      email: "test@aguard.test",
      name: "Test User",
      subject: "u1",
    });
  });
});

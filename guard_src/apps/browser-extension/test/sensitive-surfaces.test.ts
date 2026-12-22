import { describe, expect, it } from "vitest";
import { isSensitiveSurface } from "../src/content/sensitive-surfaces";

describe("sensitive surface guard", () => {
  it("allows public feeds and searches that the extension is meant to filter", () => {
    expect(isSensitiveSurface(new URL("https://x.com/search?q=carter%20efe"))).toBe(false);
    expect(isSensitiveSurface(new URL("https://www.youtube.com/watch?v=abc123"))).toBe(false);
    expect(isSensitiveSurface(new URL("https://example.com/news/story"))).toBe(false);
  });

  it("blocks private X surfaces", () => {
    expect(isSensitiveSurface(new URL("https://x.com/messages/123"))).toBe(true);
    expect(isSensitiveSurface(new URL("https://x.com/settings/account"))).toBe(true);
    expect(isSensitiveSurface(new URL("https://twitter.com/i/flow/login"))).toBe(true);
  });

  it("blocks account, billing, checkout, and payment surfaces", () => {
    expect(isSensitiveSurface(new URL("https://example.com/account/profile"))).toBe(true);
    expect(isSensitiveSurface(new URL("https://shop.example.com/checkout"))).toBe(true);
    expect(isSensitiveSurface(new URL("https://billing.example.com/invoices"))).toBe(true);
    expect(isSensitiveSurface(new URL("https://pay.example.com/card"))).toBe(true);
    expect(isSensitiveSurface(new URL("https://stripe.com/pay/session"))).toBe(true);
  });
});

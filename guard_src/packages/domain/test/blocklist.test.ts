import { describe, expect, it } from "vitest";
import { buildBlockRules, normalizeDomain, resolveBlockedDomains, weakensSelection } from "../src/blocklist.js";

describe("blocklist", () => {
  it("normalizes user input and rejects junk", () => {
    expect(normalizeDomain("https://www.Example.com/path?q=1")).toBe("example.com");
    expect(normalizeDomain("  site.co.uk:8080 ")).toBe("site.co.uk");
    expect(normalizeDomain("not a domain")).toBeNull();
    expect(normalizeDomain("localhost")).toBeNull();
    expect(normalizeDomain("-bad-.com")).toBeNull();
  });

  it("merges presets and custom domains without duplicates", () => {
    const domains = resolveBlockedDomains({ presets: ["SOCIAL"], custom: ["https://www.tiktok.com", "news.example.org", "nope"] });
    expect(domains).toContain("instagram.com");
    expect(domains.filter((d) => d === "tiktok.com")).toHaveLength(1);
    expect(domains).toContain("news.example.org");
    expect(domains).not.toContain("nope");
  });

  it("builds a single redirect rule, or none when nothing is selected", () => {
    expect(buildBlockRules([], "/b.html")).toEqual([]);
    const [rule] = buildBlockRules(["a.com", "b.com"], "/b.html");
    expect(rule?.condition.requestDomains).toEqual(["a.com", "b.com"]);
    expect(rule?.action.redirect.extensionPath).toBe("/b.html");
  });

  it("detects weakening but not strengthening", () => {
    const base = { presets: ["SOCIAL" as const], custom: [] };
    expect(weakensSelection(base, { presets: [], custom: [] })).toBe(true);
    expect(weakensSelection(base, { presets: ["SOCIAL", "GAMBLING"], custom: ["x.com"] })).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { evaluateRules } from "../src/rule-engine.js";
import { normalizeRuleValue, normalizeText } from "../src/text-normalization.js";
import type { FilterRule } from "../src/types.js";

const baseRule: FilterRule = {
  id: "rule-1",
  profileId: "profile-1",
  type: "KEYWORD",
  value: "Andrew Tate",
  normalizedValue: "andrew tate",
  action: "BLOCK",
  priority: 10,
  enabled: true,
  platformScope: [],
  languageScope: [],
  createdAt: "2026-07-30T00:00:00.000Z",
  updatedAt: "2026-07-30T00:00:00.000Z",
  version: 1,
};

describe("normalizeText", () => {
  it("normalizes case, hashtags, punctuation, and unicode marks", () => {
    expect(normalizeText("#AndrewTate! ANDREW TATE")).toBe("andrewtate andrew tate");
    expect(normalizeRuleValue("Peller!!!")).toBe("peller");
  });
});

describe("evaluateRules", () => {
  it("blocks matching keyword content locally", () => {
    const record = evaluateRules({
      content: {
        id: "content-1",
        platform: "GENERIC_WEB",
        text: "A long thread about Andrew Tate discourse.",
      },
      rules: [baseRule],
      now: new Date("2026-07-30T12:00:00.000Z"),
    });

    expect(record.decision.action).toBe("BLOCK");
    expect(record.decision.source).toBe("LOCAL_RULE");
    expect(record.decision.matchedRuleIds).toEqual(["rule-1"]);
  });

  it("lets allow rules override lower-priority warning rules", () => {
    const allowRule: FilterRule = {
      ...baseRule,
      id: "allow-1",
      type: "ACCOUNT",
      value: "trusted creator",
      normalizedValue: "trusted creator",
      action: "ALLOW",
      priority: 1,
    };
    const warningRule: FilterRule = {
      ...baseRule,
      id: "warn-1",
      value: "politics",
      normalizedValue: "politics",
      action: "WARN",
      priority: 100,
    };

    const record = evaluateRules({
      content: {
        id: "content-2",
        platform: "GENERIC_WEB",
        text: "Politics update",
        author: "Trusted Creator",
      },
      rules: [warningRule, allowRule],
    });

    expect(record.decision.action).toBe("ALLOW");
    expect(record.decision.matchedRuleIds[0]).toBe("allow-1");
  });

  it("does not match partial words", () => {
    const record = evaluateRules({
      content: {
        id: "content-3",
        platform: "GENERIC_WEB",
        text: "The cartography article is unrelated.",
      },
      rules: [{ ...baseRule, value: "cart", normalizedValue: "cart" }],
    });

    expect(record.decision.action).toBe("ALLOW");
  });
});

import { describe, expect, it } from "vitest";
import { NATIVE_MOBILE_SOCIAL_PLATFORMS } from "../src/platform-capabilities.js";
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

  it("matches rules scoped to WhatsApp Web", () => {
    const record = evaluateRules({
      content: {
        id: "whatsapp-content-1",
        platform: "WHATSAPP_WEB",
        text: "Please do not send porn links here.",
      },
      rules: [
        {
          ...baseRule,
          id: "whatsapp-rule-1",
          value: "porn",
          normalizedValue: "porn",
          platformScope: ["WHATSAPP_WEB"],
        },
      ],
    });

    expect(record.decision.action).toBe("BLOCK");
    expect(record.decision.matchedRuleIds).toEqual(["whatsapp-rule-1"]);
  });

  it("supports WhatsApp Mobile scopes for native clients", () => {
    const record = evaluateRules({
      content: {
        id: "whatsapp-mobile-content-1",
        platform: "WHATSAPP_MOBILE",
        text: "Porn spam in a mobile chat notification.",
      },
      rules: [
        {
          ...baseRule,
          id: "whatsapp-mobile-rule-1",
          value: "porn",
          normalizedValue: "porn",
          platformScope: ["WHATSAPP_MOBILE"],
        },
      ],
    });

    expect(record.decision.action).toBe("BLOCK");
    expect(record.decision.matchedRuleIds).toEqual(["whatsapp-mobile-rule-1"]);
  });

  it("matches one rule scoped to every social mobile app", () => {
    const record = evaluateRules({
      content: {
        id: "facebook-mobile-content-1",
        platform: "FACEBOOK_MOBILE",
        text: "Porn spam in a Facebook mobile feed item.",
      },
      rules: [
        {
          ...baseRule,
          id: "all-social-mobile-rule-1",
          value: "porn",
          normalizedValue: "porn",
          platformScope: NATIVE_MOBILE_SOCIAL_PLATFORMS,
        },
      ],
    });

    expect(record.decision.action).toBe("BLOCK");
    expect(record.decision.matchedRuleIds).toEqual(["all-social-mobile-rule-1"]);
  });

  it("ignores rules scoped to another platform", () => {
    const record = evaluateRules({
      content: {
        id: "generic-content-1",
        platform: "GENERIC_WEB",
        text: "A post that mentions porn.",
      },
      rules: [
        {
          ...baseRule,
          id: "whatsapp-only-rule",
          value: "porn",
          normalizedValue: "porn",
          platformScope: ["WHATSAPP_WEB", "WHATSAPP_MOBILE"],
        },
      ],
    });

    expect(record.decision.action).toBe("ALLOW");
  });

  it("uses classification signals as deterministic category inputs", () => {
    const record = evaluateRules({
      content: {
        id: "content-4",
        platform: "GENERIC_WEB",
        text: "A vague post with no explicit keyword.",
      },
      rules: [
        {
          ...baseRule,
          id: "category-rule-1",
          type: "CATEGORY",
          value: "Adult content",
          normalizedValue: "adult content",
          threshold: 0.8,
        },
      ],
      classificationSignals: {
        categories: [{ name: "Adult content", confidence: 0.91 }],
        modelVersion: "classifier-test-v1",
        source: "LOCAL_MODEL",
      },
    });

    expect(record.decision.action).toBe("BLOCK");
    expect(record.decision.source).toBe("LOCAL_MODEL");
    expect(record.decision.modelVersion).toBe("classifier-test-v1");
    expect(record.decision.matchedCategories).toEqual(["Adult content"]);
  });

  it("does not let child allow rules override parent locked blocks", () => {
    const record = evaluateRules({
      content: {
        id: "content-5",
        platform: "GENERIC_WEB",
        text: "Porn spam in a shared message.",
      },
      rules: [
        {
          ...baseRule,
          id: "child-allow-1",
          value: "porn",
          normalizedValue: "porn",
          action: "ALLOW",
          authority: "USER",
          priority: 1000,
        },
        {
          ...baseRule,
          id: "parent-locked-block-1",
          value: "porn",
          normalizedValue: "porn",
          action: "BLOCK",
          authority: "PARENT",
          lockState: "PARENT_LOCKED",
          priority: 1,
        },
      ],
    });

    expect(record.decision.action).toBe("BLOCK");
    expect(record.decision.matchedRuleIds[0]).toBe("parent-locked-block-1");
  });

  it("ignores expired rules", () => {
    const record = evaluateRules({
      content: {
        id: "content-6",
        platform: "GENERIC_WEB",
        text: "A post that mentions betting.",
      },
      rules: [
        {
          ...baseRule,
          id: "expired-rule-1",
          value: "betting",
          normalizedValue: "betting",
          expiresAt: "2026-07-30T00:00:00.000Z",
        },
      ],
      now: new Date("2026-07-31T00:00:00.000Z"),
    });

    expect(record.decision.action).toBe("ALLOW");
  });
});

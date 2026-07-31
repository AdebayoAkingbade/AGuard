import type { FilterRule } from "@aguard/domain";

export function createTestFilterRule(overrides: Partial<FilterRule> = {}): FilterRule {
  return {
    id: "rule-test",
    profileId: "profile-test",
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
    ...overrides,
  };
}

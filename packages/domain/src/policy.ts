import type { FilterAction, FilterDecision, RuleMatch } from "./types.js";

export const CURRENT_POLICY_VERSION = "filter-policy-2026-07-30";

const ACTION_PRECEDENCE: Record<FilterAction, number> = {
  ALLOW: 500,
  BLOCK: 400,
  BLUR: 300,
  WARN: 250,
  SHOW_LESS: 100,
};

export function compareRuleMatches(left: RuleMatch, right: RuleMatch): number {
  const leftAction = ACTION_PRECEDENCE[left.rule.action];
  const rightAction = ACTION_PRECEDENCE[right.rule.action];

  if (leftAction !== rightAction) {
    return rightAction - leftAction;
  }

  if (left.rule.priority !== right.rule.priority) {
    return right.rule.priority - left.rule.priority;
  }

  if (left.confidence !== right.confidence) {
    return right.confidence - left.confidence;
  }

  return left.rule.id.localeCompare(right.rule.id);
}

export function decisionFromMatches(
  matches: readonly RuleMatch[],
  policyVersion: string,
): FilterDecision {
  if (matches.length === 0) {
    return {
      action: "ALLOW",
      confidence: 1,
      matchedRuleIds: [],
      matchedTopics: [],
      matchedEntities: [],
      matchedCategories: [],
      explanationCode: "NO_MATCHING_RULE",
      explanationText: "No enabled local rule matched this content.",
      policyVersion,
      source: "LOCAL_RULE",
    };
  }

  const sortedMatches = [...matches].sort(compareRuleMatches);
  const selected = sortedMatches[0];

  if (!selected) {
    throw new Error("Expected at least one rule match after sorting.");
  }

  return {
    action: selected.rule.action,
    confidence: selected.confidence,
    matchedRuleIds: sortedMatches.map((match) => match.rule.id),
    matchedTopics: selected.rule.type === "TOPIC" ? [selected.rule.value] : [],
    matchedEntities: selected.rule.type === "ENTITY" ? [selected.rule.value] : [],
    matchedCategories: selected.rule.type === "CATEGORY" ? [selected.rule.value] : [],
    explanationCode: `MATCHED_${selected.rule.type}_RULE`,
    explanationText: `Matched ${selected.rule.type.toLowerCase()} rule "${selected.rule.value}".`,
    policyVersion,
    source: "LOCAL_RULE",
  };
}

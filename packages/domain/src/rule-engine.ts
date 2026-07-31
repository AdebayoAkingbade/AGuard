import { CURRENT_POLICY_VERSION, decisionFromMatches } from "./policy.js";
import { normalizeText, stableContentFingerprint } from "./text-normalization.js";
import type {
  DecisionRecord,
  FilterRule,
  RuleEvaluationInput,
  RuleMatch,
  SupportedPlatform,
} from "./types.js";

const DEFAULT_THRESHOLD = 1;
const REGEX_MAX_LENGTH = 256;

export function evaluateRules(input: RuleEvaluationInput): DecisionRecord {
  const startedAt = performanceNow();
  const normalizedContent = normalizeText(input.content.text);
  const matches = input.rules
    .filter((rule) => canEvaluateRule(rule, input.content.platform, input.content.language))
    .flatMap((rule) => matchRule(rule, normalizedContent, input.content));
  const policyVersion = input.policyVersion ?? CURRENT_POLICY_VERSION;
  const decision = decisionFromMatches(matches, policyVersion);
  const decidedAt = input.now ?? new Date();

  return {
    id: `${input.content.id}:${stableContentFingerprint(`${policyVersion}:${normalizedContent}`)}`,
    contentHash: stableContentFingerprint(normalizedContent),
    platform: input.content.platform,
    decision,
    decidedAt: decidedAt.toISOString(),
    latencyMs: Math.max(0, performanceNow() - startedAt),
  };
}

export function matchRule(
  rule: FilterRule,
  normalizedContent: string,
  contentContext?: { author?: string; accountHandle?: string; url?: string },
): RuleMatch[] {
  if (!rule.enabled) {
    return [];
  }

  const normalizedValue = rule.normalizedValue || normalizeText(rule.value);
  if (normalizedValue.length === 0) {
    return [];
  }

  const confidence = rule.threshold ?? DEFAULT_THRESHOLD;

  switch (rule.type) {
    case "KEYWORD":
    case "PHRASE":
    case "HASHTAG":
    case "ENTITY":
    case "TOPIC":
    case "CATEGORY":
    case "SENTIMENT":
      return containsNormalizedPhrase(normalizedContent, normalizedValue)
        ? [{ rule, confidence, matchedText: normalizedValue }]
        : [];
    case "ACCOUNT": {
      const accountText = normalizeText(
        `${contentContext?.author ?? ""} ${contentContext?.accountHandle ?? ""}`,
      );
      return containsNormalizedPhrase(accountText, normalizedValue)
        ? [{ rule, confidence, matchedText: normalizedValue }]
        : [];
    }
    case "DOMAIN": {
      const urlText = normalizeText(contentContext?.url ?? "");
      return urlText.includes(normalizedValue)
        ? [{ rule, confidence, matchedText: normalizedValue }]
        : [];
    }
    case "REGEX":
      return matchesBoundedRegex(rule, normalizedContent, confidence);
    default:
      return assertNever(rule.type);
  }
}

export function containsNormalizedPhrase(
  normalizedContent: string,
  normalizedValue: string,
): boolean {
  if (normalizedContent === normalizedValue) {
    return true;
  }

  return ` ${normalizedContent} `.includes(` ${normalizedValue} `);
}

function canEvaluateRule(
  rule: FilterRule,
  platform: SupportedPlatform,
  language?: string,
): boolean {
  if (!rule.enabled) {
    return false;
  }

  const platformAllowed = rule.platformScope.length === 0 || rule.platformScope.includes(platform);
  const languageAllowed =
    rule.languageScope.length === 0 ||
    language === undefined ||
    rule.languageScope.includes(language);

  return platformAllowed && languageAllowed;
}

function matchesBoundedRegex(
  rule: FilterRule,
  normalizedContent: string,
  confidence: number,
): RuleMatch[] {
  if (rule.value.length > REGEX_MAX_LENGTH) {
    return [];
  }

  try {
    const expression = new RegExp(rule.value, "iu");
    return expression.test(normalizedContent)
      ? [{ rule, confidence, matchedText: rule.value }]
      : [];
  } catch {
    return [];
  }
}

function performanceNow(): number {
  if (typeof performance !== "undefined") {
    return performance.now();
  }

  return Date.now();
}

function assertNever(value: never): never {
  throw new Error(`Unhandled rule type: ${String(value)}`);
}

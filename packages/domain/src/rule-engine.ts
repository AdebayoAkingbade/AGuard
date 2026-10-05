import { CURRENT_POLICY_VERSION, decisionFromMatches } from "./policy.js";
import { normalizeText, stableContentFingerprint } from "./text-normalization.js";
import type {
  ClassificationSignal,
  ClassificationSignals,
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
  const decidedAt = input.now ?? new Date();
  const matches = input.rules
    .filter((rule) => canEvaluateRule(rule, input.content.platform, input.content.language, decidedAt))
    .flatMap((rule) =>
      matchRule(rule, normalizedContent, input.content, input.classificationSignals),
    );
  const policyVersion = input.policyVersion ?? CURRENT_POLICY_VERSION;
  const decision = decisionFromMatches(matches, policyVersion);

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
  classificationSignals?: ClassificationSignals,
): RuleMatch[] {
  if (!rule.enabled) {
    return [];
  }

  const normalizedValue = rule.normalizedValue || normalizeText(rule.value);
  if (normalizedValue.length === 0) {
    return [];
  }

  const confidence = rule.threshold ?? DEFAULT_THRESHOLD;
  const signalSource = classificationSignals?.source;
  const signalModelVersion = classificationSignals?.modelVersion;

  switch (rule.type) {
    case "KEYWORD":
    case "PHRASE":
    case "HASHTAG":
      return containsNormalizedPhrase(normalizedContent, normalizedValue)
        ? [{ rule, confidence, matchedText: normalizedValue }]
        : [];
    case "ENTITY":
      return matchTextOrSignal(
        rule,
        normalizedContent,
        normalizedValue,
        classificationSignals?.entities,
        signalSource,
        signalModelVersion,
        confidence,
      );
    case "TOPIC":
      return matchTextOrSignal(
        rule,
        normalizedContent,
        normalizedValue,
        classificationSignals?.topics,
        signalSource,
        signalModelVersion,
        confidence,
      );
    case "CATEGORY":
      return matchTextOrSignal(
        rule,
        normalizedContent,
        normalizedValue,
        classificationSignals?.categories,
        signalSource,
        signalModelVersion,
        confidence,
      );
    case "SENTIMENT":
      return matchTextOrSignal(
        rule,
        normalizedContent,
        normalizedValue,
        classificationSignals?.sentiments,
        signalSource,
        signalModelVersion,
        confidence,
      );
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
  now?: Date,
): boolean {
  if (!rule.enabled) {
    return false;
  }

  if (rule.expiresAt !== undefined && now !== undefined) {
    const expiresAt = Date.parse(rule.expiresAt);
    if (Number.isFinite(expiresAt) && expiresAt <= now.getTime()) {
      return false;
    }
  }

  const platformAllowed = rule.platformScope.length === 0 || rule.platformScope.includes(platform);
  const languageAllowed =
    rule.languageScope.length === 0 ||
    language === undefined ||
    rule.languageScope.includes(language);

  return platformAllowed && languageAllowed;
}

function matchTextOrSignal(
  rule: FilterRule,
  normalizedContent: string,
  normalizedValue: string,
  signals: readonly ClassificationSignal[] | undefined,
  signalSource: ClassificationSignals["source"],
  signalModelVersion: string | undefined,
  fallbackConfidence: number,
): RuleMatch[] {
  const signalMatch = signals?.find(
    (signal) =>
      signal.confidence >= fallbackConfidence &&
      containsNormalizedPhrase(normalizeText(signal.name), normalizedValue),
  );

  if (signalMatch) {
    const modelVersion = signalMatch.modelVersion ?? signalModelVersion;
    return [
      {
        rule,
        confidence: signalMatch.confidence,
        matchedText: normalizeText(signalMatch.name),
        source: signalSource ?? "LOCAL_MODEL",
        ...(modelVersion !== undefined ? { modelVersion } : {}),
      },
    ];
  }

  return containsNormalizedPhrase(normalizedContent, normalizedValue)
    ? [{ rule, confidence: fallbackConfidence, matchedText: normalizedValue }]
    : [];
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

export type FilterAction = "BLOCK" | "BLUR" | "WARN" | "SHOW_LESS" | "ALLOW";

export type RuleType =
  | "KEYWORD"
  | "PHRASE"
  | "HASHTAG"
  | "ENTITY"
  | "TOPIC"
  | "CATEGORY"
  | "SENTIMENT"
  | "ACCOUNT"
  | "DOMAIN"
  | "REGEX";

export type SupportedPlatform =
  | "YOUTUBE"
  | "X"
  | "INSTAGRAM_WEB"
  | "TIKTOK_WEB"
  | "FACEBOOK_WEB"
  | "WHATSAPP_WEB"
  | "WHATSAPP_MOBILE"
  | "REDDIT"
  | "LINKEDIN"
  | "GENERIC_WEB";

export type DecisionSource = "LOCAL_RULE" | "LOCAL_MODEL" | "REMOTE_MODEL" | "CACHE";

export interface FilterRule {
  id: string;
  profileId: string;
  type: RuleType;
  value: string;
  normalizedValue: string;
  action: FilterAction;
  threshold?: number;
  priority: number;
  enabled: boolean;
  platformScope: SupportedPlatform[];
  languageScope: string[];
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ExtractedContent {
  id: string;
  platform: SupportedPlatform;
  text: string;
  author?: string;
  accountHandle?: string;
  url?: string;
  language?: string;
}

export interface FilterDecision {
  action: FilterAction;
  confidence: number;
  matchedRuleIds: string[];
  matchedTopics: string[];
  matchedEntities: string[];
  matchedCategories: string[];
  explanationCode: string;
  explanationText?: string;
  modelVersion?: string;
  policyVersion: string;
  source: DecisionSource;
}

export interface DecisionRecord {
  id: string;
  contentHash: string;
  platform: SupportedPlatform;
  decision: FilterDecision;
  decidedAt: string;
  latencyMs: number;
}

export interface RuleEvaluationInput {
  content: ExtractedContent;
  rules: readonly FilterRule[];
  policyVersion?: string;
  now?: Date;
}

export interface RuleMatch {
  rule: FilterRule;
  confidence: number;
  matchedText: string;
}

export interface ExtensionRuleSyncResponse {
  profileId: string;
  profileVersion: number;
  policyVersion: string;
  syncedAt: string;
  rules: FilterRule[];
}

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

export type WebSupportedPlatform =
  | "YOUTUBE"
  | "X"
  | "INSTAGRAM_WEB"
  | "TIKTOK_WEB"
  | "FACEBOOK_WEB"
  | "WHATSAPP_WEB"
  | "REDDIT"
  | "LINKEDIN"
  | "GENERIC_WEB";

export type NativeMobilePlatform =
  | "YOUTUBE_MOBILE"
  | "X_MOBILE"
  | "INSTAGRAM_MOBILE"
  | "TIKTOK_MOBILE"
  | "FACEBOOK_MOBILE"
  | "WHATSAPP_MOBILE"
  | "REDDIT_MOBILE"
  | "LINKEDIN_MOBILE";

export type SupportedPlatform = WebSupportedPlatform | NativeMobilePlatform;

export type SocialPlatformFamily =
  | "YOUTUBE"
  | "X"
  | "INSTAGRAM"
  | "TIKTOK"
  | "FACEBOOK"
  | "WHATSAPP"
  | "REDDIT"
  | "LINKEDIN"
  | "GENERIC";

export type DecisionSource = "LOCAL_RULE" | "LOCAL_MODEL" | "REMOTE_MODEL" | "CACHE";

export type RuleAuthority = "SYSTEM" | "PARENT" | "USER" | "LOCAL_TEMPORARY";

export type RuleLockState = "UNLOCKED" | "PARENT_LOCKED" | "SYSTEM_LOCKED";

export type ProtectionPreset = "CHILD" | "TEEN" | "CUSTOM";

export type ProtectionCategory =
  | "ADULT_CONTENT"
  | "SEXUAL_CONTENT"
  | "GAMBLING"
  | "DRUGS"
  | "VIOLENCE"
  | "HARASSMENT"
  | "DANGEROUS_CHALLENGES"
  | "OTHER_AGE_INAPPROPRIATE_CONTENT";

export type PolicyControlLevel = "NORMAL" | "PARENT_CONTROLLED";

export type PolicyAssignmentStatus = "ACTIVE" | "STALE" | "REVOKED" | "CONFLICTED";

export type ProtectionPolicyStatus = "ACTIVE" | "STALE" | "REVOKED" | "INVALID";

export type ProtectedDeviceStatus = "ACTIVE" | "REVOKED";

export type ProtectionRequestCategory =
  | "WRONGLY_BLOCKED"
  | "INCORRECTLY_ALLOWED"
  | "WRONG_CATEGORY"
  | "DEVICE_ISSUE"
  | "PROTECTION_ISSUE"
  | "LOCKED_POLICY_CHANGE";

export type ProtectionRequestStatus = "OPEN" | "IN_REVIEW" | "APPROVED" | "DENIED" | "CLOSED";

export type FeedbackCategory =
  | "WRONGLY_BLOCKED"
  | "INCORRECTLY_ALLOWED"
  | "WRONG_CATEGORY"
  | "DEVICE_ISSUE"
  | "PROTECTION_ISSUE";

export interface FamilySummary {
  id: string;
  name: string;
  protectionOn: boolean;
}

export interface ChildProtectionSummary {
  id: string;
  displayName: string;
  preset: ProtectionPreset;
  protected: boolean;
}

export interface ProtectedDeviceSummary {
  id: string;
  childProfileId: string;
  name: string;
  platform: string;
  surface: string;
  status: ProtectedDeviceStatus;
  protected: boolean;
  lastSyncedAt?: string;
}

export interface PrivacySafeActivitySummary {
  blockedToday: number;
  warningsToday: number;
  categories: Array<{
    category: ProtectionCategory;
    label: string;
    count: number;
  }>;
}

export interface PolicySnapshotFilterRule {
  id: string;
  type: RuleType;
  value: string;
  normalizedValue: string;
  action: FilterAction;
  threshold?: number;
  priority?: number;
  enabled: boolean;
  platformScope: SupportedPlatform[];
}

export interface PolicySnapshotPayload {
  policyId: string;
  familyId: string;
  childProfileId: string;
  deviceId: string;
  assignmentId: string;
  policyVersion: string;
  versionNumber: number;
  issuedAt: string;
  effectiveAt: string;
  expiresAt?: string;
  policyStatus: ProtectionPolicyStatus;
  assignmentStatus: PolicyAssignmentStatus;
  revoked: boolean;
  controlLevel: PolicyControlLevel;
  locked: boolean;
  categories: ProtectionCategory[];
  rules: PolicySnapshotFilterRule[];
}

export interface SignedPolicySnapshot {
  keyId: string;
  algorithm: "SHA256withECDSA";
  payload: PolicySnapshotPayload;
  signature: string;
}

export interface FamilyProtectionDashboard {
  family: FamilySummary;
  children: ChildProtectionSummary[];
  devices: ProtectedDeviceSummary[];
  activity: PrivacySafeActivitySummary;
}

export interface DevicePolicySync {
  deviceId: string;
  childProfileId: string;
  policyVersion: string;
  assignmentRevision: number;
  policyStatus: ProtectionPolicyStatus;
  assignmentStatus: PolicyAssignmentStatus;
  revoked: boolean;
  lastSyncedAt: string;
  controlLevel: PolicyControlLevel;
  locked: boolean;
  categories: ProtectionCategory[];
  rules: PolicySnapshotFilterRule[];
  signedSnapshot: SignedPolicySnapshot;
}

export interface ProtectionRequest {
  id: string;
  requesterId: string;
  familyId?: string;
  childProfileId?: string;
  category: ProtectionRequestCategory;
  reason: string;
  status: ProtectionRequestStatus;
  createdAt: string;
  reviewedAt?: string;
  reviewerId?: string;
  resolution?: string;
}

export interface ProtectionFeedback {
  id: string;
  reporterId: string;
  familyId?: string;
  childProfileId?: string;
  category: FeedbackCategory;
  reason?: string;
  createdAt: string;
}

export interface ClassificationSignal {
  name: string;
  confidence: number;
  severity?: number;
  modelVersion?: string;
}

export interface ClassificationSignals {
  topics?: ClassificationSignal[];
  entities?: ClassificationSignal[];
  categories?: ClassificationSignal[];
  sentiments?: ClassificationSignal[];
  source?: Extract<DecisionSource, "LOCAL_MODEL" | "REMOTE_MODEL">;
  modelVersion?: string;
}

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
  authority?: RuleAuthority;
  lockState?: RuleLockState;
  expiresAt?: string;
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
  familyId?: string;
  childProfileId?: string;
  deviceId?: string;
  platform: SupportedPlatform;
  decision: FilterDecision;
  decidedAt: string;
  latencyMs: number;
}

export interface RuleEvaluationInput {
  content: ExtractedContent;
  rules: readonly FilterRule[];
  classificationSignals?: ClassificationSignals;
  policyVersion?: string;
  now?: Date;
}

export interface RuleMatch {
  rule: FilterRule;
  confidence: number;
  matchedText: string;
  source?: Extract<DecisionSource, "LOCAL_MODEL" | "REMOTE_MODEL">;
  modelVersion?: string;
}

export interface ExtensionRuleSyncResponse {
  profileId: string;
  profileVersion: number;
  policyVersion: string;
  syncedAt: string;
  rules: FilterRule[];
}

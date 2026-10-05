import type {
  DevicePolicySync,
  DecisionRecord,
  DecisionSource,
  ExtensionRuleSyncResponse,
  FeedbackCategory,
  FilterAction,
  FilterRule,
  FamilyProtectionDashboard,
  PolicyControlLevel,
  ProtectionCategory,
  ProtectionPreset,
  ProtectionRequestCategory,
  RuleType,
  SupportedPlatform,
} from "@aguard/domain";

export interface AGuardApiClientOptions {
  baseUrl: string;
  accessToken?: () => Promise<string | undefined> | string | undefined;
  fetchImpl?: typeof fetch;
}

export interface CreateFilterRuleRequest {
  type: RuleType;
  value: string;
  action: FilterAction;
  threshold?: number;
  priority?: number;
  platformScope?: SupportedPlatform[];
  languageScope?: string[];
  enabled?: boolean;
}

export interface UpdateFilterRuleRequest {
  value?: string;
  action?: FilterAction;
  threshold?: number;
  priority?: number;
  platformScope?: SupportedPlatform[];
  languageScope?: string[];
  enabled?: boolean;
}

export interface DecisionReceiptRequest {
  decisionId?: string;
  contentHash: string;
  familyId?: string;
  childProfileId?: string;
  deviceId?: string;
  platform: SupportedPlatform;
  action: FilterAction;
  matchedRuleIds: string[];
  matchedCategories: string[];
  explanationCode: string;
  source: DecisionSource;
  latencyMs: number;
  decidedAt: string;
}

export interface CreateChildProfileRequest {
  displayName: string;
  preset: ProtectionPreset;
}

export interface ChildProfileResponse {
  id: string;
  displayName: string;
  preset: ProtectionPreset;
  protectedByPolicy: boolean;
}

export interface RegisterDeviceRequest {
  childProfileId: string;
  name: string;
  platform: string;
  surface: string;
}

export interface ProtectedDeviceResponse {
  id: string;
  childProfileId: string;
  name: string;
  platform: string;
  surface: string;
  status: "ACTIVE" | "REVOKED";
  protectedByPolicy: boolean;
  lastSyncedAt?: string;
}

export interface AssignPolicyRequest {
  childProfileId: string;
  deviceId: string;
  preset: ProtectionPreset;
  categories?: ProtectionCategory[];
  controlLevel?: PolicyControlLevel;
  locked?: boolean;
  expectedPreviousPolicyVersion?: string;
  stepUpToken?: string;
}

export interface UpdatePolicyAssignmentRequest {
  preset?: ProtectionPreset;
  categories?: ProtectionCategory[];
  controlLevel?: PolicyControlLevel;
  locked?: boolean;
  expectedPolicyVersion?: string;
  actor?: "PARENT" | "CHILD_DEVICE" | "SYSTEM";
  stepUpToken?: string;
}

export interface PolicyAssignmentResponse {
  id: string;
  childProfileId: string;
  deviceId: string;
  policyVersion: string;
  policyStatus: string;
  assignmentStatus: string;
  controlLevel: PolicyControlLevel;
  locked: boolean;
  assignmentRevision: number;
  categories: ProtectionCategory[];
  lastSyncedAt?: string;
  revokedAt?: string;
}

export interface CreateProtectionRequestRequest {
  familyId?: string;
  childProfileId?: string;
  category: ProtectionRequestCategory;
  reason: string;
}

export interface ProtectionRequestResponse {
  id: string;
  category: ProtectionRequestCategory;
  status: string;
  createdAt: string;
}

export interface SubmitProtectionFeedbackRequest {
  familyId?: string;
  childProfileId?: string;
  deviceId?: string;
  decisionId?: string;
  contentHash?: string;
  category: FeedbackCategory;
  reason?: string;
}

export interface ProtectionFeedbackResponse {
  id: string;
}

export interface CreateDeviceEnrollmentRequest {
  childProfileId: string;
}

export interface DeviceEnrollmentChallengeResponse {
  enrollmentId: string;
  childProfileId: string;
  oneTimeCode: string;
  expiresAt: string;
}

export interface RedeemDeviceEnrollmentRequest {
  enrollmentId: string;
  oneTimeCode: string;
  deviceName: string;
  platform: string;
  surface: string;
  devicePublicKey?: string;
}

export interface DeviceEnrollmentResponse {
  deviceId: string;
  familyId: string;
  childProfileId: string;
  credentialToken: string;
  credentialExpiresAt: string;
}

export type StepUpAuthorizationContext =
  | "LOCKED_POLICY_CHANGE"
  | "CHILD_REMOVE"
  | "DEVICE_REMOVE"
  | "SECURITY_SETTING_CHANGE"
  | "LOCKED_POLICY_RECOVERY";

export interface CreateParentStepUpAuthorizationRequest {
  familyId?: string;
  context: StepUpAuthorizationContext;
  providerAssertion: string;
}

export interface ParentStepUpAuthorizationResponse {
  token: string;
  context: StepUpAuthorizationContext;
  expiresAt: string;
}

export interface PolicyVerificationKeyResponse {
  keyId: string;
  algorithm: "SHA256withECDSA";
  publicKey: string;
}

export interface PolicySigningKeysResponse {
  activeKeyId: string;
  verificationKeys: PolicyVerificationKeyResponse[];
}

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  code: string;
  detail: string;
  traceId?: string;
  errors?: Array<{ field: string; message: string }>;
}

export class ApiClientError extends Error {
  readonly problem: ProblemDetails;

  constructor(problem: ProblemDetails) {
    super(problem.detail);
    this.name = "ApiClientError";
    this.problem = problem;
  }
}

export interface AGuardApiClient {
  assignPolicy(request: AssignPolicyRequest): Promise<PolicyAssignmentResponse>;
  createChildProfile(request: CreateChildProfileRequest): Promise<ChildProfileResponse>;
  createDeviceEnrollment(request: CreateDeviceEnrollmentRequest): Promise<DeviceEnrollmentChallengeResponse>;
  createFilterRule(request: CreateFilterRuleRequest): Promise<FilterRule>;
  createParentStepUpAuthorization(
    request: CreateParentStepUpAuthorizationRequest,
  ): Promise<ParentStepUpAuthorizationResponse>;
  createProtectionRequest(request: CreateProtectionRequestRequest): Promise<ProtectionRequestResponse>;
  deleteFilterRule(ruleId: string): Promise<void>;
  getDevicePolicy(deviceId: string): Promise<DevicePolicySync>;
  getDevicePolicyWithCredential(deviceCredential: string): Promise<DevicePolicySync>;
  getExtensionRules(profileId?: string): Promise<ExtensionRuleSyncResponse>;
  getFamilyProtectionDashboard(): Promise<FamilyProtectionDashboard>;
  getPolicySigningKeys(): Promise<PolicySigningKeysResponse>;
  listFilterRules(): Promise<FilterRule[]>;
  recordDecision(record: DecisionRecord): Promise<void>;
  registerDevice(request: RegisterDeviceRequest): Promise<ProtectedDeviceResponse>;
  redeemDeviceEnrollment(request: RedeemDeviceEnrollmentRequest): Promise<DeviceEnrollmentResponse>;
  revokeDevice(deviceId: string, stepUpToken: string): Promise<void>;
  submitProtectionFeedback(request: SubmitProtectionFeedbackRequest): Promise<ProtectionFeedbackResponse>;
  updatePolicyAssignment(
    assignmentId: string,
    request: UpdatePolicyAssignmentRequest,
  ): Promise<PolicyAssignmentResponse>;
  updateFilterRule(ruleId: string, request: UpdateFilterRuleRequest): Promise<FilterRule>;
}

export function createAguardApiClient(options: AGuardApiClientOptions): AGuardApiClient {
  const fetcher = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/$/, "");

  async function request<T>(
    path: string,
    init: RequestInit = {},
    requestOptions: { includeAccessToken?: boolean } = {},
  ): Promise<T> {
    const token =
      typeof options.accessToken === "function" ? await options.accessToken() : options.accessToken;
    const headers = new Headers(init.headers);
    headers.set("accept", "application/json");

    if (init.body !== undefined) {
      headers.set("content-type", "application/json");
    }

    if (
      requestOptions.includeAccessToken !== false &&
      token !== undefined &&
      token.length > 0 &&
      !headers.has("authorization")
    ) {
      headers.set("authorization", `Bearer ${token}`);
    }

    const response = await fetcher(`${baseUrl}${path}`, { ...init, headers });

    if (!response.ok) {
      throw new ApiClientError(await readProblem(response));
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }

  return {
    assignPolicy: (body) =>
      request<PolicyAssignmentResponse>("/api/v1/family/policy-assignments", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    createChildProfile: (body) =>
      request<ChildProfileResponse>("/api/v1/family/children", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    createDeviceEnrollment: (body) =>
      request<DeviceEnrollmentChallengeResponse>("/api/v1/family/device-enrollments", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    createFilterRule: (body) =>
      request<FilterRule>("/api/v1/filter-rules", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    createProtectionRequest: (body) =>
      request<ProtectionRequestResponse>("/api/v1/family/protection-requests", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    createParentStepUpAuthorization: (body) =>
      request<ParentStepUpAuthorizationResponse>("/api/v1/family/step-up-authorizations", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    deleteFilterRule: (ruleId) =>
      request<void>(`/api/v1/filter-rules/${encodeURIComponent(ruleId)}`, {
        method: "DELETE",
      }),
    getDevicePolicy: (deviceId) =>
      request<DevicePolicySync>(`/api/v1/family/devices/${encodeURIComponent(deviceId)}/policy`),
    getDevicePolicyWithCredential: (deviceCredential) =>
      request<DevicePolicySync>(
        "/api/v1/device/policy",
        {
          headers: { "x-aguard-device-token": deviceCredential },
        },
        {
          includeAccessToken: false,
        },
      ),
    getExtensionRules: (profileId) => {
      const query = profileId === undefined ? "" : `?profileId=${encodeURIComponent(profileId)}`;
      return request<ExtensionRuleSyncResponse>(`/api/v1/extension/rules${query}`);
    },
    getFamilyProtectionDashboard: () =>
      request<FamilyProtectionDashboard>("/api/v1/family/protection"),
    getPolicySigningKeys: () =>
      request<PolicySigningKeysResponse>("/api/v1/family/policy-signing-keys"),
    listFilterRules: () => request<FilterRule[]>("/api/v1/filter-rules"),
    recordDecision: (body) =>
      request<void>("/api/v1/content/decisions", {
        method: "POST",
        body: JSON.stringify(toDecisionReceiptRequest(body)),
      }),
    registerDevice: (body) =>
      request<ProtectedDeviceResponse>("/api/v1/family/devices", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    redeemDeviceEnrollment: (body) =>
      request<DeviceEnrollmentResponse>("/api/v1/device/enrollments/redeem", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    revokeDevice: (deviceId, stepUpToken) =>
      request<void>(`/api/v1/family/devices/${encodeURIComponent(deviceId)}`, {
        method: "DELETE",
        headers: { "x-aguard-step-up-token": stepUpToken },
      }),
    submitProtectionFeedback: (body) =>
      request<ProtectionFeedbackResponse>("/api/v1/family/feedback", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    updatePolicyAssignment: (assignmentId, body) =>
      request<PolicyAssignmentResponse>(`/api/v1/family/policy-assignments/${encodeURIComponent(assignmentId)}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    updateFilterRule: (ruleId, body) =>
      request<FilterRule>(`/api/v1/filter-rules/${encodeURIComponent(ruleId)}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
  };
}

export function toDecisionReceiptRequest(record: DecisionRecord): DecisionReceiptRequest {
  const request: DecisionReceiptRequest = {
    decisionId: record.id,
    contentHash: record.contentHash,
    platform: record.platform,
    action: record.decision.action,
    matchedRuleIds: record.decision.matchedRuleIds,
    matchedCategories: record.decision.matchedCategories,
    explanationCode: record.decision.explanationCode,
    source: record.decision.source,
    latencyMs: Math.round(record.latencyMs),
    decidedAt: record.decidedAt,
  };

  if (record.familyId !== undefined) {
    request.familyId = record.familyId;
  }

  if (record.childProfileId !== undefined) {
    request.childProfileId = record.childProfileId;
  }

  if (record.deviceId !== undefined) {
    request.deviceId = record.deviceId;
  }

  return request;
}

async function readProblem(response: Response): Promise<ProblemDetails> {
  try {
    return (await response.json()) as ProblemDetails;
  } catch {
    return {
      type: "https://aguard.ai/problems/http-error",
      title: response.statusText || "HTTP error",
      status: response.status,
      code: "HTTP_ERROR",
      detail: `Request failed with status ${response.status}.`,
    };
  }
}

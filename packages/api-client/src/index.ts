import type {
  DecisionRecord,
  DecisionSource,
  ExtensionRuleSyncResponse,
  FilterAction,
  FilterRule,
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
  contentHash: string;
  platform: SupportedPlatform;
  action: FilterAction;
  matchedRuleIds: string[];
  explanationCode: string;
  source: DecisionSource;
  latencyMs: number;
  decidedAt: string;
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
  createFilterRule(request: CreateFilterRuleRequest): Promise<FilterRule>;
  deleteFilterRule(ruleId: string): Promise<void>;
  getExtensionRules(profileId?: string): Promise<ExtensionRuleSyncResponse>;
  listFilterRules(): Promise<FilterRule[]>;
  recordDecision(record: DecisionRecord): Promise<void>;
  updateFilterRule(ruleId: string, request: UpdateFilterRuleRequest): Promise<FilterRule>;
}

export function createAguardApiClient(options: AGuardApiClientOptions): AGuardApiClient {
  const fetcher = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/$/, "");

  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const token =
      typeof options.accessToken === "function" ? await options.accessToken() : options.accessToken;
    const headers = new Headers(init.headers);
    headers.set("accept", "application/json");

    if (init.body !== undefined) {
      headers.set("content-type", "application/json");
    }

    if (token !== undefined && token.length > 0) {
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
    createFilterRule: (body) =>
      request<FilterRule>("/api/v1/filter-rules", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    deleteFilterRule: (ruleId) =>
      request<void>(`/api/v1/filter-rules/${encodeURIComponent(ruleId)}`, {
        method: "DELETE",
      }),
    getExtensionRules: (profileId) => {
      const query = profileId === undefined ? "" : `?profileId=${encodeURIComponent(profileId)}`;
      return request<ExtensionRuleSyncResponse>(`/api/v1/extension/rules${query}`);
    },
    listFilterRules: () => request<FilterRule[]>("/api/v1/filter-rules"),
    recordDecision: (body) =>
      request<void>("/api/v1/content/decisions", {
        method: "POST",
        body: JSON.stringify(toDecisionReceiptRequest(body)),
      }),
    updateFilterRule: (ruleId, body) =>
      request<FilterRule>(`/api/v1/filter-rules/${encodeURIComponent(ruleId)}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
  };
}

export function toDecisionReceiptRequest(record: DecisionRecord): DecisionReceiptRequest {
  return {
    contentHash: record.contentHash,
    platform: record.platform,
    action: record.decision.action,
    matchedRuleIds: record.decision.matchedRuleIds,
    explanationCode: record.decision.explanationCode,
    source: record.decision.source,
    latencyMs: Math.round(record.latencyMs),
    decidedAt: record.decidedAt,
  };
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

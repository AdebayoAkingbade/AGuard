"use client";

import { createAguardApiClient, type CreateFilterRuleRequest } from "@aguard/api-client";
import {
  ALL_SOCIAL_PLATFORMS,
  NATIVE_MOBILE_SOCIAL_PLATFORMS,
  platformLabel,
  type FilterAction,
  type FilterRule,
  type RuleType,
  type SupportedPlatform,
} from "@aguard/domain";
import {
  Ban,
  CheckCircle2,
  Eye,
  EyeOff,
  ListChecks,
  LogIn,
  LogOut,
  MessageSquareWarning,
  Plus,
  RefreshCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import type { FormEvent } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createWebAuthClient, type AuthSnapshot } from "../auth/web-auth-client";
import { PrivacySummaryPanel } from "../dashboard/privacy-page";

const actionOptions: FilterAction[] = ["BLOCK", "BLUR", "WARN", "ALLOW"];
const typeOptions: Array<{ value: RuleType; label: string; placeholder: string }> = [
  { value: "ENTITY", label: "Person", placeholder: "Carter Efe" },
  { value: "TOPIC", label: "Topic", placeholder: "Gambling" },
  { value: "KEYWORD", label: "Keyword", placeholder: "Giveaway" },
  { value: "DOMAIN", label: "Website", placeholder: "example.com" },
  { value: "HASHTAG", label: "Hashtag", placeholder: "#betting" },
  { value: "CATEGORY", label: "Category", placeholder: "Explicit content" },
];

type PlatformScopePreset =
  | "ALL"
  | "ALL_SOCIAL"
  | "ALL_SOCIAL_MOBILE"
  | "YOUTUBE"
  | "YOUTUBE_WEB"
  | "X_ALL"
  | "X_WEB"
  | "INSTAGRAM"
  | "TIKTOK"
  | "FACEBOOK"
  | "WHATSAPP"
  | "REDDIT_ALL"
  | "REDDIT_WEB"
  | "LINKEDIN_ALL"
  | "LINKEDIN_WEB"
  | SupportedPlatform;

const platformScopePresets: Array<{
  value: PlatformScopePreset;
  label: string;
  platforms: SupportedPlatform[];
}> = [
  { value: "ALL", label: "All platforms", platforms: [] },
  { value: "ALL_SOCIAL", label: "All social media", platforms: ALL_SOCIAL_PLATFORMS },
  {
    value: "ALL_SOCIAL_MOBILE",
    label: "All social mobile apps",
    platforms: NATIVE_MOBILE_SOCIAL_PLATFORMS,
  },
  { value: "YOUTUBE", label: "YouTube", platforms: ["YOUTUBE", "YOUTUBE_MOBILE"] },
  { value: "YOUTUBE_WEB", label: "YouTube Web", platforms: ["YOUTUBE"] },
  { value: "YOUTUBE_MOBILE", label: "YouTube Mobile", platforms: ["YOUTUBE_MOBILE"] },
  { value: "X_ALL", label: "X", platforms: ["X", "X_MOBILE"] },
  { value: "X_WEB", label: "X Web", platforms: ["X"] },
  { value: "X_MOBILE", label: "X Mobile", platforms: ["X_MOBILE"] },
  {
    value: "INSTAGRAM",
    label: "Instagram",
    platforms: ["INSTAGRAM_WEB", "INSTAGRAM_MOBILE"],
  },
  { value: "INSTAGRAM_WEB", label: "Instagram Web", platforms: ["INSTAGRAM_WEB"] },
  { value: "INSTAGRAM_MOBILE", label: "Instagram Mobile", platforms: ["INSTAGRAM_MOBILE"] },
  { value: "TIKTOK", label: "TikTok", platforms: ["TIKTOK_WEB", "TIKTOK_MOBILE"] },
  { value: "TIKTOK_WEB", label: "TikTok Web", platforms: ["TIKTOK_WEB"] },
  { value: "TIKTOK_MOBILE", label: "TikTok Mobile", platforms: ["TIKTOK_MOBILE"] },
  { value: "FACEBOOK", label: "Facebook", platforms: ["FACEBOOK_WEB", "FACEBOOK_MOBILE"] },
  { value: "FACEBOOK_WEB", label: "Facebook Web", platforms: ["FACEBOOK_WEB"] },
  { value: "FACEBOOK_MOBILE", label: "Facebook Mobile", platforms: ["FACEBOOK_MOBILE"] },
  { value: "WHATSAPP", label: "WhatsApp", platforms: ["WHATSAPP_WEB", "WHATSAPP_MOBILE"] },
  { value: "WHATSAPP_WEB", label: "WhatsApp Web", platforms: ["WHATSAPP_WEB"] },
  { value: "WHATSAPP_MOBILE", label: "WhatsApp Mobile", platforms: ["WHATSAPP_MOBILE"] },
  { value: "REDDIT_ALL", label: "Reddit", platforms: ["REDDIT", "REDDIT_MOBILE"] },
  { value: "REDDIT_WEB", label: "Reddit Web", platforms: ["REDDIT"] },
  { value: "REDDIT_MOBILE", label: "Reddit Mobile", platforms: ["REDDIT_MOBILE"] },
  { value: "LINKEDIN_ALL", label: "LinkedIn", platforms: ["LINKEDIN", "LINKEDIN_MOBILE"] },
  { value: "LINKEDIN_WEB", label: "LinkedIn Web", platforms: ["LINKEDIN"] },
  { value: "LINKEDIN_MOBILE", label: "LinkedIn Mobile", platforms: ["LINKEDIN_MOBILE"] },
  { value: "GENERIC_WEB", label: "Generic Web", platforms: ["GENERIC_WEB"] },
];

export function FilterRulesDashboard() {
  const [rules, setRules] = useState<FilterRule[]>([]);
  const [type, setType] = useState<RuleType>("KEYWORD");
  const [value, setValue] = useState("");
  const [action, setAction] = useState<FilterAction>("BLOCK");
  const [platformScopePreset, setPlatformScopePreset] = useState<PlatformScopePreset>("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const auth = useMemo(() => createWebAuthClient(), []);
  const [authSnapshot, setAuthSnapshot] = useState<AuthSnapshot>(() => auth.snapshot());

  const client = useMemo(
    () =>
      createAguardApiClient({
        baseUrl: process.env.NEXT_PUBLIC_AGUARD_API_BASE_URL ?? "http://localhost:8080",
        accessToken: () => auth.accessToken(),
      }),
    [auth],
  );

  const loadRules = useCallback(async () => {
    const snapshot = auth.snapshot();
    setAuthSnapshot(snapshot);
    if (snapshot.enabled && !snapshot.authenticated) {
      setRules([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      setRules(await client.listFilterRules());
    } catch (caught) {
      setError(errorMessage(caught));
      setAuthSnapshot(auth.snapshot());
    } finally {
      setIsLoading(false);
    }
  }, [auth, client]);

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

  async function submitRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (value.trim().length === 0) {
      setError("Enter a person, topic, keyword, website, hashtag, or category.");
      return;
    }

    const request: CreateFilterRuleRequest = {
      type,
      value: value.trim(),
      action,
      priority: action === "ALLOW" ? 1000 : 100,
      platformScope: platformScopeForPreset(platformScopePreset),
      languageScope: [],
      enabled: true,
    };

    if (hasDuplicateRule(rules, request)) {
      setError("That filter already exists. Sync the extension to apply the latest list there.");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      const created = await client.createFilterRule(request);
      setRules((current) => [created, ...current]);
      setValue("");
      setPlatformScopePreset("ALL");
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteRule(ruleId: string) {
    setError(null);
    try {
      await client.deleteFilterRule(ruleId);
      setRules((current) => current.filter((rule) => rule.id !== ruleId));
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  async function signIn() {
    setError(null);
    try {
      await auth.login();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  function signOut() {
    auth.logout();
  }

  const canManageRules = !authSnapshot.enabled || authSnapshot.authenticated;
  const enabledRuleCount = rules.filter((rule) => rule.enabled).length;
  const blockRuleCount = rules.filter((rule) => rule.enabled && rule.action === "BLOCK").length;
  const localActionCount = rules.filter((rule) => rule.enabled && rule.action !== "ALLOW").length;

  return (
    <>
        <div className="topbar">
          <div>
            <p className="eyebrow">Protection</p>
            <h1>Your filters</h1>
          </div>
          <div className="toolbar">
            {authSnapshot.enabled ? (
              authSnapshot.authenticated ? (
                <button className="button-secondary" type="button" onClick={signOut}>
                  <LogOut size={16} aria-hidden="true" />
                  Sign out
                </button>
              ) : (
                <button className="button-primary" type="button" onClick={() => void signIn()}>
                  <LogIn size={16} aria-hidden="true" />
                  Sign in
                </button>
              )
            ) : null}
            <span className="pill">
              <CheckCircle2 size={15} aria-hidden="true" />
              Local-first
            </span>
            <button className="button-secondary" type="button" onClick={() => void loadRules()}>
              <RefreshCcw size={16} aria-hidden="true" />
              Sync
            </button>
          </div>
        </div>

        <div className="status-line">
          <span>{enabledRuleCount} active filters</span>
          <span>Local protection first</span>
          <span>Profile: Personal</span>
          {authSnapshot.enabled ? (
            <span>
              {authSnapshot.authenticated
                ? `Signed in${authSnapshot.profile.email ? ` as ${authSnapshot.profile.email}` : ""}`
                : "Sign in to sync"}
            </span>
          ) : (
            <span>Local account mode</span>
          )}
        </div>

        <section className="summary-grid" aria-label="Rule summary">
          <div className="summary-tile feature-tile">
            <span className="summary-icon">
              <Ban size={18} aria-hidden="true" />
            </span>
            <div>
              <strong>{blockRuleCount}</strong>
              <span>active blocks</span>
            </div>
          </div>
          <div className="summary-tile">
            <span className="summary-icon calm">
              <ListChecks size={18} aria-hidden="true" />
            </span>
            <div>
              <strong>{enabledRuleCount}</strong>
              <span>enabled rules</span>
            </div>
          </div>
          <div className="summary-tile">
            <span className="summary-icon warm">
              <SlidersHorizontal size={18} aria-hidden="true" />
            </span>
            <div>
              <strong>{localActionCount}</strong>
              <span>local actions</span>
            </div>
          </div>
        </section>

        {error ? (
          <div className="error" role="alert">
            {error}
          </div>
        ) : null}

        {authSnapshot.enabled && !authSnapshot.authenticated ? (
          <section className="panel auth-panel" aria-labelledby="signin-title">
            <h2 id="signin-title">Sign in to sync filters</h2>
            <p>
              Local protection can keep using filters already saved in the extension. Sign in to
              manage and sync your filters across devices.
            </p>
            <button className="button-primary" type="button" onClick={() => void signIn()}>
              <LogIn size={16} aria-hidden="true" />
              Sign in
            </button>
          </section>
        ) : null}

        {canManageRules ? (
          <div className="content-grid">
            <section
              className="panel rule-composer"
              aria-labelledby="new-rule-title"
              data-action={action.toLowerCase()}
            >
              <div className="panel-heading">
                <div>
                  <p className="panel-kicker">New filter</p>
                  <h2 id="new-rule-title">Add filter</h2>
                </div>
                <span className="action-chip">{formatEnum(action)}</span>
              </div>
              <form className="form-grid" onSubmit={(event) => void submitRule(event)}>
                <div className="field">
                  <label htmlFor="rule-type">Type</label>
                  <select
                    id="rule-type"
                    value={type}
                    onChange={(event) => setType(event.currentTarget.value as RuleType)}
                  >
                    {typeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="rule-value">Value</label>
                  <div className="input-shell">
                    <Search size={16} aria-hidden="true" />
                    <input
                      id="rule-value"
                      maxLength={512}
                      onChange={(event) => setValue(event.currentTarget.value)}
                      placeholder={placeholderForType(type)}
                      value={value}
                    />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="rule-action">Action</label>
                  <select
                    id="rule-action"
                    value={action}
                    onChange={(event) => setAction(event.currentTarget.value as FilterAction)}
                  >
                    {actionOptions.map((option) => (
                      <option key={option} value={option}>
                        {formatEnum(option)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="rule-platform">Applies to</label>
                  <select
                    id="rule-platform"
                    value={platformScopePreset}
                    onChange={(event) =>
                      setPlatformScopePreset(event.currentTarget.value as PlatformScopePreset)
                    }
                  >
                    {platformScopePresets.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <button className="button-primary" disabled={isSaving} type="submit">
                  <Plus size={16} aria-hidden="true" />
                  {isSaving ? "Saving" : "Add filter"}
                </button>
              </form>
            </section>

            <section className="panel" aria-labelledby="rules-title">
              <div className="panel-heading">
                <div>
                  <p className="panel-kicker">Protection</p>
                  <h2 id="rules-title">Your filters</h2>
                </div>
                <span className="action-chip neutral">{rules.length}</span>
              </div>
              {isLoading ? (
                <div className="empty-state">Loading filters</div>
              ) : rules.length === 0 ? (
                <div className="empty-state">Add your first filter to start shaping protection.</div>
              ) : (
                <div className="rules-list">
                  {rules.map((rule) => (
                    <article
                      className="rule-row"
                      data-action={rule.action.toLowerCase()}
                      key={rule.id}
                    >
                      <span className="rule-row-mark">{iconForAction(rule.action)}</span>
                      <div className="rule-copy">
                        <div className="rule-value">{rule.value}</div>
                        <div className="rule-meta">
                          <span>{formatRuleTypeForUser(rule.type)}</span>
                          <span className="rule-action">{formatEnum(rule.action)}</span>
                          <span>{formatPlatforms(rule.platformScope)}</span>
                        </div>
                      </div>
                      <button
                        aria-label={`Delete filter ${rule.value}`}
                        className="button-danger"
                        onClick={() => void deleteRule(rule.id)}
                        title="Delete filter"
                        type="button"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}

        <PrivacySummaryPanel />
    </>
  );
}

function formatEnum(valueToFormat: string): string {
  return valueToFormat
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function placeholderForType(type: RuleType): string {
  return typeOptions.find((option) => option.value === type)?.placeholder ?? "Gambling";
}

function formatRuleTypeForUser(type: RuleType): string {
  const matchingOption = typeOptions.find((option) => option.value === type);
  if (matchingOption) {
    return matchingOption.label;
  }

  switch (type) {
    case "ACCOUNT":
      return "Person";
    case "PHRASE":
      return "Keyword";
    case "REGEX":
      return "Advanced";
    case "SENTIMENT":
      return "Tone";
    default:
      return formatEnum(type);
  }
}

function platformScopeForPreset(preset: PlatformScopePreset): SupportedPlatform[] {
  return platformScopePresets.find((option) => option.value === preset)?.platforms ?? [];
}

function formatPlatforms(platforms: SupportedPlatform[]): string {
  if (platforms.length === 0) {
    return "All platforms";
  }

  const matchingPreset = platformScopePresets.find(
    (preset) => preset.value !== "ALL" && hasSamePlatforms(platforms, preset.platforms),
  );
  if (matchingPreset) {
    return matchingPreset.label;
  }

  return platforms.map(platformLabel).join(", ");
}

function hasSamePlatforms(
  leftPlatforms: SupportedPlatform[],
  rightPlatforms: SupportedPlatform[],
): boolean {
  if (leftPlatforms.length !== rightPlatforms.length) {
    return false;
  }

  const left = new Set(leftPlatforms);
  return rightPlatforms.every((platform) => left.has(platform));
}

function iconForAction(actionToFormat: FilterAction) {
  switch (actionToFormat) {
    case "BLOCK":
      return <Ban size={16} aria-hidden="true" />;
    case "BLUR":
      return <EyeOff size={16} aria-hidden="true" />;
    case "WARN":
      return <MessageSquareWarning size={16} aria-hidden="true" />;
    case "SHOW_LESS":
      return <Eye size={16} aria-hidden="true" />;
    case "ALLOW":
      return <CheckCircle2 size={16} aria-hidden="true" />;
    default:
      return <ShieldCheck size={16} aria-hidden="true" />;
  }
}

function hasDuplicateRule(rules: FilterRule[], request: CreateFilterRuleRequest): boolean {
  const normalizedValue = request.value.trim().toLocaleLowerCase("en-US");
  return rules.some(
    (rule) =>
      rule.enabled &&
      rule.type === request.type &&
      rule.action === request.action &&
      rule.normalizedValue === normalizedValue,
  );
}

function errorMessage(caught: unknown): string {
  if (caught instanceof Error) {
    return caught.message;
  }

  return "Request failed.";
}

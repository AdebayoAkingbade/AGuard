"use client";

import { createAguardApiClient, type CreateFilterRuleRequest } from "@aguard/api-client";
import type { FilterAction, FilterRule, RuleType } from "@aguard/domain";
import {
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  LogIn,
  LogOut,
  PauseCircle,
  Plus,
  RefreshCcw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type { FormEvent } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createWebAuthClient, type AuthSnapshot } from "../auth/web-auth-client";

const actionOptions: FilterAction[] = ["BLOCK", "BLUR", "WARN", "SHOW_LESS", "ALLOW"];
const typeOptions: RuleType[] = ["KEYWORD", "PHRASE", "HASHTAG", "ACCOUNT", "DOMAIN", "REGEX"];

export function FilterRulesDashboard() {
  const [rules, setRules] = useState<FilterRule[]>([]);
  const [type, setType] = useState<RuleType>("KEYWORD");
  const [value, setValue] = useState("");
  const [action, setAction] = useState<FilterAction>("BLOCK");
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
      setError("Enter a keyword, phrase, account, domain, or regex value.");
      return;
    }

    const request: CreateFilterRuleRequest = {
      type,
      value: value.trim(),
      action,
      priority: action === "ALLOW" ? 1000 : 100,
      platformScope: [],
      languageScope: [],
      enabled: true,
    };

    if (hasDuplicateRule(rules, request)) {
      setError("That rule already exists. Use Sync in the extension to refresh it there.");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      const created = await client.createFilterRule(request);
      setRules((current) => [created, ...current]);
      setValue("");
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

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="AGuard navigation">
        <div className="brand">
          <span className="brand-mark">
            <ShieldCheck size={18} aria-hidden="true" />
          </span>
          <span>AGuard AI</span>
        </div>
        <ul className="nav-list">
          <li className="nav-item active">
            <EyeOff size={17} aria-hidden="true" />
            Filters
          </li>
          <li className="nav-item">
            <PauseCircle size={17} aria-hidden="true" />
            Profiles
          </li>
          <li className="nav-item">
            <CheckCircle2 size={17} aria-hidden="true" />
            Privacy
          </li>
        </ul>
      </aside>

      <main className="main">
        <div className="topbar">
          <div>
            <p className="eyebrow">Personal Content Firewall</p>
            <h1>Filter Rules</h1>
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
          <span>{rules.length} rules</span>
          <span>Cloud analysis off</span>
          <span>Profile: Default</span>
          {authSnapshot.enabled ? (
            <span>
              {authSnapshot.authenticated
                ? `Signed in${authSnapshot.profile.email ? ` as ${authSnapshot.profile.email}` : ""}`
                : "Sign in required"}
            </span>
          ) : (
            <span>Development auth</span>
          )}
        </div>

        {error ? (
          <div className="error" role="alert">
            {error}
          </div>
        ) : null}

        {authSnapshot.enabled && !authSnapshot.authenticated ? (
          <section className="panel auth-panel" aria-labelledby="signin-title">
            <h2 id="signin-title">Sign in to manage rules</h2>
            <p>
              AGuard needs your account token to sync rules with the hosted API. Local filtering
              still happens in the browser after the extension syncs your rules.
            </p>
            <button className="button-primary" type="button" onClick={() => void signIn()}>
              <LogIn size={16} aria-hidden="true" />
              Sign in
            </button>
          </section>
        ) : null}

        {canManageRules ? (
          <div className="content-grid">
            <section className="panel" aria-labelledby="new-rule-title">
              <h2 id="new-rule-title">New Rule</h2>
              <form className="form-grid" onSubmit={(event) => void submitRule(event)}>
                <div className="field">
                  <label htmlFor="rule-type">Type</label>
                  <select
                    id="rule-type"
                    value={type}
                    onChange={(event) => setType(event.currentTarget.value as RuleType)}
                  >
                    {typeOptions.map((option) => (
                      <option key={option} value={option}>
                        {formatEnum(option)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="rule-value">Value</label>
                  <input
                    id="rule-value"
                    maxLength={512}
                    onChange={(event) => setValue(event.currentTarget.value)}
                    placeholder="Andrew Tate"
                    value={value}
                  />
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
                <button className="button-primary" disabled={isSaving} type="submit">
                  <Plus size={16} aria-hidden="true" />
                  {isSaving ? "Saving" : "Add Rule"}
                </button>
              </form>
            </section>

            <section className="panel" aria-labelledby="rules-title">
              <h2 id="rules-title">Active Rules</h2>
              {isLoading ? (
                <div className="empty-state">Loading rules</div>
              ) : rules.length === 0 ? (
                <div className="empty-state">No rules yet</div>
              ) : (
                <div className="rules-list">
                  {rules.map((rule) => (
                    <article className="rule-row" key={rule.id}>
                      <div>
                        <div className="rule-value">{rule.value}</div>
                        <div className="rule-meta">
                          <span>{formatEnum(rule.type)}</span>
                          <span>{formatEnum(rule.action)}</span>
                          <span>Priority {rule.priority}</span>
                        </div>
                      </div>
                      <button
                        aria-label={`Delete rule ${rule.value}`}
                        className="button-danger"
                        onClick={() => void deleteRule(rule.id)}
                        title="Delete rule"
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

        <section className="panel" aria-labelledby="privacy-title">
          <h2 id="privacy-title">Privacy Status</h2>
          <div className="status-line">
            <span className="pill">
              <ShieldCheck size={15} aria-hidden="true" />
              Raw content stays local
            </span>
            <span className="pill">
              <AlertTriangle size={15} aria-hidden="true" />
              Remote AI disabled
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}

function formatEnum(valueToFormat: string): string {
  return valueToFormat
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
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

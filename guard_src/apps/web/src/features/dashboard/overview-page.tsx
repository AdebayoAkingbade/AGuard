"use client";

import type { FilterRule, RuleType } from "@aguard/domain";
import {
  Activity,
  Ban,
  CheckCircle2,
  Clock3,
  Eye,
  EyeOff,
  ListChecks,
  LogIn,
  LogOut,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { ReactNode } from "react";
import { PageHeader, StatusPill } from "./app-shell";
import { useCustomerProtectionData } from "./customer-data";

export function OverviewPage() {
  const {
    authSnapshot,
    error,
    isLoading,
    refresh,
    rules,
    signIn,
    signOut,
    summary,
  } = useCustomerProtectionData();
  const needsSignIn = authSnapshot.enabled && !authSnapshot.authenticated;
  const syncStatus = syncStatusLabel(needsSignIn, Boolean(error), isLoading);
  const greeting = greetingForNow();
  const topCategories = summarizeRuleTypes(rules);

  return (
    <>
      <PageHeader
        actions={
          <>
            <StatusPill tone={summary.activeRules > 0 ? "success" : "warning"}>
              <ShieldCheck size={15} aria-hidden="true" />
              {summary.activeRules > 0 ? "Protected" : "Ready"}
            </StatusPill>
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
            <button className="button-secondary" type="button" onClick={() => void refresh()}>
              <RefreshCcw size={16} aria-hidden="true" />
              Refresh
            </button>
          </>
        }
        eyebrow="AGuard"
        subtitle="Your protection status, active filters, AI mode, and recent activity in one place."
        title={greeting}
      />

      {error ? (
        <div className="notice-panel warning" role="status">
          {error}
        </div>
      ) : null}

      <section className="dashboard-grid" aria-label="Protection overview">
        <article className="metric-panel metric-hero">
          <div>
            <p className="panel-kicker">Protection</p>
            <h2>{summary.activeRules > 0 ? "AGuard is protecting you" : "AGuard is ready"}</h2>
          </div>
          <StatusPill tone={summary.activeRules > 0 ? "success" : "warning"}>
            <CheckCircle2 size={15} aria-hidden="true" />
            {summary.activeRules > 0 ? "Active" : "Add filters"}
          </StatusPill>
          <p>
            Local filtering runs in the browser extension using your saved filters. Cloud sync and
            account features are available after sign-in.
          </p>
        </article>

        <MetricTile
          icon={<ListChecks size={18} aria-hidden="true" />}
          label="active filters"
          value={isLoading ? "..." : String(summary.activeRules)}
        />
        <MetricTile
          icon={<Ban size={18} aria-hidden="true" />}
          label="block filters"
          value={isLoading ? "..." : String(summary.byAction.BLOCK)}
        />
        <MetricTile
          icon={<Clock3 size={18} aria-hidden="true" />}
          label="sync"
          tone="warm"
          value={syncStatus}
        />
      </section>

      <section className="content-grid wide-left">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Today</p>
              <h2>Protection setup</h2>
            </div>
            <span className="action-chip neutral">{summary.totalRules} total</span>
          </div>
          <div className="insight-list">
            <InsightRow icon={<Ban size={16} />} label="Blocked by filters" value={summary.byAction.BLOCK} />
            <InsightRow icon={<EyeOff size={16} />} label="Blurred by filters" value={summary.byAction.BLUR} />
            <InsightRow icon={<Eye size={16} />} label="Warnings" value={summary.byAction.WARN} />
            <InsightRow icon={<CheckCircle2 size={16} />} label="Allowed exceptions" value={summary.byAction.ALLOW} />
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">AI</p>
              <h2>AI Protection</h2>
            </div>
            <StatusPill>
              <Sparkles size={15} aria-hidden="true" />
              Local first
            </StatusPill>
          </div>
          <div className="status-stack">
            <StatusLine label="Current profile" value="Personal" />
            <StatusLine label="Local protection" value="Active when the extension has synced filters" />
            <StatusLine label="Cloud AI" value="Not connected" />
            <StatusLine label="Sync" value={syncStatus} />
          </div>
        </article>
      </section>

      <section className="content-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Filtered categories</p>
              <h2>Top filter types</h2>
            </div>
            <ListChecks size={18} aria-hidden="true" />
          </div>
          {topCategories.length > 0 ? (
            <div className="soft-list">
              {topCategories.map((category) => (
                <div className="soft-list-row" key={category.label}>
                  <span>{category.label}</span>
                  <strong>{category.count}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state compact left">
              Add filters for people, topics, websites, hashtags, or categories and they will
              appear here.
            </div>
          )}
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Activity</p>
              <h2>Recent protection events</h2>
            </div>
            <Activity size={18} aria-hidden="true" />
          </div>
          <div className="empty-state compact left">
            Your protection activity will appear here once AGuard records events for this account.
          </div>
        </article>
      </section>
    </>
  );
}

function MetricTile({
  icon,
  label,
  tone = "calm",
  value,
}: {
  icon: ReactNode;
  label: string;
  tone?: "calm" | "warm";
  value: string;
}) {
  return (
    <article className="metric-panel">
      <span className={`summary-icon ${tone}`}>{icon}</span>
      <strong>{value}</strong>
      <span>{label}</span>
    </article>
  );
}

function InsightRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="insight-row">
      <span>{icon}</span>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function StatusLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="status-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function syncStatusLabel(needsSignIn: boolean, hasError: boolean, isLoading: boolean): string {
  if (needsSignIn) {
    return "Sign in";
  }

  if (hasError) {
    return "Unavailable";
  }

  if (isLoading) {
    return "Checking";
  }

  return "Up to date";
}

function greetingForNow(): string {
  const hour = new Date().getHours();
  if (hour < 12) {
    return "Good morning";
  }

  if (hour < 18) {
    return "Good afternoon";
  }

  return "Good evening";
}

function summarizeRuleTypes(rules: FilterRule[]): Array<{ label: string; count: number }> {
  const counts = new Map<string, number>();
  for (const rule of rules) {
    if (!rule.enabled) {
      continue;
    }

    const label = ruleTypeLabel(rule.type);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((left, right) => right.count - left.count)
    .slice(0, 4);
}

function ruleTypeLabel(type: RuleType): string {
  switch (type) {
    case "ENTITY":
    case "ACCOUNT":
      return "People";
    case "TOPIC":
      return "Topics";
    case "DOMAIN":
      return "Websites";
    case "HASHTAG":
      return "Hashtags";
    case "CATEGORY":
      return "Categories";
    case "KEYWORD":
    case "PHRASE":
      return "Keywords";
    case "SENTIMENT":
      return "Tone";
    case "REGEX":
      return "Advanced";
    default:
      return "Filters";
  }
}

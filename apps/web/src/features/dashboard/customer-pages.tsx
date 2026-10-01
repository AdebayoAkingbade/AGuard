"use client";

import {
  Activity,
  Bell,
  Brain,
  CheckCircle2,
  CloudOff,
  CreditCard,
  Download,
  FileText,
  Globe2,
  KeyRound,
  Languages,
  LockKeyhole,
  MonitorCheck,
  Palette,
  PlugZap,
  RefreshCcw,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserRound,
  UsersRound,
  XCircle,
} from "lucide-react";
import type { ReactNode } from "react";
import { PageHeader, StatusPill } from "./app-shell";
import { useCustomerProtectionData } from "./customer-data";

export function ShieldPage() {
  const { authSnapshot, error, isLoading, refresh, summary } = useCustomerProtectionData();
  const needsSignIn = authSnapshot.enabled && !authSnapshot.authenticated;
  const active = summary.activeRules > 0;

  return (
    <>
      <PageHeader
        actions={
          <>
            <StatusPill tone={active ? "success" : "warning"}>
              <ShieldCheck size={15} aria-hidden="true" />
              {active ? "Active" : "Ready"}
            </StatusPill>
            <button className="button-secondary" type="button" onClick={() => void refresh()}>
              <RefreshCcw size={16} aria-hidden="true" />
              Refresh
            </button>
          </>
        }
        eyebrow="Protection"
        subtitle="See whether your current device, filters, profile, and AI mode are ready."
        title="Shield"
      />

      {error ? <div className="notice-panel warning">{error}</div> : null}

      <section className="capability-hero">
        <span className="summary-icon calm">
          <Shield size={20} aria-hidden="true" />
        </span>
        <div>
          <p className="panel-kicker">Protection status</p>
          <h2>{active ? "Your protection is active" : "Your shield is ready to set up"}</h2>
          <p>
            AGuard applies your saved filters locally in the browser extension. Add filters and
            sign in to keep them synchronized across devices.
          </p>
        </div>
      </section>

      <section className="content-grid wide-left">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Current shield</p>
              <h2>Protection details</h2>
            </div>
            <MonitorCheck size={18} aria-hidden="true" />
          </div>
          <div className="status-stack">
            <StatusLine label="Protection" value={active ? "Active" : "Ready"} />
            <StatusLine label="Profile" value="Personal" />
            <StatusLine
              label="Rules"
              value={isLoading ? "Checking" : `${summary.activeRules} active`}
            />
            <StatusLine label="Devices" value="Browser extension supported" />
            <StatusLine label="AI" value="Local protection first" />
            <StatusLine label="Sync" value={syncStatusLabel(needsSignIn, Boolean(error), isLoading)} />
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Coverage</p>
              <h2>What AGuard can protect</h2>
            </div>
            <SlidersHorizontal size={18} aria-hidden="true" />
          </div>
          <div className="feature-list">
            <FeatureLine icon={<CheckCircle2 size={16} />} text="People, topics, keywords, websites, hashtags, and categories" />
            <FeatureLine icon={<CheckCircle2 size={16} />} text="Block, blur, warn, and allow decisions" />
            <FeatureLine icon={<CheckCircle2 size={16} />} text="Offline use after filters are saved in the extension" />
            <FeatureLine icon={<XCircle size={16} />} text="Advanced device protection is not available on this device yet" />
          </div>
        </article>
      </section>
    </>
  );
}

export function AiProtectionPage() {
  return (
    <>
      <PageHeader
        actions={
          <StatusPill tone="success">
            <Sparkles size={15} aria-hidden="true" />
            Local protection active
          </StatusPill>
        }
        eyebrow="AI"
        subtitle="Choose how AGuard classifies content before the policy engine decides whether to allow, blur, warn, or block."
        title="AI Protection"
      />

      <section className="capability-hero">
        <span className="summary-icon calm">
          <Brain size={20} aria-hidden="true" />
        </span>
        <div>
          <p className="panel-kicker">Current mode</p>
          <h2>Local protection is active</h2>
          <p>
            AGuard currently uses local filter signals by default. Cloud AI is optional and is not
            connected for this account.
          </p>
        </div>
      </section>

      <section className="content-grid wide-left">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Local AI</p>
              <h2>Fast, private protection</h2>
            </div>
            <ShieldCheck size={18} aria-hidden="true" />
          </div>
          <div className="feature-list horizontal">
            <FeatureLine
              icon={<CheckCircle2 size={16} />}
              text="Fast decisions from saved local filters"
            />
            <FeatureLine
              icon={<CheckCircle2 size={16} />}
              text="No raw page text sent to AGuard for local filtering"
            />
            <FeatureLine
              icon={<CheckCircle2 size={16} />}
              text="No paid AI provider required for saved filters"
            />
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Cloud AI</p>
              <h2>Optional provider</h2>
            </div>
            <CloudOff size={18} aria-hidden="true" />
          </div>
          <div className="status-stack">
            <StatusLine label="AI provider" value="Not connected" />
            <StatusLine label="Supported choices" value="OpenAI, Anthropic, Gemini, OpenRouter, compatible providers" />
            <StatusLine label="Your own provider" value="You pay the provider directly" />
            <StatusLine label="AGuard-managed AI" value="Optional paid usage when available" />
          </div>
          <div className="button-stack with-margin">
            <button className="button-secondary" disabled type="button">
              <PlugZap size={16} aria-hidden="true" />
              Connect provider
            </button>
          </div>
        </article>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Decision model</p>
            <h2>How AI signals are used</h2>
          </div>
          <Brain size={18} aria-hidden="true" />
        </div>
        <div className="feature-list horizontal">
          <FeatureLine icon={<CheckCircle2 size={16} />} text="AI can identify topics, people, safety categories, and context." />
          <FeatureLine icon={<CheckCircle2 size={16} />} text="AI produces classification signals." />
          <FeatureLine icon={<ShieldCheck size={16} />} text="AGuard policy makes the final allow, blur, warn, or block decision." />
        </div>
      </section>
    </>
  );
}

export function ActivityPage() {
  return (
    <>
      <PageHeader
        actions={
          <StatusPill>
            <Activity size={15} aria-hidden="true" />
            No activity yet
          </StatusPill>
        }
        eyebrow="Activity"
        subtitle="Review protection events from your account when activity history is available."
        title="Activity"
      />

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">History</p>
            <h2>Protection activity</h2>
          </div>
          <div className="segmented-controls" aria-label="Activity filter">
            <button className="is-selected" type="button">All</button>
            <button type="button">Blocked</button>
            <button type="button">Blurred</button>
            <button type="button">Warned</button>
          </div>
        </div>
        <div className="empty-state left">
          Your protection activity will appear here once AGuard starts protecting content on this
          account.
        </div>
      </section>
    </>
  );
}

export function BillingPage() {
  return (
    <>
      <PageHeader
        actions={
          <StatusPill tone="success">
            <CreditCard size={15} aria-hidden="true" />
            Free plan
          </StatusPill>
        }
        eyebrow="Account"
        subtitle="Manage your AGuard plan and AI usage choices."
        title="Billing"
      />

      <section className="content-grid wide-left">
        <article className="plan-card">
          <div>
            <p className="panel-kicker">Your AGuard plan</p>
            <h2>Free</h2>
            <strong className="price">$0/month</strong>
          </div>
          <div className="feature-list">
            <FeatureLine icon={<CheckCircle2 size={16} />} text="Local protection" />
            <FeatureLine icon={<CheckCircle2 size={16} />} text="Basic filters" />
            <FeatureLine icon={<CheckCircle2 size={16} />} text="Personal profile" />
            <FeatureLine icon={<CheckCircle2 size={16} />} text="Local filter decisions" />
          </div>
          <button className="button-secondary" disabled type="button">
            <CreditCard size={16} aria-hidden="true" />
            Change plan
          </button>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">AI providers</p>
              <h2>Provider billing</h2>
            </div>
            <PlugZap size={18} aria-hidden="true" />
          </div>
          <div className="status-stack">
            <StatusLine label="Your own provider" value="You pay the provider directly" />
            <StatusLine label="AGuard AI" value="Optional paid usage when available" />
            <StatusLine label="Invoices" value="No invoices yet" />
            <StatusLine label="Usage" value="No cloud AI usage yet" />
          </div>
        </article>
      </section>
    </>
  );
}

export function SettingsPage() {
  const settings = [
    { icon: <UserRound size={18} />, title: "Account", description: "Name, email, and sign-in preferences.", status: "Account mode" },
    { icon: <KeyRound size={18} />, title: "Security", description: "Authentication and active sessions.", status: "Protected" },
    { icon: <Palette size={18} />, title: "Appearance", description: "Theme and display preferences.", status: "System" },
    { icon: <Bell size={18} />, title: "Notifications", description: "Protection summaries and alerts.", status: "Quiet" },
    { icon: <Languages size={18} />, title: "Language", description: "Language and locale preferences.", status: "Default" },
    { icon: <LockKeyhole size={18} />, title: "Privacy", description: "Data, cookies, and AI privacy controls.", status: "Local first" },
    { icon: <Brain size={18} />, title: "AI", description: "Local and cloud AI protection settings.", status: "Local" },
    { icon: <MonitorCheck size={18} />, title: "Devices", description: "Extension and future device connections.", status: "Extension" },
    { icon: <UsersRound size={18} />, title: "Family", description: "Children, devices, and requests after setup.", status: "Not set up" },
    { icon: <Globe2 size={18} />, title: "Integrations", description: "Connected providers and future services.", status: "None" },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Account"
        subtitle="Secondary configuration for your AGuard account and protection experience."
        title="Settings"
      />

      <section className="settings-grid" aria-label="Settings">
        {settings.map((item) => (
          <article className="setting-card" key={item.title}>
            <span className="summary-icon calm">{item.icon}</span>
            <div>
              <h2>{item.title}</h2>
              <p>{item.description}</p>
            </div>
            <StatusPill>{item.status}</StatusPill>
          </article>
        ))}
      </section>
    </>
  );
}

export function DataActionsPanel() {
  return (
    <article className="panel">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Data</p>
          <h2>Account data</h2>
        </div>
        <FileText size={18} aria-hidden="true" />
      </div>
      <div className="button-stack">
        <button className="button-secondary" disabled type="button">
          <Download size={16} aria-hidden="true" />
          Export my data
        </button>
        <button className="button-danger text-danger" disabled type="button">
          <Trash2 size={16} aria-hidden="true" />
          Delete my account
        </button>
      </div>
      <p className="helper-text">
        These actions require a signed-in account and an extra confirmation step before they can run.
      </p>
    </article>
  );
}

function FeatureLine({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <div className="feature-line">
      <span>{icon}</span>
      <span>{text}</span>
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
    return "Sign in to sync";
  }

  if (hasError) {
    return "Unavailable";
  }

  if (isLoading) {
    return "Checking";
  }

  return "Up to date";
}

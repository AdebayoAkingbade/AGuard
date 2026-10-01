"use client";

import {
  BarChart3,
  CloudOff,
  Cookie,
  KeyRound,
  LockKeyhole,
  Server,
  ShieldCheck,
} from "lucide-react";
import type { ReactNode } from "react";
import { PageHeader, StatusPill } from "./app-shell";
import { DataActionsPanel } from "./customer-pages";

interface PrivacyControl {
  title: string;
  description: string;
  status: string;
  tone: "neutral" | "success" | "warning" | "danger";
}

const processingControls: PrivacyControl[] = [
  {
    title: "Local processing",
    description: "The browser extension checks saved filters on-device when protection is running.",
    status: "Active",
    tone: "success",
  },
  {
    title: "Cloud AI",
    description: "No cloud AI provider is connected for this account.",
    status: "Not connected",
    tone: "neutral",
  },
  {
    title: "Analytics",
    description: "Local protection does not need raw protected content for product analytics.",
    status: "Off",
    tone: "success",
  },
  {
    title: "Content retention",
    description: "Protection events are designed around hashes and metadata rather than raw page text.",
    status: "Metadata only",
    tone: "warning",
  },
];

export function PrivacyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Account"
        subtitle="Review how AGuard processes protection data and manage privacy-sensitive actions."
        title="Privacy Center"
      />

      <section className="privacy-hero" aria-labelledby="privacy-processing-title">
        <div>
          <p className="panel-kicker">Protection & processing</p>
          <h2 id="privacy-processing-title">Local-first protection</h2>
          <p>
            AGuard can apply saved filters in the extension without sending raw social posts or page
            text to a cloud AI provider.
          </p>
        </div>
        <StatusPill tone="success">
          <ShieldCheck size={15} aria-hidden="true" />
          Local processing active
        </StatusPill>
      </section>

      <section className="settings-grid" aria-label="Privacy controls">
        {processingControls.map((control) => (
          <article className="setting-card" key={control.title}>
            <div>
              <h2>{control.title}</h2>
              <p>{control.description}</p>
            </div>
            <StatusPill tone={control.tone}>{control.status}</StatusPill>
          </article>
        ))}
      </section>

      <section className="content-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Preferences</p>
              <h2>Controls</h2>
            </div>
            <LockKeyhole size={18} aria-hidden="true" />
          </div>
          <div className="privacy-action-list">
            <PrivacyAction icon={<Cookie size={16} />} label="Cookies" value="Preference controls coming soon" />
            <PrivacyAction icon={<KeyRound size={16} />} label="AI providers" value="No provider connected" />
            <PrivacyAction icon={<Server size={16} />} label="Extension permissions" value="Managed in your browser" />
          </div>
        </article>

        <DataActionsPanel />
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">AI privacy</p>
            <h2>Provider privacy</h2>
          </div>
          <CloudOff size={18} aria-hidden="true" />
        </div>
        <div className="status-stack">
          <StatusLine label="Connected AI providers" value="None" />
          <StatusLine label="Browser extension" value="Does not need provider keys for local protection" />
          <StatusLine label="Cloud AI" value="Off until you connect a provider" />
          <StatusLine label="Data export" value="Requires signed-in account confirmation" />
        </div>
      </section>
    </>
  );
}

function PrivacyAction({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="privacy-action">
      <span>{icon}</span>
      <strong>{label}</strong>
      <span>{value}</span>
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

export function PrivacySummaryPanel() {
  return (
    <section className="panel" aria-labelledby="privacy-title">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Privacy</p>
          <h2 id="privacy-title">Privacy status</h2>
        </div>
        <BarChart3 size={18} aria-hidden="true" />
      </div>
      <div className="status-line">
        <StatusPill tone="success">
          <ShieldCheck size={15} aria-hidden="true" />
          Local processing
        </StatusPill>
        <StatusPill>
          <CloudOff size={15} aria-hidden="true" />
          Cloud AI not connected
        </StatusPill>
      </div>
    </section>
  );
}

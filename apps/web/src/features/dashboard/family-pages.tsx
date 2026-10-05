"use client";

import {
  ArrowRight,
  CheckCircle2,
  Circle,
  LockKeyhole,
  MonitorSmartphone,
  RefreshCcw,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import type { ReactNode } from "react";
import { PageHeader, StatusPill } from "./app-shell";
import { useFamilyProtectionData } from "./family-data";

const setupSteps = [
  "Add child",
  "Choose protection level",
  "Select devices",
  "Confirm protection",
  "Finish",
];

const protectionCategories = [
  "Adult content",
  "Sexual content",
  "Gambling",
  "Drugs",
  "Violence",
  "Harassment",
  "Dangerous challenges",
  "Other age-inappropriate content",
];

export function FamilyProtectionHomePage() {
  const { dashboard, error, isLoading, refresh } = useFamilyProtectionData();

  return (
    <>
      <PageHeader
        actions={
          <>
            <StatusPill tone="success">
              <ShieldCheck size={15} aria-hidden="true" />
              Protection ON
            </StatusPill>
            <button className="button-secondary" type="button" onClick={() => void refresh()}>
              <RefreshCcw size={16} aria-hidden="true" />
              Refresh
            </button>
          </>
        }
        eyebrow="Protection"
        subtitle="A quick view of children, devices, and today’s protection activity."
        title="Family protection"
      />

      {error ? <div className="notice-panel warning">{error}</div> : null}

      <section className="family-home-grid" aria-label="Family protection overview">
        <article className="metric-panel metric-hero">
          <div>
            <p className="panel-kicker">Protection</p>
            <h2>{dashboard.family.protectionOn ? "ON" : "Needs attention"}</h2>
          </div>
          <StatusPill tone={dashboard.family.protectionOn ? "success" : "warning"}>
            <CheckCircle2 size={15} aria-hidden="true" />
            {dashboard.family.protectionOn ? "Protected" : "Review"}
          </StatusPill>
          <p>{isLoading ? "Checking family protection." : "Children and devices are protected."}</p>
          <a className="button-primary link-button" href="/children">
            Manage protection
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        </article>

        <SummaryList
          icon={<UsersRound size={18} aria-hidden="true" />}
          label="Children"
          rows={dashboard.children.map((child) => ({
            label: child.displayName,
            value: child.protected ? "Protected" : "Review",
          }))}
        />

        <SummaryList
          icon={<MonitorSmartphone size={18} aria-hidden="true" />}
          label="Devices"
          rows={dashboard.devices.map((device) => ({
            label: device.name,
            value: device.protected ? "Protected" : "Review",
          }))}
        />

        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Recent activity</p>
              <h2>Today</h2>
            </div>
          </div>
          <div className="insight-list">
            <InsightRow label="Items blocked" value={dashboard.activity.blockedToday} />
            <InsightRow label="Warnings" value={dashboard.activity.warningsToday} />
          </div>
        </article>
      </section>
    </>
  );
}

export function ChildrenPage() {
  const { dashboard } = useFamilyProtectionData();

  return (
    <>
      <PageHeader
        actions={
          <StatusPill tone="success">
            <ShieldCheck size={15} aria-hidden="true" />
            Protected
          </StatusPill>
        }
        eyebrow="Children"
        subtitle="Simple protection setup for each child."
        title="Children"
      />

      <section className="content-grid wide-left">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Guided setup</p>
              <h2>Child protection flow</h2>
            </div>
          </div>
          <div className="setup-steps">
            {setupSteps.map((step, index) => (
              <div className="setup-step" key={step}>
                <span>{index + 1}</span>
                <strong>{step}</strong>
              </div>
            ))}
          </div>
          <div className="preset-row" aria-label="Protection levels">
            <button className="is-selected" type="button">Child</button>
            <button type="button">Teen</button>
            <button type="button">Custom</button>
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Children</p>
              <h2>Protected profiles</h2>
            </div>
          </div>
          <div className="soft-list">
            {dashboard.children.map((child) => (
              <div className="soft-list-row" key={child.id}>
                <span>{child.displayName}</span>
                <strong>{child.protected ? "Protected" : "Review"}</strong>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Categories</p>
            <h2>Protection categories</h2>
          </div>
        </div>
        <div className="category-grid">
          {protectionCategories.map((category) => (
            <span className="category-chip" key={category}>
              <CheckCircle2 size={15} aria-hidden="true" />
              {category}
            </span>
          ))}
        </div>
      </section>
    </>
  );
}

export function DevicesPage() {
  const { dashboard } = useFamilyProtectionData();

  return (
    <>
      <PageHeader
        actions={
          <StatusPill tone="success">
            <MonitorSmartphone size={15} aria-hidden="true" />
            Devices protected
          </StatusPill>
        }
        eyebrow="Devices"
        subtitle="Phones, tablets, and browser devices assigned to child protection."
        title="Devices"
      />

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="panel-kicker">Assigned devices</p>
            <h2>Protection status</h2>
          </div>
        </div>
        <div className="device-list">
          {dashboard.devices.map((device) => (
            <article className="device-row" key={device.id}>
              <span className="summary-icon calm">
                <MonitorSmartphone size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>{device.name}</strong>
                <span>{childNameFor(dashboard, device.childProfileId)}</span>
              </div>
              <StatusPill tone={device.protected ? "success" : "warning"}>
                {device.protected ? "Protected" : "Review"}
              </StatusPill>
            </article>
          ))}
        </div>
      </section>

      <section className="content-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Phone</p>
              <h2>Protection: ON</h2>
            </div>
            <StatusPill tone="success">Active</StatusPill>
          </div>
          <div className="status-stack">
            <StatusLine label="Screen protection" value="Active" />
            <StatusLine label="Protected apps" value="5" />
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Needs attention</p>
              <h2>Screen protection is turned off</h2>
            </div>
            <StatusPill tone="warning">Fix protection</StatusPill>
          </div>
          <p className="helper-text">
            If Android permission is turned off, AGuard will tell you coverage is reduced.
          </p>
        </article>
      </section>
    </>
  );
}

export function ParentActivityPage() {
  const { dashboard } = useFamilyProtectionData();

  return (
    <>
      <PageHeader
        actions={
          <StatusPill>
            <Circle size={15} aria-hidden="true" />
            Privacy safe
          </StatusPill>
        }
        eyebrow="Activity"
        subtitle="Aggregate protection activity without private message content."
        title="Activity"
      />

      <section className="content-grid wide-left">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Today</p>
              <h2>Protection summary</h2>
            </div>
          </div>
          <div className="insight-list">
            <InsightRow label="Blocked" value={dashboard.activity.blockedToday} />
            <InsightRow label="Warnings" value={dashboard.activity.warningsToday} />
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Categories</p>
              <h2>Activity by category</h2>
            </div>
            <LockKeyhole size={18} aria-hidden="true" />
          </div>
          <div className="soft-list">
            {dashboard.activity.categories.map((category) => (
              <div className="soft-list-row" key={category.category}>
                <span>{category.label}</span>
                <strong>{category.count}</strong>
              </div>
            ))}
          </div>
        </article>
      </section>
    </>
  );
}

function SummaryList({
  icon,
  label,
  rows,
}: {
  icon: ReactNode;
  label: string;
  rows: Array<{ label: string; value: string }>;
}) {
  return (
    <article className="panel">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">{label}</p>
          <h2>{label}</h2>
        </div>
        {icon}
      </div>
      <div className="soft-list">
        {rows.map((row) => (
          <div className="soft-list-row" key={`${label}-${row.label}`}>
            <span>{row.label}</span>
            <strong>{row.value}</strong>
          </div>
        ))}
      </div>
    </article>
  );
}

function InsightRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="insight-row">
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

function childNameFor(
  dashboard: ReturnType<typeof useFamilyProtectionData>["dashboard"],
  childProfileId: string,
): string {
  return dashboard.children.find((child) => child.id === childProfileId)?.displayName ?? "Child";
}

"use client";

import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Eye,
  LockKeyhole,
  MonitorSmartphone,
  RefreshCcw,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import type { ReactNode } from "react";
import { AreaChart, BarList } from "../../components/charts";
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
  const protectedDevices = dashboard.devices.filter((device) => device.protected).length;
  const protectedChildren = dashboard.children.filter((child) => child.protected).length;
  const needsAttention =
    dashboard.devices.length > protectedDevices || dashboard.children.length > protectedChildren;
  const isEmpty = !isLoading && dashboard.children.length === 0 && dashboard.devices.length === 0;

  return (
    <>
      <PageHeader
        actions={
          <>
            <StatusPill tone={isEmpty ? "neutral" : needsAttention ? "warning" : "success"}>
              <ShieldCheck size={15} aria-hidden="true" />
              {isEmpty ? "Not set up" : needsAttention ? "Needs attention" : "Protection on"}
            </StatusPill>
            <button className="button-secondary" type="button" onClick={() => void refresh()}>
              <RefreshCcw size={16} aria-hidden="true" />
              Refresh
            </button>
          </>
        }
        eyebrow="Overview"
        subtitle="Children, devices and today's protection activity."
        title="Dashboard"
      />

      {error ? <div className="notice-panel warning">{error}</div> : null}

      <section className="stat-grid" aria-label="Protection summary">
        <StatCard
          icon={<MonitorSmartphone size={18} aria-hidden="true" />}
          label="Protected devices"
          note={`of ${dashboard.devices.length} enrolled`}
          value={isLoading ? "…" : String(protectedDevices)}
        />
        <StatCard
          icon={<UsersRound size={18} aria-hidden="true" />}
          label="Children"
          note={`${protectedChildren} protected`}
          value={isLoading ? "…" : String(dashboard.children.length)}
        />
        <StatCard
          icon={<ShieldCheck size={18} aria-hidden="true" />}
          label="Blocked today"
          note="Content stopped before viewing"
          value={isLoading ? "…" : String(dashboard.activity.blockedToday)}
        />
        <StatCard
          icon={<Eye size={18} aria-hidden="true" />}
          label="Warnings today"
          note="Content shown with a warning"
          tone={dashboard.activity.warningsToday > 0 ? "warn" : "ok"}
          value={isLoading ? "…" : String(dashboard.activity.warningsToday)}
        />
      </section>

      {isEmpty ? (
        <article className="panel metric-hero onboarding">
          <p className="panel-kicker">Get started</p>
          <h2>Protect your first device</h2>
          <p>
            Create a child profile, then install AGuard on their phone, tablet or computer. You
            control everything from here.
          </p>
          <a className="button-primary link-button" href="/children">
            Add a child profile
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        </article>
      ) : null}

      <section className="chart-grid" aria-label="Activity">
        <article className="panel chart-panel">
          <div className="panel-heading">
            <h2>Protection activity</h2>
          </div>
          <AreaChart
            emptyLabel="Your 7-day trend appears after a few days of activity."
            labels={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]}
          />
        </article>
        <article className="panel chart-panel">
          <div className="panel-heading">
            <h2>Top categories</h2>
          </div>
          {dashboard.activity.categories.length > 0 ? (
            <BarList
              rows={dashboard.activity.categories.map((category) => ({
                label: category.label,
                value: category.count,
              }))}
            />
          ) : (
            <div className="empty-state compact left">Nothing blocked yet today.</div>
          )}
        </article>
      </section>

      <section className="dashboard-bottom" aria-label="Devices and children">
        <article className="panel chart-panel">
          <div className="panel-heading">
            <h2>Devices</h2>
            <a className="button-secondary link-button" href="/devices">
              Manage
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
          {dashboard.devices.length === 0 ? (
            <div className="empty-state compact left">No devices enrolled yet.</div>
          ) : (
            <table className="device-table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Platform</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.devices.map((device) => (
                  <tr key={device.id}>
                    <td>{device.name}</td>
                    <td>{device.platform}</td>
                    <td>
                      <StatusPill tone={device.protected ? "success" : "warning"}>
                        {device.protected ? "Protected" : "Review"}
                      </StatusPill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </article>
        <article className="panel chart-panel">
          <div className="panel-heading">
            <h2>Children</h2>
            <a className="button-secondary link-button" href="/children">
              Manage
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
          {dashboard.children.length === 0 ? (
            <div className="empty-state compact left">No child profiles yet.</div>
          ) : (
            <table className="device-table">
              <tbody>
                {dashboard.children.map((child) => (
                  <tr key={child.id}>
                    <td>{child.displayName}</td>
                    <td>{child.preset}</td>
                    <td>
                      <StatusPill tone={child.protected ? "success" : "warning"}>
                        {child.protected ? "Protected" : "Review"}
                      </StatusPill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </article>
      </section>
    </>
  );
}

function StatCard({
  icon,
  label,
  note,
  tone = "ok",
  value,
}: {
  icon: ReactNode;
  label: string;
  note: string;
  tone?: "ok" | "warn";
  value: string;
}) {
  return (
    <article className="stat-card">
      <header>
        {icon}
        <span>{label}</span>
      </header>
      <strong>{value}</strong>
      <span className={tone === "warn" ? "stat-note warn" : "stat-note"}>{note}</span>
    </article>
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

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Brain,
  CreditCard,
  Home,
  LockKeyhole,
  Settings,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface DashboardShellProps {
  children: ReactNode;
}

interface NavigationItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface NavigationGroup {
  label: string;
  items: NavigationItem[];
}

const navigationGroups: NavigationGroup[] = [
  {
    label: "Home",
    items: [{ href: "/overview", label: "Overview", icon: Home }],
  },
  {
    label: "Protection",
    items: [
      { href: "/shield", label: "Shield", icon: Shield },
      { href: "/filters", label: "Filters", icon: SlidersHorizontal },
      { href: "/profiles", label: "Profiles", icon: UserRound },
    ],
  },
  {
    label: "AI",
    items: [{ href: "/ai/protection", label: "AI Protection", icon: Brain }],
  },
  {
    label: "Activity",
    items: [{ href: "/activity", label: "Activity", icon: Activity }],
  },
  {
    label: "Account",
    items: [
      { href: "/billing", label: "Billing", icon: CreditCard },
      { href: "/privacy", label: "Privacy", icon: LockKeyhole },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function DashboardShell({ children }: DashboardShellProps) {
  const pathname = normalizePathname(usePathname());

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="AGuard navigation">
        <Link className="brand" href={{ pathname: "/overview" }}>
          <span className="brand-mark">
            <ShieldCheck size={18} aria-hidden="true" />
          </span>
          <span>AGuard AI</span>
        </Link>
        <p className="sidebar-subtitle">Protection dashboard</p>
        <nav className="nav-list" aria-label="Primary">
          {navigationGroups.map((group) => (
            <section className="nav-group" key={group.label} aria-labelledby={`nav-${group.label}`}>
              <h2 className="nav-group-label" id={`nav-${group.label}`}>
                {group.label}
              </h2>
              <ul className="nav-group-list">
                {group.items.map((item) => {
                  const active = isActivePath(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        aria-current={active ? "page" : undefined}
                        className={active ? "nav-item active" : "nav-item"}
                        href={{ pathname: item.href }}
                      >
                        <Icon size={16} aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </nav>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}

function normalizePathname(pathname: string | null): string {
  if (!pathname || pathname === "/") {
    return "/overview";
  }

  return pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
}

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/overview") {
    return pathname === "/overview";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PageHeader({
  actions,
  eyebrow,
  subtitle,
  title,
}: {
  actions?: ReactNode;
  eyebrow: string;
  subtitle?: string;
  title: string;
}) {
  return (
    <div className="topbar">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
      </div>
      {actions ? <div className="toolbar">{actions}</div> : null}
    </div>
  );
}

export function StatusPill({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger";
}) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

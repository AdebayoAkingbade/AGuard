"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ChevronDown,
  CreditCard,
  LayoutDashboard,
  LockKeyhole,
  LogIn,
  MonitorSmartphone,
  PanelLeft,
  Settings,
  UsersRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Logo } from "../../components/logo";
import { createWebAuthClient } from "../auth/web-auth-client";

interface DashboardShellProps {
  children: ReactNode;
}

interface NavigationItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const navigationItems: NavigationItem[] = [
  { href: "/protection", label: "Dashboard", icon: LayoutDashboard },
  { href: "/children", label: "Children", icon: UsersRound },
  { href: "/devices", label: "Devices", icon: MonitorSmartphone },
  { href: "/activity", label: "Activity", icon: Activity },
  { href: "/privacy", label: "Privacy", icon: LockKeyhole },
  { href: "/billing", label: "Billing", icon: CreditCard },
  { href: "/settings", label: "Settings", icon: Settings },
];

const COLLAPSE_KEY = "aguard.sidebar.collapsed";

export function DashboardShell({ children }: DashboardShellProps) {
  const pathname = normalizePathname(usePathname());
  const [collapsed, setCollapsed] = useState(false);
  const auth = useMemo(() => createWebAuthClient(), []);
  const [account, setAccount] = useState<{ name: string; email?: string; signedIn: boolean }>({
    name: "Guest",
    signedIn: false,
  });

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {
      // storage unavailable: keep the default
    }
    const snapshot = auth.snapshot();
    setAccount({
      name: snapshot.profile.name ?? snapshot.profile.email ?? "Guest",
      ...(snapshot.profile.email ? { email: snapshot.profile.email } : {}),
      signedIn: snapshot.authenticated,
    });
  }, [auth]);

  function toggleCollapsed() {
    setCollapsed((current) => {
      try {
        window.localStorage.setItem(COLLAPSE_KEY, current ? "0" : "1");
      } catch {
        // ignore
      }
      return !current;
    });
  }

  return (
    <div className={collapsed ? "app-shell is-collapsed" : "app-shell"}>
      <aside className="sidebar" aria-label="AGuard navigation">
        <div className="sidebar-top">
          <Link aria-label="AGuard AI home" className="brand" href={{ pathname: "/protection" }}>
            <Logo collapsed={collapsed} />
          </Link>
          <button
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="icon-button"
            onClick={toggleCollapsed}
            type="button"
          >
            <PanelLeft size={16} aria-hidden="true" />
          </button>
        </div>
        <nav className="nav-list" aria-label="Primary">
          <ul className="nav-group-list">
            {navigationItems.map((item) => {
              const active = isActivePath(pathname, item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    aria-current={active ? "page" : undefined}
                    className={active ? "nav-item active" : "nav-item"}
                    href={{ pathname: item.href }}
                    title={item.label}
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="sidebar-footer">
          {account.signedIn ? null : (
            <Link className="nav-item" href={{ pathname: "/settings" }} title="Sign in">
              <LogIn size={17} aria-hidden="true" />
              <span>Sign in</span>
            </Link>
          )}
          <div className="account-card">
            <span className="avatar" aria-hidden="true">
              {account.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="account-text">
              <strong>{account.name}</strong>
              {account.email ? <small>{account.email}</small> : null}
            </span>
            <ChevronDown size={15} aria-hidden="true" />
          </div>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}

function normalizePathname(pathname: string | null): string {
  if (!pathname || pathname === "/") {
    return "/protection";
  }

  return pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
}

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/protection") {
    return pathname === "/protection" || pathname === "/overview";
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

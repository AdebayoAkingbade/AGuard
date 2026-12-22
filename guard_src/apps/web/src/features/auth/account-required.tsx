"use client";

import { LogIn, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { createWebAuthClient, type AuthSnapshot } from "./web-auth-client";

interface AccountRequiredProps {
  children: ReactNode;
  description: string;
  title: string;
}

export function AccountRequired({ children, description, title }: AccountRequiredProps) {
  const auth = useMemo(() => createWebAuthClient(), []);
  const [snapshot] = useState<AuthSnapshot>(() => auth.snapshot());
  const [error, setError] = useState<string | null>(null);

  if (!snapshot.enabled || snapshot.authenticated) {
    return children;
  }

  async function signIn() {
    setError(null);
    try {
      await auth.login(`${window.location.pathname}${window.location.search}${window.location.hash}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign-in failed.");
    }
  }

  return (
    <section className="panel auth-panel" aria-labelledby="account-required-title">
      <span className="summary-icon calm">
        <ShieldCheck size={18} aria-hidden="true" />
      </span>
      <div>
        <p className="panel-kicker">Account mode</p>
        <h2 id="account-required-title">{title}</h2>
      </div>
      <p>{description}</p>
      {error ? (
        <div className="error" role="alert">
          {error}
        </div>
      ) : null}
      <button className="button-primary" type="button" onClick={() => void signIn()}>
        <LogIn size={16} aria-hidden="true" />
        Sign in
      </button>
    </section>
  );
}

"use client";

import { createAguardApiClient } from "@aguard/api-client";
import type { FilterAction, FilterRule } from "@aguard/domain";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createWebAuthClient, type AuthSnapshot } from "../auth/web-auth-client";

export interface RuleSummary {
  activeRules: number;
  totalRules: number;
  byAction: Record<FilterAction, number>;
}

export interface CustomerProtectionData {
  authSnapshot: AuthSnapshot;
  error: string | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
  rules: FilterRule[];
  signIn: () => Promise<void>;
  signOut: () => void;
  summary: RuleSummary;
}

const emptyActionCounts: Record<FilterAction, number> = {
  ALLOW: 0,
  BLOCK: 0,
  BLUR: 0,
  SHOW_LESS: 0,
  WARN: 0,
};

export function useCustomerProtectionData(): CustomerProtectionData {
  const auth = useMemo(() => createWebAuthClient(), []);
  const [authSnapshot, setAuthSnapshot] = useState<AuthSnapshot>(() => auth.snapshot());
  const [rules, setRules] = useState<FilterRule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const client = useMemo(
    () =>
      createAguardApiClient({
        baseUrl: process.env.NEXT_PUBLIC_AGUARD_API_BASE_URL ?? "http://localhost:8080",
        accessToken: () => auth.accessToken(),
      }),
    [auth],
  );

  const refresh = useCallback(async () => {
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
    } catch {
      setError("Cloud sync is unavailable right now. Local protection can keep using saved filters.");
    } finally {
      setIsLoading(false);
    }
  }, [auth, client]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const summary = useMemo(() => summarizeRules(rules), [rules]);

  return {
    authSnapshot,
    error,
    isLoading,
    refresh,
    rules,
    signIn: () => auth.login(),
    signOut: () => auth.logout(),
    summary,
  };
}

function summarizeRules(rules: FilterRule[]): RuleSummary {
  const byAction = { ...emptyActionCounts };
  const enabledRules = rules.filter((rule) => rule.enabled);
  for (const rule of enabledRules) {
    byAction[rule.action] += 1;
  }

  return {
    activeRules: enabledRules.length,
    totalRules: rules.length,
    byAction,
  };
}

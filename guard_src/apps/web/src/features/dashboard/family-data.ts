"use client";

import { createAguardApiClient } from "@aguard/api-client";
import type { FamilyProtectionDashboard } from "@aguard/domain";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createWebAuthClient, type AuthSnapshot } from "../auth/web-auth-client";

export interface FamilyProtectionData {
  authSnapshot: AuthSnapshot;
  dashboard: FamilyProtectionDashboard;
  error: string | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
}

/** Shown while loading or when the API is unreachable. Deliberately empty: never show invented numbers. */
export const fallbackFamilyDashboard: FamilyProtectionDashboard = {
  family: { id: "local-family", name: "Family", protectionOn: false },
  children: [],
  devices: [],
  activity: { blockedToday: 0, warningsToday: 0, categories: [] },
};

export function useFamilyProtectionData(): FamilyProtectionData {
  const auth = useMemo(() => createWebAuthClient(), []);
  const [authSnapshot, setAuthSnapshot] = useState<AuthSnapshot>(() => auth.snapshot());
  const [dashboard, setDashboard] = useState<FamilyProtectionDashboard>(fallbackFamilyDashboard);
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
      setDashboard(fallbackFamilyDashboard);
      setError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const nextDashboard = await client.getFamilyProtectionDashboard();
      setDashboard(hasVisibleFamilyData(nextDashboard) ? nextDashboard : fallbackFamilyDashboard);
    } catch {
      setDashboard(fallbackFamilyDashboard);
      setError("Could not reach AGuard right now. Sign in or retry; numbers below are not live.");
    } finally {
      setIsLoading(false);
    }
  }, [auth, client]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { authSnapshot, dashboard, error, isLoading, refresh };
}

function hasVisibleFamilyData(dashboard: FamilyProtectionDashboard): boolean {
  return dashboard.children.length > 0 || dashboard.devices.length > 0;
}

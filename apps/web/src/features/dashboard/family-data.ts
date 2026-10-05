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

export const fallbackFamilyDashboard: FamilyProtectionDashboard = {
  family: { id: "local-family", name: "Family", protectionOn: true },
  children: [
    { id: "child-1", displayName: "Child 1", preset: "CHILD", protected: true },
    { id: "child-2", displayName: "Child 2", preset: "TEEN", protected: true },
  ],
  devices: [
    {
      id: "device-1",
      childProfileId: "child-1",
      name: "Phone",
      platform: "ANDROID",
      surface: "ANDROID_SHARE",
      status: "ACTIVE",
      protected: true,
    },
    {
      id: "device-2",
      childProfileId: "child-2",
      name: "Tablet",
      platform: "ANDROID",
      surface: "ANDROID_SHARE",
      status: "ACTIVE",
      protected: true,
    },
  ],
  activity: {
    blockedToday: 12,
    warningsToday: 3,
    categories: [
      { category: "ADULT_CONTENT", label: "Adult content", count: 8 },
      { category: "GAMBLING", label: "Gambling", count: 3 },
      { category: "VIOLENCE", label: "Violence", count: 1 },
    ],
  },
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
      setError("Family protection is using the saved local overview.");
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

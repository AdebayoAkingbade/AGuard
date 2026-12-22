import { describe, expect, it } from "vitest";
import type {
  DevicePolicySync,
  FamilyProtectionDashboard,
  ProtectionCategory,
} from "../src/types.js";

const requiredCategories: ProtectionCategory[] = [
  "ADULT_CONTENT",
  "SEXUAL_CONTENT",
  "GAMBLING",
  "DRUGS",
  "VIOLENCE",
  "HARASSMENT",
  "DANGEROUS_CHALLENGES",
  "OTHER_AGE_INAPPROPRIATE_CONTENT",
];

const adultCategoryRule = {
  id: "category-adult-content",
  type: "CATEGORY" as const,
  value: "Adult content",
  normalizedValue: "adult content",
  action: "BLOCK" as const,
  threshold: 0.8,
  priority: 500,
  enabled: true,
  platformScope: [],
};

describe("family protection contracts", () => {
  it("keeps parent dashboard data aggregate and privacy safe", () => {
    const dashboard: FamilyProtectionDashboard = {
      family: { id: "family-1", name: "Family", protectionOn: true },
      children: [{ id: "child-1", displayName: "Child 1", preset: "CHILD", protected: true }],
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
      ],
      activity: {
        blockedToday: 12,
        warningsToday: 3,
        categories: [{ category: "ADULT_CONTENT", label: "Adult content", count: 8 }],
      },
    };

    expect(JSON.stringify(dashboard)).not.toContain("private message");
    expect(dashboard.family.protectionOn).toBe(true);
  });

  it("requires device policy sync metadata needed for offline safety", () => {
    const sync: DevicePolicySync = {
      deviceId: "device-1",
      childProfileId: "child-1",
      policyVersion: "family-policy-v1",
      assignmentRevision: 11,
      policyStatus: "ACTIVE",
      assignmentStatus: "ACTIVE",
      revoked: false,
      lastSyncedAt: "2026-10-01T00:00:00.000Z",
      controlLevel: "PARENT_CONTROLLED",
      locked: true,
      categories: requiredCategories,
      rules: [adultCategoryRule],
      signedSnapshot: {
        keyId: "prod-2026-q4",
        algorithm: "SHA256withECDSA",
        payload: {
          policyId: "policy-1",
          familyId: "family-1",
          childProfileId: "child-1",
          deviceId: "device-1",
          assignmentId: "assignment-1",
          policyVersion: "family-policy-v1",
          versionNumber: 11,
          issuedAt: "2026-10-01T00:00:00.000Z",
          effectiveAt: "2026-10-01T00:00:00.000Z",
          expiresAt: "2026-10-08T00:00:00.000Z",
          policyStatus: "ACTIVE",
          assignmentStatus: "ACTIVE",
          revoked: false,
          controlLevel: "PARENT_CONTROLLED",
          locked: true,
          categories: requiredCategories,
          rules: [adultCategoryRule],
        },
        signature: "base64-signature",
      },
    };

    expect(sync.locked).toBe(true);
    expect(sync.signedSnapshot.payload.versionNumber).toBe(11);
    expect(sync.revoked).toBe(false);
    expect(sync.categories).toContain("DANGEROUS_CHALLENGES");
    expect(sync.rules[0]?.threshold).toBe(0.8);
  });
});

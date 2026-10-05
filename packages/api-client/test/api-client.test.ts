import type { DecisionRecord } from "@aguard/domain";
import { describe, expect, it } from "vitest";
import { createAguardApiClient, toDecisionReceiptRequest } from "../src/index.js";

const decisionRecord: DecisionRecord = {
  id: "content-1:hash",
  contentHash: "05f0f52e8f7dbf04",
  familyId: "family-1",
  childProfileId: "child-1",
  deviceId: "device-1",
  platform: "GENERIC_WEB",
  decision: {
    action: "BLOCK",
    confidence: 1,
    matchedRuleIds: ["rule-1"],
    matchedTopics: [],
    matchedEntities: [],
    matchedCategories: ["ADULT_CONTENT"],
    explanationCode: "MATCHED_KEYWORD_RULE",
    policyVersion: "filter-policy-2026-07-30",
    source: "LOCAL_RULE",
  },
  decidedAt: "2026-07-30T12:00:00.000Z",
  latencyMs: 3.6,
};

describe("toDecisionReceiptRequest", () => {
  it("maps local decision records to the backend receipt contract", () => {
    expect(toDecisionReceiptRequest(decisionRecord)).toEqual({
      decisionId: "content-1:hash",
      contentHash: "05f0f52e8f7dbf04",
      familyId: "family-1",
      childProfileId: "child-1",
      deviceId: "device-1",
      platform: "GENERIC_WEB",
      action: "BLOCK",
      matchedRuleIds: ["rule-1"],
      matchedCategories: ["ADULT_CONTENT"],
      explanationCode: "MATCHED_KEYWORD_RULE",
      source: "LOCAL_RULE",
      latencyMs: 4,
      decidedAt: "2026-07-30T12:00:00.000Z",
    });
  });

  it("uses a dedicated device credential header for device policy sync", async () => {
    let requestedDeviceToken = "";
    let requestedAuthorization = "";
    const fetchImpl: typeof fetch = async (_input, init) => {
      const headers = new Headers(init?.headers);
      requestedDeviceToken = headers.get("x-aguard-device-token") ?? "";
      requestedAuthorization = headers.get("authorization") ?? "";
      return new Response(
        JSON.stringify({
          deviceId: "device-1",
          childProfileId: "child-1",
          policyVersion: "policy-v1",
          assignmentRevision: 1,
          policyStatus: "ACTIVE",
          assignmentStatus: "ACTIVE",
          revoked: false,
          lastSyncedAt: "2026-10-01T00:00:00.000Z",
          controlLevel: "PARENT_CONTROLLED",
          locked: true,
          categories: [],
          rules: [],
          signedSnapshot: {
            keyId: "key-1",
            algorithm: "SHA256withECDSA",
            payload: {
              policyId: "policy-1",
              familyId: "family-1",
              childProfileId: "child-1",
              deviceId: "device-1",
              assignmentId: "assignment-1",
              policyVersion: "policy-v1",
              versionNumber: 1,
              issuedAt: "2026-10-01T00:00:00.000Z",
              effectiveAt: "2026-10-01T00:00:00.000Z",
              expiresAt: "2026-10-08T00:00:00.000Z",
              policyStatus: "ACTIVE",
              assignmentStatus: "ACTIVE",
              revoked: false,
              controlLevel: "PARENT_CONTROLLED",
              locked: true,
              categories: [],
              rules: [],
            },
            signature: "signature",
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    };

    const client = createAguardApiClient({
      baseUrl: "https://api.example.test",
      accessToken: "parent-token",
      fetchImpl,
    });

    await client.getDevicePolicyWithCredential("device-token");

    expect(requestedDeviceToken).toBe("device-token");
    expect(requestedAuthorization).toBe("");
  });
});

describe("createAguardApiClient", () => {
  it("posts flattened decision receipts instead of nested local records", async () => {
    let postedBody: unknown;
    const fetchImpl: typeof fetch = async (_input, init) => {
      postedBody = JSON.parse(String(init?.body));
      return new Response(null, { status: 204 });
    };

    const client = createAguardApiClient({
      baseUrl: "https://api.example.test",
      fetchImpl,
    });

    await client.recordDecision(decisionRecord);

    expect(postedBody).toEqual(toDecisionReceiptRequest(decisionRecord));
  });

  it("reads the parent family dashboard from the family protection endpoint", async () => {
    let requestedPath = "";
    const fetchImpl: typeof fetch = async (input) => {
      requestedPath = String(input);
      return new Response(
        JSON.stringify({
          family: { id: "family-1", name: "Family", protectionOn: true },
          children: [],
          devices: [],
          activity: { blockedToday: 0, warningsToday: 0, categories: [] },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    };

    const client = createAguardApiClient({
      baseUrl: "https://api.example.test",
      fetchImpl,
    });

    const dashboard = await client.getFamilyProtectionDashboard();

    expect(requestedPath).toBe("https://api.example.test/api/v1/family/protection");
    expect(dashboard.family.protectionOn).toBe(true);
  });
});

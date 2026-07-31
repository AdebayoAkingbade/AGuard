import type { DecisionRecord } from "@aguard/domain";
import { describe, expect, it } from "vitest";
import { createAguardApiClient, toDecisionReceiptRequest } from "../src/index.js";

const decisionRecord: DecisionRecord = {
  id: "content-1:hash",
  contentHash: "05f0f52e8f7dbf04",
  platform: "GENERIC_WEB",
  decision: {
    action: "BLOCK",
    confidence: 1,
    matchedRuleIds: ["rule-1"],
    matchedTopics: [],
    matchedEntities: [],
    matchedCategories: [],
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
      contentHash: "05f0f52e8f7dbf04",
      platform: "GENERIC_WEB",
      action: "BLOCK",
      matchedRuleIds: ["rule-1"],
      explanationCode: "MATCHED_KEYWORD_RULE",
      source: "LOCAL_RULE",
      latencyMs: 4,
      decidedAt: "2026-07-30T12:00:00.000Z",
    });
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
});

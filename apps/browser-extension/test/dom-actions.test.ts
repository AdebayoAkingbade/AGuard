import { describe, expect, it } from "vitest";
import { applyDomDecision, restoreDomNode } from "../src/content/dom-actions";
import type { FilterDecision } from "@aguard/domain";

const decision: FilterDecision = {
  action: "BLUR",
  confidence: 1,
  matchedRuleIds: ["rule-1"],
  matchedTopics: [],
  matchedEntities: [],
  matchedCategories: [],
  explanationCode: "MATCHED_KEYWORD_RULE",
  policyVersion: "filter-policy-2026-07-30",
  source: "LOCAL_RULE",
};

describe("dom actions", () => {
  it("applies and restores blur decisions", async () => {
    document.body.innerHTML = "<article>Andrew Tate discussion</article>";
    const article = document.querySelector("article");
    expect(article).not.toBeNull();

    await applyDomDecision(article as Element, decision);

    expect((article as HTMLElement).dataset.aguardDecision).toBe("BLUR");
    expect((article as HTMLElement).style.filter).toBe("blur(8px)");

    await restoreDomNode(article as Element);

    expect((article as HTMLElement).dataset.aguardDecision).toBeUndefined();
    expect((article as HTMLElement).style.filter).toBe("");
  });
});

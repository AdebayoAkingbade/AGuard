import { afterEach, describe, expect, it } from "vitest";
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

const blockDecision: FilterDecision = {
  ...decision,
  action: "BLOCK",
  explanationText: 'Matched keyword rule "Carter Efe".',
};

describe("dom actions", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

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

  it("shows a filtered-post console with restore controls", async () => {
    document.body.innerHTML = "<main><article>Carter Efe concert clip</article></main>";
    const article = document.querySelector("article") as HTMLElement;

    await applyDomDecision(article, blockDecision);

    const placeholder = document.querySelector("main")?.firstElementChild as HTMLElement;
    expect(article.style.display).toBe("none");
    expect(placeholder.dataset.aguardRoot).toBe("true");
    expect(placeholder.shadowRoot?.textContent).toContain("AGuard Blocked post");
    expect(placeholder.shadowRoot?.textContent).toContain("Matched keyword rule");

    const consoleHost = document.querySelector("[data-aguard-console]") as HTMLElement;
    expect(consoleHost.hidden).toBe(false);
    expect(consoleHost.shadowRoot?.textContent).toContain("1 post filtered locally");

    clickShadowButton(consoleHost, "View");

    expect(consoleHost.shadowRoot?.textContent).toContain("Filtered posts");
    expect(consoleHost.shadowRoot?.textContent).toContain("Carter Efe concert clip");

    clickShadowButton(consoleHost, "Restore");

    expect(article.style.display).toBe("");
    expect(document.querySelector("main")?.firstElementChild).toBe(article);
    expect(consoleHost.hidden).toBe(true);
  });
});

function clickShadowButton(host: HTMLElement, label: string): void {
  const button = Array.from(host.shadowRoot?.querySelectorAll("button") ?? []).find(
    (candidate) => candidate.textContent === label,
  );
  expect(button).toBeDefined();
  button?.click();
}

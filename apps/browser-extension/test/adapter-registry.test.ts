import { describe, expect, it } from "vitest";
import { selectPlatformAdapter } from "../src/content/adapter-registry";
import type { FilterDecision } from "@aguard/domain";

const blockDecision: FilterDecision = {
  action: "BLOCK",
  confidence: 1,
  matchedRuleIds: ["rule-1"],
  matchedTopics: [],
  matchedEntities: [],
  matchedCategories: [],
  explanationCode: "MATCHED_KEYWORD_RULE",
  explanationText: 'Matched keyword rule "Andrew Tate".',
  policyVersion: "filter-policy-2026-07-30",
  source: "LOCAL_RULE",
};

describe("platform adapter registry", () => {
  it("selects the YouTube adapter and extracts scoped content", () => {
    document.body.innerHTML = `
      <ytd-rich-item-renderer data-aguard-content-id="yt-1">
        <a id="video-title">Andrew Tate interview clip</a>
        <ytd-channel-name><a>Trusted Creator</a></ytd-channel-name>
      </ytd-rich-item-renderer>
    `;

    const adapter = selectPlatformAdapter(new URL("https://www.youtube.com/"));
    const node = document.querySelector("ytd-rich-item-renderer");

    expect(node).not.toBeNull();
    expect(adapter.platform).toBe("YOUTUBE");
    const content = adapter.extractContent(node as Element);

    expect(content).toMatchObject({
      id: "yt-1",
      platform: "YOUTUBE",
      author: "Trusted Creator",
    });
    expect(content?.text).toContain("Andrew Tate interview clip");
    expect(content?.text).toContain("Trusted Creator");
  });

  it("selects the X adapter for x.com and extracts tweet text", () => {
    document.body.innerHTML = `
      <article data-testid="tweet" data-aguard-content-id="x-1">
        <div data-testid="User-Name"><a href="/example">@example</a></div>
        <div data-testid="tweetText">Politics rage bait thread</div>
      </article>
    `;

    const adapter = selectPlatformAdapter(new URL("https://x.com/example/status/1"));
    const node = document.querySelector("article");

    expect(node).not.toBeNull();
    expect(adapter.platform).toBe("X");
    const content = adapter.extractContent(node as Element);

    expect(content).toMatchObject({
      id: "x-1",
      platform: "X",
      author: "@example",
      accountHandle: "@example",
    });
    expect(content?.text).toContain("Politics rage bait thread");
    expect(content?.text).toContain("@example");
  });

  it("applies X decisions to the article when the matched tweet node is nested", async () => {
    document.body.innerHTML = `
      <main>
        <article data-aguard-content-id="x-2">
          <div data-testid="tweet">
            <div data-testid="User-Name"><a href="/cobratate">Andrew Tate</a></div>
            <div data-testid="tweetText">Andrew Tate video post</div>
          </div>
        </article>
      </main>
    `;

    const adapter = selectPlatformAdapter(new URL("https://x.com/search?q=andrew%20tate"));
    const article = document.querySelector("article");
    const nestedTweet = document.querySelector("[data-testid='tweet']");

    expect(article).not.toBeNull();
    expect(nestedTweet).not.toBeNull();

    const content = adapter.extractContent(nestedTweet as Element);

    expect(content).toMatchObject({
      id: "x-2",
      platform: "X",
    });
    expect(content?.text).toContain("Andrew Tate video post");
    expect(content?.text).toContain("Andrew Tate");

    await adapter.applyDecision(nestedTweet as Element, blockDecision);

    expect((article as HTMLElement).style.display).toBe("none");
    expect(document.querySelector("[data-aguard-root]")).not.toBeNull();
  });
});

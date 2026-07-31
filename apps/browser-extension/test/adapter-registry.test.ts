import { describe, expect, it } from "vitest";
import { selectPlatformAdapter } from "../src/content/adapter-registry";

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
    expect(adapter.extractContent(node as Element)).toMatchObject({
      id: "yt-1",
      platform: "YOUTUBE",
      text: "Andrew Tate interview clip",
      author: "Trusted Creator",
    });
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
    expect(adapter.extractContent(node as Element)).toMatchObject({
      id: "x-1",
      platform: "X",
      text: "Politics rage bait thread",
      author: "@example",
      accountHandle: "@example",
    });
  });
});

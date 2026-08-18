import type { SupportedPlatform } from "@aguard/domain";

export interface PlatformSelectorConfig {
  version: string;
  feedItemSelectors: readonly string[];
  contentRootSelectors: readonly string[];
  textSelectors: readonly string[];
  authorSelectors: readonly string[];
  handleSelectors: readonly string[];
}

export type SelectorSupportedPlatform = Exclude<SupportedPlatform, "WHATSAPP_MOBILE">;

export const PLATFORM_SELECTOR_CONFIGS = {
  YOUTUBE: {
    version: "youtube-web-v1",
    feedItemSelectors: [
      "ytd-rich-item-renderer",
      "ytd-video-renderer",
      "ytd-grid-video-renderer",
      "ytd-compact-video-renderer",
    ],
    contentRootSelectors: [
      "ytd-rich-item-renderer",
      "ytd-video-renderer",
      "ytd-grid-video-renderer",
      "ytd-compact-video-renderer",
    ],
    textSelectors: [
      "#video-title",
      "a#video-title-link",
      "yt-formatted-string#video-title",
      "#description-text",
    ],
    authorSelectors: [
      "ytd-channel-name a",
      "#channel-name a",
      "a.yt-simple-endpoint.yt-formatted-string",
    ],
    handleSelectors: ["ytd-channel-name a", "#channel-name a"],
  },
  X: {
    version: "x-web-v1",
    feedItemSelectors: ["article[data-testid='tweet']", "[data-testid='tweet']"],
    contentRootSelectors: ["article", "[role='article']"],
    textSelectors: ["[data-testid='tweetText']", "[lang]"],
    authorSelectors: ["[data-testid='User-Name']"],
    handleSelectors: ["[data-testid='User-Name'] a[href^='/']"],
  },
  INSTAGRAM_WEB: {
    version: "instagram-web-v1",
    feedItemSelectors: ["article", "div[role='presentation'] article"],
    contentRootSelectors: ["article"],
    textSelectors: ["h1", "span", "div[role='button']"],
    authorSelectors: ["header a", "article a[href^='/']"],
    handleSelectors: ["header a[href^='/']", "article a[href^='/']"],
  },
  TIKTOK_WEB: {
    version: "tiktok-web-v1",
    feedItemSelectors: [
      "article",
      "[data-e2e='recommend-list-item-container']",
      "[data-e2e='feed-video']",
    ],
    contentRootSelectors: [
      "article",
      "[data-e2e='recommend-list-item-container']",
      "[data-e2e='feed-video']",
    ],
    textSelectors: ["[data-e2e='browse-video-desc']", "[data-e2e='video-desc']", "strong", "span"],
    authorSelectors: ["[data-e2e='video-author-uniqueid']", "a[href^='/@']"],
    handleSelectors: ["[data-e2e='video-author-uniqueid']", "a[href^='/@']"],
  },
  FACEBOOK_WEB: {
    version: "facebook-web-v1",
    feedItemSelectors: ["[role='article']", "div[data-pagelet^='FeedUnit']"],
    contentRootSelectors: ["[role='article']", "div[data-pagelet^='FeedUnit']"],
    textSelectors: ["[data-ad-preview='message']", "div[dir='auto']", "span[dir='auto']"],
    authorSelectors: ["h2 a", "h3 a", "strong a"],
    handleSelectors: ["h2 a[href]", "h3 a[href]", "strong a[href]"],
  },
  WHATSAPP_WEB: {
    version: "whatsapp-web-v1",
    feedItemSelectors: [
      "div[role='row'] div[data-id]",
      "div[data-testid='msg-container']",
      "div.message-in",
      "div.message-out",
    ],
    contentRootSelectors: [
      "div[data-id]",
      "div[data-testid='msg-container']",
      "div.message-in",
      "div.message-out",
      "div[role='row']",
    ],
    textSelectors: [
      "span.selectable-text",
      ".selectable-text",
      "[data-pre-plain-text]",
      "span[dir='ltr']",
      "span[dir='auto']",
    ],
    authorSelectors: ["[data-pre-plain-text]", "span[title]"],
    handleSelectors: ["[data-pre-plain-text]"],
  },
  REDDIT: {
    version: "reddit-web-v1",
    feedItemSelectors: ["article", "shreddit-post", "[data-testid='post-container']"],
    contentRootSelectors: ["article", "shreddit-post", "[data-testid='post-container']"],
    textSelectors: ["h3", "[slot='title']", "[data-testid='post-title']", "p"],
    authorSelectors: ["[slot='authorName']", "a[href^='/user/']", "a[href^='/u/']"],
    handleSelectors: ["[slot='authorName']", "a[href^='/user/']", "a[href^='/u/']"],
  },
  LINKEDIN: {
    version: "linkedin-web-v1",
    feedItemSelectors: [".feed-shared-update-v2", "article", "[data-urn^='urn:li:activity']"],
    contentRootSelectors: [".feed-shared-update-v2", "article", "[data-urn^='urn:li:activity']"],
    textSelectors: [
      ".feed-shared-update-v2__description",
      ".update-components-text",
      "span[dir='ltr']",
    ],
    authorSelectors: [".update-components-actor__name", ".feed-shared-actor__name"],
    handleSelectors: [".update-components-actor__meta", ".feed-shared-actor__sub-description"],
  },
  GENERIC_WEB: {
    version: "generic-web-v1",
    feedItemSelectors: [
      "article",
      "[role='article']",
      "[data-testid='tweet']",
      "ytd-rich-item-renderer",
      "ytd-video-renderer",
      "[data-aguard-fixture='feed-item']",
    ],
    contentRootSelectors: [
      "article",
      "[role='article']",
      "[data-testid='tweet']",
      "ytd-rich-item-renderer",
      "ytd-video-renderer",
      "[data-aguard-fixture='feed-item']",
    ],
    textSelectors: [],
    authorSelectors: ["[data-author]"],
    handleSelectors: ["[data-account-handle]"],
  },
} satisfies Record<SelectorSupportedPlatform, PlatformSelectorConfig>;

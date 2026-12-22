import { stableContentFingerprint } from "@aguard/domain";
import type { ExtractedContent, FilterDecision, SupportedPlatform } from "@aguard/domain";
import { applyDomDecision, restoreDomNode } from "./dom-actions";
import type { AdapterContext, CleanupFunction, PlatformAdapter } from "./platform-adapter";
import type { PlatformSelectorConfig } from "./platform-selectors";

const OBSERVER_DEBOUNCE_MS = 80;
const MAX_PENDING_NODES = 100;
const MAX_BATCH_SIZE = 25;

export class SelectorPlatformAdapter implements PlatformAdapter {
  readonly platform: SupportedPlatform;

  private readonly selectors: PlatformSelectorConfig;
  private readonly canHandleUrl: (url: URL) => boolean;

  constructor(
    platform: SupportedPlatform,
    selectors: PlatformSelectorConfig,
    canHandleUrl: (url: URL) => boolean,
  ) {
    this.platform = platform;
    this.selectors = selectors;
    this.canHandleUrl = canHandleUrl;
  }

  canHandle(url: URL): boolean {
    return this.canHandleUrl(url);
  }

  observeFeed(context: AdapterContext): CleanupFunction {
    const discovered = new WeakSet<Element>();
    const pending = new Set<Element>();
    let cancelled = false;
    let timer: number | undefined;

    function flush() {
      if (cancelled) {
        return;
      }

      const nodes = [...pending].slice(0, MAX_BATCH_SIZE);
      for (const node of nodes) {
        pending.delete(node);
        if (document.contains(node)) {
          context.onContentDiscovered(node);
        }
      }

      if (pending.size > 0) {
        timer = window.setTimeout(flush, 0);
      }
    }

    const queue = (node: Element) => {
      if (cancelled || pending.size >= MAX_PENDING_NODES) {
        return;
      }

      pending.add(node);
      window.clearTimeout(timer);
      timer = window.setTimeout(flush, OBSERVER_DEBOUNCE_MS);
    };

    let visibilityObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      visibilityObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              visibilityObserver?.unobserve(entry.target);
              queue(entry.target);
            }
          }
        },
        { rootMargin: "900px" },
      );
    }

    const discover = (node: Element) => {
      const root = this.contentRootFor(node);
      if (discovered.has(root)) {
        return;
      }

      discovered.add(root);
      if (visibilityObserver) {
        visibilityObserver.observe(root);
        return;
      }

      queue(root);
    };

    const scan = (root: ParentNode) => {
      for (const selector of this.selectors.feedItemSelectors) {
        querySelectorAllSafely(root, selector).forEach(discover);
      }
    };

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) {
            return;
          }

          if (matchesAnySelector(node, this.selectors.feedItemSelectors)) {
            discover(node);
          }
          scan(node);
        });
      }
    });

    if (!document.body) {
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
        visibilityObserver?.disconnect();
        pending.clear();
      };
    }

    scan(document);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      observer.disconnect();
      visibilityObserver?.disconnect();
      pending.clear();
    };
  }

  extractContent(node: Element): ExtractedContent | null {
    const root = this.contentRootFor(node);
    const bodyText = normalizeWhitespace(
      textFromSelectors(root, this.selectors.textSelectors) ?? root.textContent ?? "",
    );
    const author = firstTextFromSelectors(root, this.selectors.authorSelectors);
    const accountHandle = firstTextFromSelectors(root, this.selectors.handleSelectors);
    const text = joinUniqueText([bodyText, author, accountHandle]);
    if (text.length < 3) {
      return null;
    }

    const id =
      root.getAttribute("data-aguard-content-id") ??
      stableContentFingerprint(
        `${this.platform}:${text}:${author ?? ""}:${accountHandle ?? ""}:${location.href}`,
      );

    return {
      id,
      platform: this.platform,
      text,
      url: location.href,
      ...(author ? { author } : {}),
      ...(accountHandle ? { accountHandle } : {}),
    };
  }

  applyDecision(node: Element, decision: FilterDecision): Promise<void> {
    return applyDomDecision(this.contentRootFor(node), decision);
  }

  restoreContent(node: Element): Promise<void> {
    return restoreDomNode(this.contentRootFor(node));
  }

  private contentRootFor(node: Element): Element {
    return closestMatchingSelector(node, this.selectors.contentRootSelectors) ?? node;
  }
}

function textFromSelectors(root: Element, selectors: readonly string[]): string | null {
  if (selectors.length === 0) {
    return null;
  }

  const parts = selectors.flatMap((selector) =>
    querySelectorAllSafely(root, selector)
      .map((node) => normalizeWhitespace(node.textContent ?? ""))
      .filter((text) => text.length > 0),
  );

  return parts.length === 0 ? null : Array.from(new Set(parts)).join(" ");
}

function firstTextFromSelectors(root: Element, selectors: readonly string[]): string | undefined {
  for (const selector of selectors) {
    for (const node of querySelectorAllSafely(root, selector)) {
      const text = normalizeWhitespace(
        node.getAttribute(attributeNameForSelector(selector)) ?? node.textContent ?? "",
      );
      if (text.length > 0) {
        return text;
      }
    }
  }

  return undefined;
}

function attributeNameForSelector(selector: string): string {
  if (selector.includes("data-pre-plain-text")) {
    return "data-pre-plain-text";
  }
  if (selector.includes("data-author")) {
    return "data-author";
  }
  if (selector.includes("data-account-handle")) {
    return "data-account-handle";
  }

  return "";
}

function querySelectorAllSafely(root: ParentNode, selector: string): Element[] {
  try {
    return [...root.querySelectorAll(selector)];
  } catch {
    return [];
  }
}

function matchesAnySelector(node: Element, selectors: readonly string[]): boolean {
  return selectors.some((selector) => {
    try {
      return node.matches(selector);
    } catch {
      return false;
    }
  });
}

function closestMatchingSelector(node: Element, selectors: readonly string[]): Element | null {
  for (const selector of selectors) {
    try {
      const closest = node.closest(selector);
      if (closest) {
        return closest;
      }
    } catch {
      continue;
    }
  }

  return null;
}

function normalizeWhitespace(input: string): string {
  return input.replace(/\s+/g, " ").trim();
}

function joinUniqueText(parts: readonly (string | undefined)[]): string {
  return Array.from(
    new Set(parts.map((part) => normalizeWhitespace(part ?? "")).filter(Boolean)),
  ).join(" ");
}

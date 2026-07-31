import type { ExtractedContent, FilterDecision, SupportedPlatform } from "@aguard/domain";

export type CleanupFunction = () => void;

export interface AdapterContext {
  onContentDiscovered(node: Element): void;
}

export interface PlatformAdapter {
  platform: SupportedPlatform;
  canHandle(url: URL): boolean;
  observeFeed(context: AdapterContext): CleanupFunction;
  extractContent(node: Element): ExtractedContent | null;
  applyDecision(node: Element, decision: FilterDecision): Promise<void>;
  restoreContent(node: Element): Promise<void>;
}

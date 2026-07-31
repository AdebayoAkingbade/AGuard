import { evaluateRules } from "@aguard/domain";
import type { FilterRule } from "@aguard/domain";
import browser from "webextension-polyfill";
import { selectPlatformAdapter } from "./adapter-registry";
import type { CleanupFunction } from "./platform-adapter";
import {
  appendDecision,
  getRules,
  isFilteringPaused,
  isRulesStorageKey,
} from "../storage/rule-storage";

const adapter = selectPlatformAdapter(new URL(location.href));
let processedNodes: WeakSet<Element> = new WeakSet();
let activeRules: FilterRule[] = [];
let paused = false;
let cleanupFeedObserver: CleanupFunction | null = null;

void bootstrap();

async function bootstrap(): Promise<void> {
  if (!adapter.canHandle(new URL(location.href))) {
    return;
  }

  activeRules = await getRules();
  paused = await isFilteringPaused();

  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") {
      return;
    }

    if (Object.keys(changes).some(isRulesStorageKey)) {
      void refreshState();
    }
  });

  startFeedObservation();
}

async function refreshState(): Promise<void> {
  activeRules = await getRules();
  paused = await isFilteringPaused();
  document.querySelectorAll("[data-aguard-decision]").forEach((node) => {
    void adapter.restoreContent(node);
  });
  processedNodes = new WeakSet<Element>();
  startFeedObservation();
}

function startFeedObservation(): void {
  cleanupFeedObserver?.();
  cleanupFeedObserver = adapter.observeFeed({
    onContentDiscovered: (node) => {
      void evaluateNode(node);
    },
  });
}

async function evaluateNode(node: Element): Promise<void> {
  if (paused || processedNodes.has(node) || activeRules.length === 0) {
    return;
  }

  const content = adapter.extractContent(node);
  if (!content) {
    return;
  }

  const record = evaluateRules({ content, rules: activeRules });
  processedNodes.add(node);

  if (record.decision.action !== "ALLOW") {
    await adapter.applyDecision(node, record.decision);
  }

  await appendDecision(record);
}

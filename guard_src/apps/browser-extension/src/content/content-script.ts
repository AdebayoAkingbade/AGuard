import { evaluateRules } from "@aguard/domain";
import type { FilterRule } from "@aguard/domain";
import browser from "webextension-polyfill";
import { selectPlatformAdapter } from "./adapter-registry";
import type { CleanupFunction } from "./platform-adapter";
import {
  appendDecision,
  getRules,
  isExtensionContextInvalidated,
  isFilteringPaused,
  isRulesStorageKey,
} from "../storage/rule-storage";
import { isProtectionLocked } from "../storage/commitment-storage";
import { isSensitiveSurface } from "./sensitive-surfaces";

const adapter = selectPlatformAdapter(new URL(location.href));
let processedNodes: WeakSet<Element> = new WeakSet();
let activeRules: FilterRule[] = [];
let paused = false;
let cleanupFeedObserver: CleanupFunction | null = null;

void bootstrap();

async function bootstrap(): Promise<void> {
  if (isSensitiveSurface(new URL(location.href))) {
    return;
  }

  if (!adapter.canHandle(new URL(location.href))) {
    return;
  }

  const initialState = await readExtensionState();
  if (!initialState) {
    return;
  }

  activeRules = initialState.rules;
  paused = initialState.paused;

  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") {
      return;
    }

    if (Object.keys(changes).some(isRulesStorageKey)) {
      void refreshStateSafely();
    }
  });

  startFeedObservation();
}

async function refreshStateSafely(): Promise<void> {
  const state = await readExtensionState();
  if (!state) {
    cleanupFeedObserver?.();
    cleanupFeedObserver = null;
    return;
  }

  activeRules = state.rules;
  paused = state.paused;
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
  // A pause flag (e.g. set by editing storage) is ignored while a commitment lock is active.
  const effectivelyPaused = paused && !(await isProtectionLocked());
  if (effectivelyPaused || processedNodes.has(node) || activeRules.length === 0) {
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

  try {
    await appendDecision(record);
  } catch (caught) {
    if (!isExtensionContextInvalidated(caught)) {
      throw caught;
    }
  }
}

async function readExtensionState(): Promise<{ rules: FilterRule[]; paused: boolean } | null> {
  try {
    const [rules, pauseState] = await Promise.all([getRules(), isFilteringPaused()]);
    return { rules, paused: pauseState };
  } catch (caught) {
    if (isExtensionContextInvalidated(caught)) {
      return null;
    }

    throw caught;
  }
}

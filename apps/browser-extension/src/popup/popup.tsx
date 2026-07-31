import { PauseCircle, PlayCircle, RefreshCcw, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import browser from "webextension-polyfill";
import {
  getRecentDecisions,
  getRules,
  getSyncMetadata,
  isExtensionContextInvalidated,
  isFilteringPaused,
  setFilteringPaused,
  type SyncMetadata,
} from "../storage/rule-storage";
import "./popup.css";

function Popup() {
  const [ruleCount, setRuleCount] = useState(0);
  const [decisionCount, setDecisionCount] = useState(0);
  const [paused, setPaused] = useState(false);
  const [metadata, setMetadata] = useState<SyncMetadata | null>(null);

  async function refresh() {
    await ignoreInvalidatedContext(async () => {
      const [rules, decisions, pauseState, syncMetadata] = await Promise.all([
        getRules(),
        getRecentDecisions(),
        isFilteringPaused(),
        getSyncMetadata(),
      ]);
      setRuleCount(rules.length);
      setDecisionCount(decisions.length);
      setPaused(pauseState);
      setMetadata(syncMetadata);
    });
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function togglePause() {
    await ignoreInvalidatedContext(async () => {
      await setFilteringPaused(!paused);
      await refresh();
    });
  }

  async function syncRules() {
    await ignoreInvalidatedContext(async () => {
      await browser.runtime.sendMessage({ type: "AGUARD_SYNC_RULES" });
      await refresh();
    });
  }

  return (
    <main className="popup">
      <div className="title">
        <ShieldCheck size={18} aria-hidden="true" />
        AGuard AI
      </div>
      <div className="metric">
        <strong>{ruleCount}</strong>
        <span>synced rules</span>
      </div>
      <div className="metric">
        <strong>{decisionCount}</strong>
        <span>local decisions</span>
      </div>
      <div className="metric">
        <strong>{metadata?.policyVersion ?? "rules-only"}</strong>
        <span>policy</span>
      </div>
      <button className="primary" onClick={() => void syncRules()} type="button">
        <RefreshCcw size={16} aria-hidden="true" />
        Sync
      </button>
      <button onClick={() => void togglePause()} type="button">
        {paused ? (
          <PlayCircle size={16} aria-hidden="true" />
        ) : (
          <PauseCircle size={16} aria-hidden="true" />
        )}
        {paused ? "Resume" : "Pause"}
      </button>
    </main>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(<Popup />);
}

async function ignoreInvalidatedContext(action: () => Promise<void>): Promise<void> {
  try {
    await action();
  } catch (caught) {
    if (!isExtensionContextInvalidated(caught)) {
      throw caught;
    }
  }
}

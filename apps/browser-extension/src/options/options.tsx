import { RefreshCcw, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import browser from "webextension-polyfill";
import {
  getRules,
  getSyncMetadata,
  isExtensionContextInvalidated,
  type SyncMetadata,
} from "../storage/rule-storage";
import "../popup/popup.css";

function Options() {
  const [ruleCount, setRuleCount] = useState(0);
  const [metadata, setMetadata] = useState<SyncMetadata | null>(null);

  async function refresh() {
    await ignoreInvalidatedContext(async () => {
      const [rules, syncMetadata] = await Promise.all([getRules(), getSyncMetadata()]);
      setRuleCount(rules.length);
      setMetadata(syncMetadata);
    });
  }

  useEffect(() => {
    void refresh();
  }, []);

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
        AGuard AI Options
      </div>
      <div className="metric">
        <strong>{ruleCount}</strong>
        <span>synced rules</span>
      </div>
      <div className="metric">
        <strong>
          {metadata?.syncedAt ? new Date(metadata.syncedAt).toLocaleString() : "not synced"}
        </strong>
        <span>last sync</span>
      </div>
      <button className="primary" onClick={() => void syncRules()} type="button">
        <RefreshCcw size={16} aria-hidden="true" />
        Sync
      </button>
    </main>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(<Options />);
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

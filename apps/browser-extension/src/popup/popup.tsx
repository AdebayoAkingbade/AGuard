import { LogIn, LogOut, PauseCircle, PlayCircle, RefreshCcw, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import browser from "webextension-polyfill";
import type { ExtensionAuthSnapshot } from "../auth/extension-auth";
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
  const [auth, setAuth] = useState<ExtensionAuthSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    await ignoreInvalidatedContext(async () => {
      const [rules, decisions, pauseState, syncMetadata, authState] = await Promise.all([
        getRules(),
        getRecentDecisions(),
        isFilteringPaused(),
        getSyncMetadata(),
        sendMessage<ExtensionAuthSnapshot>({ type: "AGUARD_AUTH_STATE" }),
      ]);
      setRuleCount(rules.length);
      setDecisionCount(decisions.length);
      setPaused(pauseState);
      setMetadata(syncMetadata);
      setAuth(authState);
    });
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function togglePause() {
    await ignoreInvalidatedContext(async () => {
      setError(null);
      await setFilteringPaused(!paused);
      await refresh();
    });
  }

  async function syncRules() {
    await ignoreInvalidatedContext(async () => {
      setError(null);
      const result = await sendMessage<{ ok: boolean; error?: string }>({
        type: "AGUARD_SYNC_RULES",
      });
      if (!result.ok) {
        setError(result.error ?? "Rule sync failed.");
      }
      await refresh();
    });
  }

  async function login() {
    await ignoreInvalidatedContext(async () => {
      setError(null);
      setAuth(await sendMessage<ExtensionAuthSnapshot>({ type: "AGUARD_LOGIN" }));
      await syncRules();
    });
  }

  async function logout() {
    await ignoreInvalidatedContext(async () => {
      setError(null);
      setAuth(await sendMessage<ExtensionAuthSnapshot>({ type: "AGUARD_LOGOUT" }));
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
      {auth?.enabled ? (
        <div className="auth-status">
          <strong>{auth.authenticated ? "Signed in" : "Sign in required"}</strong>
          <span>{auth.profile.email ?? auth.profile.name ?? "Hosted sync"}</span>
        </div>
      ) : null}
      {error ? (
        <div className="error" role="alert">
          {error}
        </div>
      ) : null}
      {auth?.enabled ? (
        auth.authenticated ? (
          <button onClick={() => void logout()} type="button">
            <LogOut size={16} aria-hidden="true" />
            Sign out
          </button>
        ) : (
          <button className="primary" onClick={() => void login()} type="button">
            <LogIn size={16} aria-hidden="true" />
            Sign in
          </button>
        )
      ) : null}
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

async function sendMessage<T>(message: { type: string }): Promise<T> {
  return await browser.runtime.sendMessage(message);
}

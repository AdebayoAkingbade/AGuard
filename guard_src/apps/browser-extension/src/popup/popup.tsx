import {
  BLOCK_PRESETS,
  computeReleaseFeeKobo,
  createCommitmentLock,
  type BlockPresetId,
} from "@aguard/domain";
import {
  CheckCircle2,
  Clock3,
  Lock,
  LogIn,
  LogOut,
  PauseCircle,
  PlayCircle,
  RefreshCcw,
  ShieldCheck,
} from "lucide-react";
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
import { createServerLock, isBillingConfigured, startReleaseCheckout } from "../storage/billing-client";
import { getBlockSelection, setBlockSelection } from "../storage/blocking-storage";
import { describeLock, getCommitmentLock, saveCommitmentLock } from "../storage/commitment-storage";
import { isChatGuardEnabled, setChatGuardEnabled } from "../storage/chat-suspension-storage";
import "./popup.css";

const LOCK_CHOICES_DAYS = [1, 7, 30, 90] as const;
const DAY_MS = 24 * 60 * 60 * 1000;

function formatFee(minor: number, currency: string): string {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(minor / 100);
}

function Popup() {
  const [ruleCount, setRuleCount] = useState(0);
  const [decisionCount, setDecisionCount] = useState(0);
  const [paused, setPaused] = useState(false);
  const [metadata, setMetadata] = useState<SyncMetadata | null>(null);
  const [auth, setAuth] = useState<ExtensionAuthSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lock, setLock] = useState<Awaited<ReturnType<typeof describeLock>>>(null);
  const [chatGuard, setChatGuard] = useState(false);
  const [lockDays, setLockDays] = useState<number>(30);
  const [selectedPresets, setSelectedPresets] = useState<BlockPresetId[]>(["SOCIAL"]);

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
      setLock(await describeLock());
      setChatGuard(await isChatGuardEnabled());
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
      try {
        await setFilteringPaused(!paused);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Could not change pause state.");
      }
      await refresh();
    });
  }

  async function startLock() {
    const now = new Date();
    const endsAt = new Date(now.getTime() + lockDays * DAY_MS);
    const fee = formatFee(computeReleaseFeeKobo(now, endsAt), "NGN");
    const chosen = selectedPresets.length > 0 ? selectedPresets : (["SOCIAL"] as BlockPresetId[]);
    const names = BLOCK_PRESETS.filter((p) => chosen.includes(p.id))
      .map((p) => p.label)
      .join(", ");
    const ok = window.confirm(
      `Block ${names} for ${lockDays} days (until ${endsAt.toLocaleDateString()})?\n\n` +
        `You will not be able to pause, unblock or weaken this before then unless you pay ${fee} to release it.`,
    );
    if (!ok) return;
    await ignoreInvalidatedContext(async () => {
      setError(null);
      try {
        const current = await getBlockSelection();
        const merged = Array.from(new Set([...current.presets, ...chosen]));
        if (isBillingConfigured()) {
          const { lock } = await createServerLock(endsAt);
          await saveCommitmentLock(lock);
        } else {
          await saveCommitmentLock(
            createCommitmentLock(
              {
                id: crypto.randomUUID(),
                ownerId: (await getSyncMetadata())?.profileId ?? "local",
                kind: "SELF",
                startsAt: now,
                endsAt,
                earlyReleaseFeeMinor: computeReleaseFeeKobo(now, endsAt),
                currency: "NGN",
              },
              now,
            ),
          );
        }
        await setBlockSelection({ presets: merged, custom: current.custom });
        await browser.runtime.sendMessage({ type: "AGUARD_ENFORCE" });
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Could not start the lock.");
      }
      await refresh();
    });
  }

  async function releaseEarly() {
    const email = window.prompt("Enter your email for the payment receipt:");
    if (!email) return;
    await ignoreInvalidatedContext(async () => {
      setError(null);
      try {
        const current = await getCommitmentLock();
        if (!current) return;
        const url = await startReleaseCheckout(current, email.trim());
        await browser.tabs.create({ url });
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Could not start the payment.");
      }
    });
  }

  async function toggleChatGuard() {
    await ignoreInvalidatedContext(async () => {
      setError(null);
      try {
        await setChatGuardEnabled(!chatGuard);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Could not change chat guard.");
      }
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

  const syncLabel = metadata?.syncedAt
    ? new Date(metadata.syncedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Not synced";

  return (
    <main className={`popup ${paused ? "is-paused" : "is-active"}`}>
      <header className="popup-hero">
        <div className="brand-lockup">
          <span className="brand-icon">
            <ShieldCheck size={18} aria-hidden="true" />
          </span>
          <div>
            <span className="kicker">AGuard AI</span>
            <strong>{paused ? "Filtering paused" : "Shield active"}</strong>
          </div>
        </div>
        <span className="status-dot" aria-label={paused ? "Paused" : "Active"} />
      </header>

      <section className="metric-grid" aria-label="Filtering summary">
        <div className="metric primary-metric">
          <strong>{ruleCount}</strong>
          <span>rules</span>
        </div>
        <div className="metric">
          <strong>{decisionCount}</strong>
          <span>local hits</span>
        </div>
        <div className="metric">
          <strong>{syncLabel}</strong>
          <span>last sync</span>
        </div>
      </section>

      <div className="sync-card">
        <CheckCircle2 size={16} aria-hidden="true" />
        <div>
          <strong>{metadata?.policyVersion ?? "Local protection active"}</strong>
          <span>Protection version</span>
        </div>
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
      <div className="button-grid">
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
      </div>

      <section className="sync-card" aria-label="Commitment lock">
        <Lock size={16} aria-hidden="true" />
        {lock?.state === "ACTIVE" ? (
          <div>
            <strong>Locked until {new Date(lock.endsAt).toLocaleDateString()}</strong>
            <span>
              Early release costs {formatFee(lock.feeMinor, lock.currency)}
              {" · "}
              <button onClick={() => void releaseEarly()} type="button">
                Release
              </button>
            </span>
          </div>
        ) : (
          <div>
            <strong>Block &amp; lock</strong>
            <span className="preset-list">
              {BLOCK_PRESETS.map((preset) => (
                <label key={preset.id}>
                  <input
                    checked={selectedPresets.includes(preset.id)}
                    onChange={(event) =>
                      setSelectedPresets((current) =>
                        event.target.checked ? [...current, preset.id] : current.filter((id) => id !== preset.id),
                      )
                    }
                    type="checkbox"
                  />{" "}
                  {preset.label}
                </label>
              ))}
            </span>
            <span>
              <select
                aria-label="Lock length"
                onChange={(event) => setLockDays(Number(event.target.value))}
                value={lockDays}
              >
                {LOCK_CHOICES_DAYS.map((days) => (
                  <option key={days} value={days}>
                    {days} days
                  </option>
                ))}
              </select>{" "}
              <button onClick={() => void startLock()} type="button">
                Lock
              </button>
            </span>
          </div>
        )}
      </section>

      <div className="button-grid">
        <button onClick={() => void toggleChatGuard()} type="button">
          <ShieldCheck size={16} aria-hidden="true" />
          {chatGuard ? "Chat guard: on" : "Chat guard: off"}
        </button>
      </div>

      <div className="mini-note">
        <Clock3 size={14} aria-hidden="true" />
        <span>{paused ? "Rules stay saved while paused" : "Filtering runs locally"}</span>
      </div>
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

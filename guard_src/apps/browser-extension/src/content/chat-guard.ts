import {
  assessSexualChat,
  chatThreadKey,
  DEFAULT_CHAT_GUARD_POLICY,
  decideChatSuspension,
  isSuspended,
  type ChatSuspension,
} from "@aguard/domain";
import { getCommitmentLock } from "../storage/commitment-storage";
import { getSuspension, isChatGuardEnabled, saveSuspension } from "../storage/chat-suspension-storage";
import { extractWhatsAppChat } from "./whatsapp-chat";

const OVERLAY_ID = "aguard-chat-suspension";
const DEBOUNCE_MS = 400;
const PLATFORM = "WHATSAPP_WEB" as const;

let timer: number | undefined;

if (location.hostname === "web.whatsapp.com") {
  new MutationObserver(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void check(), DEBOUNCE_MS);
  }).observe(document.body, { childList: true, subtree: true });
  void check();
}

async function check(): Promise<void> {
  try {
    if (!(await isChatGuardEnabled())) {
      removeOverlay();
      return;
    }
    const snapshot = extractWhatsAppChat();
    if (!snapshot) {
      removeOverlay();
      return;
    }

    const now = new Date();
    const threadKey = chatThreadKey(PLATFORM, snapshot.peerLabel);
    let suspension: ChatSuspension | null = await getSuspension(threadKey);

    // Messages are assessed in memory only; text is never stored or sent anywhere.
    const assessment = assessSexualChat(snapshot.messages);
    if (assessment.flagged && !isSuspended(suspension, now)) {
      suspension = decideChatSuspension({
        assessment,
        threadKey,
        platform: PLATFORM,
        policy: DEFAULT_CHAT_GUARD_POLICY,
        lock: await getCommitmentLock(now),
        existing: suspension,
        now,
      });
      if (suspension) await saveSuspension(suspension, now);
    }

    if (isSuspended(suspension, now) && suspension) {
      showOverlay(suspension);
    } else {
      removeOverlay();
    }
  } catch {
    // Never break the host page. Extension reloads invalidate context; the next load recovers.
  }
}

function showOverlay(suspension: ChatSuspension): void {
  const main = document.querySelector("#main");
  if (!main) return;
  let overlay = document.getElementById(OVERLAY_ID);
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    overlay.setAttribute("role", "alert");
    overlay.style.cssText =
      "position:absolute;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:rgba(15,23,42,.97);color:#fff;font:16px system-ui,sans-serif;text-align:center;padding:24px";
    const title = document.createElement("strong");
    title.textContent = "This chat is suspended";
    const detail = document.createElement("span");
    overlay.append(title, detail);
    (main as HTMLElement).style.position = "relative";
    main.appendChild(overlay);
  }
  const detail = overlay.querySelector("span");
  if (detail) {
    detail.textContent = `AGuard paused this conversation until ${new Date(suspension.suspendedUntil).toLocaleString()}.`;
  }
}

function removeOverlay(): void {
  document.getElementById(OVERLAY_ID)?.remove();
}

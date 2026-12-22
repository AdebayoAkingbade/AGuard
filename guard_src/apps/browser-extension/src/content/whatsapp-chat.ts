import type { ChatMessage } from "@aguard/domain";

export interface WhatsAppChatSnapshot {
  peerLabel: string;
  messages: ChatMessage[];
}

/**
 * Best-effort extraction of the open WhatsApp Web conversation. WhatsApp changes its DOM
 * often: these selectors need smoke-testing against the live site before every release.
 */
export function extractWhatsAppChat(root: ParentNode = document): WhatsAppChatSnapshot | null {
  const main = root.querySelector("#main");
  if (!main) return null;

  const header = main.querySelector("header span[title]");
  const peerLabel = (header?.getAttribute("title") ?? header?.textContent ?? "").trim();
  if (peerLabel.length === 0) return null;

  const messages: ChatMessage[] = [];
  for (const row of main.querySelectorAll("div[data-id]")) {
    const id = row.getAttribute("data-id") ?? "";
    const text = [...row.querySelectorAll("span.selectable-text")]
      .map((node) => node.textContent ?? "")
      .join(" ")
      .trim();
    if (text.length === 0) continue;
    const outgoing = id.startsWith("true_") || row.closest(".message-out") !== null;
    messages.push({ direction: outgoing ? "OUT" : "IN", text });
  }
  return { peerLabel, messages };
}

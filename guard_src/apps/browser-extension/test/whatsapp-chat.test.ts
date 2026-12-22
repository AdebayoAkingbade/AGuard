import { describe, expect, it } from "vitest";
import { assessSexualChat } from "@aguard/domain";
import { extractWhatsAppChat } from "../src/content/whatsapp-chat";

function page(): Document {
  document.body.innerHTML = `
    <div id="main">
      <header><span title="Sam">Sam</span></header>
      <div data-id="false_1"><span class="selectable-text">hey you up?</span></div>
      <div data-id="true_2"><span class="selectable-text">yes</span></div>
      <div data-id="false_3"><span class="selectable-text">send nudes</span></div>
    </div>`;
  return document;
}

describe("extractWhatsAppChat", () => {
  it("extracts peer and message directions, and the result feeds the detector", () => {
    const snapshot = extractWhatsAppChat(page());
    expect(snapshot?.peerLabel).toBe("Sam");
    expect(snapshot?.messages.map((m) => m.direction)).toEqual(["IN", "OUT", "IN"]);
    expect(assessSexualChat(snapshot?.messages ?? []).flagged).toBe(true);
  });

  it("returns null when no conversation is open", () => {
    document.body.innerHTML = "<div></div>";
    expect(extractWhatsAppChat(document)).toBeNull();
  });
});

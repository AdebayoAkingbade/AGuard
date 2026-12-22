import { describe, expect, it } from "vitest";
import { createCommitmentLock } from "../src/commitment.js";
import {
  assessSexualChat,
  canLiftSuspension,
  chatThreadKey,
  DEFAULT_CHAT_GUARD_POLICY,
  decideChatSuspension,
  isSuspended,
  normalizeChatText,
} from "../src/chat-guard.js";

const now = new Date("2026-12-20T12:00:00.000Z");
const day = 24 * 60 * 60 * 1000;

describe("assessSexualChat", () => {
  it("flags a direct solicitation from either side", () => {
    expect(assessSexualChat([{ direction: "IN", text: "hey, send nudes?" }]).flagged).toBe(true);
    expect(assessSexualChat([{ direction: "OUT", text: "wanna fuck tonight" }]).flagged).toBe(true);
  });

  it("catches obfuscation", () => {
    expect(normalizeChatText("s3xxxy")).toBe("sexy");
    expect(assessSexualChat([{ direction: "IN", text: "send nud3s pls" }]).flagged).toBe(true);
    expect(assessSexualChat([{ direction: "IN", text: "s e x t me" }]).flagged).toBe(true);
    expect(assessSexualChat([{ direction: "IN", text: "d!ck pic now" }]).flagged).toBe(true);
  });

  it("accumulates mild signals across messages but not a single mild one", () => {
    expect(assessSexualChat([{ direction: "IN", text: "you look sexy" }]).flagged).toBe(false);
    const escalating = assessSexualChat([
      { direction: "IN", text: "you look sexy" },
      { direction: "OUT", text: "thanks, im horny lol" },
      { direction: "IN", text: "come over tonight, bedroom is free" },
    ]);
    expect(escalating.flagged).toBe(true);
  });

  it("does not flag health, education or safety conversations", () => {
    const texts = [
      "The doctor said the breast cancer screening is routine",
      "Our sex education class covers puberty and biology",
      "HR training on sexual harassment, report it if you are a victim",
      "Please kiss you mom for me, dinner at the bedroom-sized kitchen",
    ];
    for (const text of texts) {
      expect(assessSexualChat([{ direction: "IN", text }]).flagged).toBe(false);
    }
  });

  it("still flags solicitation inside a health context", () => {
    expect(assessSexualChat([{ direction: "IN", text: "biology class lol, send nudes" }]).flagged).toBe(true);
  });

  it("honours a strong model signal", () => {
    const a = assessSexualChat([{ direction: "IN", text: "some coded slang" }], { modelConfidence: 0.95 });
    expect(a.flagged).toBe(true);
    expect(a.signals).toContain("model:sexual_content");
  });
});

describe("decideChatSuspension", () => {
  const flagged = assessSexualChat([{ direction: "IN", text: "send nudes" }]);
  const clean = assessSexualChat([{ direction: "IN", text: "lunch?" }]);
  const threadKey = chatThreadKey("WHATSAPP_WEB", "Sam");
  const lock = createCommitmentLock(
    { id: "lock-1", ownerId: "u", kind: "SELF", startsAt: now, endsAt: new Date(now.getTime() + 30 * day), earlyReleaseFeeMinor: 1000, currency: "USD" },
    now,
  );

  it("suspends until the lock end date when a lock is active", () => {
    const s = decideChatSuspension({ assessment: flagged, threadKey, platform: "WHATSAPP_WEB", policy: DEFAULT_CHAT_GUARD_POLICY, lock, now });
    expect(s?.suspendedUntil).toBe(lock.endsAt);
    expect(s?.lockId).toBe("lock-1");
    expect(isSuspended(s, new Date(now.getTime() + 29 * day))).toBe(true);
    expect(isSuspended(s, new Date(now.getTime() + 31 * day))).toBe(false);
  });

  it("falls back to the default duration with no lock", () => {
    const s = decideChatSuspension({ assessment: flagged, threadKey, platform: "WHATSAPP_WEB", policy: DEFAULT_CHAT_GUARD_POLICY, now });
    expect(Date.parse(s!.suspendedUntil) - now.getTime()).toBe(DEFAULT_CHAT_GUARD_POLICY.defaultSuspensionMs);
  });

  it("never shortens an existing suspension and ignores clean chats", () => {
    const long = decideChatSuspension({ assessment: flagged, threadKey, platform: "WHATSAPP_WEB", policy: DEFAULT_CHAT_GUARD_POLICY, lock, now })!;
    const again = decideChatSuspension({ assessment: flagged, threadKey, platform: "WHATSAPP_WEB", policy: DEFAULT_CHAT_GUARD_POLICY, existing: long, now: new Date(now.getTime() + day) })!;
    expect(again.suspendedUntil).toBe(long.suspendedUntil);
    expect(decideChatSuspension({ assessment: clean, threadKey, platform: "WHATSAPP_WEB", policy: DEFAULT_CHAT_GUARD_POLICY, now })).toBeNull();
  });

  it("does not let the owner lift a suspension under an active lock", () => {
    expect(canLiftSuspension(lock, "OWNER", now)).toMatchObject({ allowed: false, requires: "PAYMENT" });
  });

  it("stores only a hashed thread key, never the contact name", () => {
    expect(threadKey).not.toContain("Sam");
    expect(threadKey).toMatch(/^WHATSAPP_WEB:[0-9a-f]{16}$/);
  });
});

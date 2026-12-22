/**
 * Sexual-chat detection and thread suspension.
 *
 * The detector is a local, conservative, rules-based heuristic. It is bypassable (other
 * languages, coded slang, images) and will have false positives. Production quality needs the
 * classifier behind services/ai-inference feeding `modelConfidence`; this module already
 * accepts that signal and combines it with the lexicon.
 */
import { stableContentFingerprint } from "./text-normalization.js";
import { commitmentState, type CommitmentActor, type CommitmentLock, evaluateChange } from "./commitment.js";
import type { ChangeDecision } from "./commitment.js";
import type { SupportedPlatform } from "./types.js";

export interface ChatMessage {
  direction: "IN" | "OUT";
  text: string;
}

export interface SexualChatAssessment {
  flagged: boolean;
  score: number;
  threshold: number;
  signals: string[];
  dampened: boolean;
}

interface LexiconEntry {
  term: string;
  weight: number;
  stem?: boolean;
}

// weight 4 = solicitation (flags on its own); 2 = explicit; 1 = suggestive.
const LEXICON: readonly LexiconEntry[] = [
  { term: "send nudes", weight: 4 },
  { term: "send me nudes", weight: 4 },
  { term: "nudes", weight: 4 },
  { term: "sext", weight: 4, stem: true },
  { term: "dick pic", weight: 4, stem: true },
  { term: "nude pic", weight: 4, stem: true },
  { term: "naked pic", weight: 4, stem: true },
  { term: "wanna fuck", weight: 4 },
  { term: "want to fuck", weight: 4 },
  { term: "lets fuck", weight: 4 },
  { term: "sleep with me", weight: 4 },
  { term: "hook up with me", weight: 4 },
  { term: "have sex with me", weight: 4 },
  { term: "fuck me", weight: 4 },
  { term: "strip for me", weight: 4 },
  { term: "blowjob", weight: 2 },
  { term: "handjob", weight: 2 },
  { term: "masturbat", weight: 2, stem: true },
  { term: "orgasm", weight: 2, stem: true },
  { term: "horny", weight: 2 },
  { term: "cum", weight: 2 },
  { term: "naked", weight: 2 },
  { term: "turn me on", weight: 2 },
  { term: "turned on", weight: 1 },
  { term: "dick", weight: 2 },
  { term: "pussy", weight: 2 },
  { term: "boobs", weight: 2 },
  { term: "nude", weight: 2 },
  { term: "sex", weight: 1 },
  { term: "sexy", weight: 1 },
  { term: "lingerie", weight: 1 },
  { term: "undress", weight: 1, stem: true },
  { term: "bedroom", weight: 1 },
  { term: "kiss you", weight: 1 },
  { term: "touch you", weight: 1 },
  { term: "come over tonight", weight: 1 },
];

const DAMPENERS: readonly string[] = [
  "breast cancer",
  "sex education",
  "sexual harassment",
  "sexual assault",
  "sexual abuse",
  "sexual health",
  "std test",
  "puberty",
  "biology",
  "pregnancy",
  "doctor",
  "victim",
];

export const DEFAULT_SEXUAL_CHAT_THRESHOLD = 4;
export const CHAT_WINDOW_MESSAGES = 12;

const LEET: Readonly<Record<string, string>> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "8": "b",
  "@": "a",
  $: "s",
  "!": "i",
  "|": "i",
};

export function normalizeChatText(input: string): string {
  let text = input.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  // join intra-word separators: f*ck, s.e.x, nu-des
  text = text.replace(/(?<=\p{L})[*._\-'’](?=\p{L})/gu, "");
  // leetspeak only inside words: d!ck, s3x, nud3s
  text = text.replace(/(?<=[a-z])[0134578@$!|](?=[a-z])/g, (c) => LEET[c] ?? c);
  // spaced letters: "s e x" -> "sex"
  text = text.replace(/\b(?:\p{L}\s){2,}\p{L}\b/gu, (run) => run.replace(/\s/g, ""));
  text = text.replace(/[^\p{L}\p{N}\s]+/gu, " ");
  // collapse repeated letters: sexxxy -> sexy
  text = text.replace(/(\p{L})\1+/gu, "$1");
  return text.replace(/\s+/g, " ").trim();
}

const COMPILED = LEXICON.map((entry) => {
  const term = normalizeChatText(entry.term);
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`(?:^| )${escaped}${entry.stem ? "[a-z]*" : ""}(?= |$)`, "u");
  return { entry, term, pattern };
});

const COMPILED_DAMPENERS = DAMPENERS.map((phrase) => normalizeChatText(phrase));

export function assessSexualChat(
  messages: readonly ChatMessage[],
  options: { threshold?: number; modelConfidence?: number } = {},
): SexualChatAssessment {
  const threshold = options.threshold ?? DEFAULT_SEXUAL_CHAT_THRESHOLD;
  const window = messages.slice(-CHAT_WINDOW_MESSAGES);
  const signals = new Set<string>();
  let score = 0;
  let solicitation = false;

  for (const message of window) {
    const text = normalizeChatText(message.text);
    if (text.length === 0) continue;
    for (const { entry, term, pattern } of COMPILED) {
      if (pattern.test(text)) {
        score += entry.weight;
        signals.add(term);
        if (entry.weight >= 4) solicitation = true;
      }
    }
  }

  const combined = normalizeChatText(window.map((m) => m.text).join(" "));
  const hasContext = COMPILED_DAMPENERS.some((phrase) => combined.includes(phrase));
  const dampened = hasContext && !solicitation && score > 0;
  if (dampened) {
    score = Math.floor(score * 0.4);
  }

  const model = options.modelConfidence;
  if (model !== undefined && model >= 0.85) {
    score = Math.max(score, threshold);
    signals.add("model:sexual_content");
  }

  return { flagged: score >= threshold, score, threshold, signals: [...signals].sort(), dampened };
}

export type SuspensionEscalation = "NONE" | "PARENT_ALERT";

export interface ChatSuspension {
  threadKey: string;
  platform: SupportedPlatform;
  suspendedAt: string;
  suspendedUntil: string;
  reasonCode: "SEXUAL_CHAT";
  lockId?: string;
  escalation: SuspensionEscalation;
}

export interface ChatGuardPolicy {
  enabled: boolean;
  /** Used when there is no active commitment lock. */
  defaultSuspensionMs: number;
  /** When a lock is active, suspend until the lock's end date (the "fixed time"). */
  useCommitmentEnd: boolean;
  escalateToParent: boolean;
}

export const DEFAULT_CHAT_GUARD_POLICY: ChatGuardPolicy = {
  enabled: true,
  defaultSuspensionMs: 24 * 60 * 60 * 1000,
  useCommitmentEnd: true,
  escalateToParent: false,
};

/** Hash of platform + peer label, so no contact name or message text is stored. */
export function chatThreadKey(platform: SupportedPlatform, peerLabel: string): string {
  return `${platform}:${stableContentFingerprint(peerLabel.trim().toLowerCase())}`;
}

export function decideChatSuspension(input: {
  assessment: SexualChatAssessment;
  threadKey: string;
  platform: SupportedPlatform;
  policy: ChatGuardPolicy;
  lock?: CommitmentLock | null;
  existing?: ChatSuspension | null;
  now: Date;
}): ChatSuspension | null {
  const { assessment, policy, lock, existing, now } = input;
  if (!policy.enabled || !assessment.flagged) {
    return existing && isSuspended(existing, now) ? existing : null;
  }

  const lockActive = lock != null && commitmentState(lock, now) === "ACTIVE";
  const until =
    lockActive && policy.useCommitmentEnd
      ? Date.parse(lock.endsAt)
      : now.getTime() + policy.defaultSuspensionMs;

  // Never shorten an existing suspension.
  const existingUntil = existing && isSuspended(existing, now) ? Date.parse(existing.suspendedUntil) : 0;
  const finalUntil = Math.max(until, existingUntil);

  return {
    threadKey: input.threadKey,
    platform: input.platform,
    suspendedAt: existing && isSuspended(existing, now) ? existing.suspendedAt : now.toISOString(),
    suspendedUntil: new Date(finalUntil).toISOString(),
    reasonCode: "SEXUAL_CHAT",
    ...(lockActive ? { lockId: lock.id } : {}),
    escalation: policy.escalateToParent ? "PARENT_ALERT" : "NONE",
  };
}

export function isSuspended(suspension: ChatSuspension | null | undefined, now: Date): boolean {
  return suspension != null && now.getTime() < Date.parse(suspension.suspendedUntil);
}

/** Lifting a suspension is a weakening change, so it follows the same lock rules. */
export function canLiftSuspension(
  lock: CommitmentLock | null | undefined,
  actor: CommitmentActor,
  now: Date,
): ChangeDecision {
  return evaluateChange(lock, "LIFT_SUSPENSION", actor, now);
}

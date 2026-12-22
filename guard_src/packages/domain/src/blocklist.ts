/** Site-blocking presets and the pure rule builder used by the extension (declarativeNetRequest). */

export type BlockPresetId = "SOCIAL" | "VIDEO" | "GAMBLING";

export interface BlockPreset {
  id: BlockPresetId;
  label: string;
  domains: readonly string[];
}

export const BLOCK_PRESETS: readonly BlockPreset[] = [
  {
    id: "SOCIAL",
    label: "Social media",
    domains: [
      "facebook.com",
      "instagram.com",
      "tiktok.com",
      "x.com",
      "twitter.com",
      "snapchat.com",
      "threads.net",
      "threads.com",
      "reddit.com",
      "pinterest.com",
      "tumblr.com",
    ],
  },
  { id: "VIDEO", label: "Video & streaming", domains: ["youtube.com", "twitch.tv", "netflix.com"] },
  {
    id: "GAMBLING",
    label: "Betting & gambling",
    domains: [
      "sportybet.com",
      "bet9ja.com",
      "betking.com",
      "nairabet.com",
      "1xbet.com",
      "betway.com",
      "bet365.com",
      "stake.com",
      "draftkings.com",
      "fanduel.com",
    ],
  },
];

export interface BlockSelection {
  presets: BlockPresetId[];
  custom: string[];
}

const DOMAIN_PATTERN = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/** "https://www.Example.com/path?x" -> "example.com"; returns null when it is not a valid domain. */
export function normalizeDomain(input: string): string | null {
  let value = input.trim().toLowerCase();
  value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  value = value.split(/[/?#]/)[0] ?? "";
  value = value.replace(/:\d+$/, "").replace(/^www\./, "").replace(/\.$/, "");
  return DOMAIN_PATTERN.test(value) ? value : null;
}

export function resolveBlockedDomains(selection: BlockSelection): string[] {
  const domains = new Set<string>();
  for (const preset of BLOCK_PRESETS) {
    if (selection.presets.includes(preset.id)) {
      preset.domains.forEach((domain) => domains.add(domain));
    }
  }
  for (const custom of selection.custom) {
    const normalized = normalizeDomain(custom);
    if (normalized) domains.add(normalized);
  }
  return [...domains].sort();
}

export interface BlockRule {
  id: number;
  priority: number;
  action: { type: "redirect"; redirect: { extensionPath: string } };
  condition: { requestDomains: string[]; resourceTypes: Array<"main_frame" | "sub_frame"> };
}

export function buildBlockRules(domains: readonly string[], blockedPagePath: string): BlockRule[] {
  if (domains.length === 0) return [];
  return [
    {
      id: 1,
      priority: 1,
      action: { type: "redirect", redirect: { extensionPath: blockedPagePath } },
      condition: { requestDomains: [...domains], resourceTypes: ["main_frame", "sub_frame"] },
    },
  ];
}

/** True when `next` removes any domain that `current` blocks, i.e. it weakens protection. */
export function weakensSelection(current: BlockSelection, next: BlockSelection): boolean {
  const before = new Set(resolveBlockedDomains(current));
  const after = new Set(resolveBlockedDomains(next));
  return [...before].some((domain) => !after.has(domain));
}

import { GenericWebAdapter } from "./generic-web-adapter";
import type { PlatformAdapter } from "./platform-adapter";
import { PLATFORM_SELECTOR_CONFIGS } from "./platform-selectors";
import { SelectorPlatformAdapter } from "./selector-platform-adapter";
import type { WebSupportedPlatform } from "@aguard/domain";

interface PlatformUrlPattern {
  platform: Exclude<WebSupportedPlatform, "GENERIC_WEB">;
  hosts: readonly string[];
}

const PLATFORM_URL_PATTERNS: readonly PlatformUrlPattern[] = [
  { platform: "YOUTUBE", hosts: ["youtube.com", "www.youtube.com", "m.youtube.com"] },
  { platform: "X", hosts: ["x.com", "www.x.com", "twitter.com", "www.twitter.com"] },
  { platform: "INSTAGRAM_WEB", hosts: ["instagram.com", "www.instagram.com"] },
  { platform: "TIKTOK_WEB", hosts: ["tiktok.com", "www.tiktok.com"] },
  { platform: "FACEBOOK_WEB", hosts: ["facebook.com", "www.facebook.com", "m.facebook.com"] },
  { platform: "WHATSAPP_WEB", hosts: ["web.whatsapp.com"] },
  { platform: "REDDIT", hosts: ["reddit.com", "www.reddit.com", "old.reddit.com"] },
  { platform: "LINKEDIN", hosts: ["linkedin.com", "www.linkedin.com"] },
];

export function createPlatformAdapters(): PlatformAdapter[] {
  return [
    ...PLATFORM_URL_PATTERNS.map(
      (pattern) =>
        new SelectorPlatformAdapter(
          pattern.platform,
          PLATFORM_SELECTOR_CONFIGS[pattern.platform],
          (url) => hostMatches(url.hostname, pattern.hosts),
        ),
    ),
    new GenericWebAdapter(),
  ];
}

export function selectPlatformAdapter(url: URL): PlatformAdapter {
  const adapter = createPlatformAdapters().find((candidate) => candidate.canHandle(url));
  return adapter ?? new GenericWebAdapter();
}

function hostMatches(hostname: string, allowedHosts: readonly string[]): boolean {
  const normalized = hostname.toLowerCase();
  return allowedHosts.some(
    (allowedHost) => normalized === allowedHost || normalized.endsWith(`.${allowedHost}`),
  );
}

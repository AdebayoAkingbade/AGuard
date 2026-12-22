import type {
  FilterAction,
  NativeMobilePlatform,
  SocialPlatformFamily,
  SupportedPlatform,
  WebSupportedPlatform,
} from "./types.js";

export type ClientSurface =
  | "BROWSER_EXTENSION"
  | "ANDROID_NOTIFICATION_LISTENER"
  | "ANDROID_ACCESSIBILITY_OVERLAY"
  | "IOS_SAFARI_CONTENT_BLOCKER"
  | "IOS_SCREEN_TIME_SHIELD"
  | "IOS_NETWORK_CONTENT_FILTER";

export type ClientOperatingSystem = "ANDROID" | "IOS";

export type EnforcementCapability =
  | "VISIBLE_TEXT_FILTERING"
  | "NOTIFICATION_FILTERING"
  | "WEB_CONTENT_FILTERING"
  | "APP_OR_DOMAIN_SHIELDING";

export interface EnforcementProfile {
  surface: ClientSurface;
  os?: ClientOperatingSystem;
  capabilities: EnforcementCapability[];
  supportedActions: FilterAction[];
  note: string;
}

export interface PlatformCapabilityProfile {
  platform: SupportedPlatform;
  family: SocialPlatformFamily;
  label: string;
  nativeMobile: boolean;
  enforcementProfiles: EnforcementProfile[];
}

const DOM_ACTIONS: FilterAction[] = ["BLOCK", "BLUR", "WARN", "SHOW_LESS", "ALLOW"];
const SHIELD_ACTIONS: FilterAction[] = ["BLOCK", "WARN", "ALLOW"];

export const WEB_SOCIAL_PLATFORMS: WebSupportedPlatform[] = [
  "YOUTUBE",
  "X",
  "INSTAGRAM_WEB",
  "TIKTOK_WEB",
  "FACEBOOK_WEB",
  "WHATSAPP_WEB",
  "REDDIT",
  "LINKEDIN",
];

export const NATIVE_MOBILE_SOCIAL_PLATFORMS: NativeMobilePlatform[] = [
  "YOUTUBE_MOBILE",
  "X_MOBILE",
  "INSTAGRAM_MOBILE",
  "TIKTOK_MOBILE",
  "FACEBOOK_MOBILE",
  "WHATSAPP_MOBILE",
  "REDDIT_MOBILE",
  "LINKEDIN_MOBILE",
];

export const ALL_SOCIAL_PLATFORMS: SupportedPlatform[] = [
  ...WEB_SOCIAL_PLATFORMS,
  ...NATIVE_MOBILE_SOCIAL_PLATFORMS,
];

export const ALL_SUPPORTED_PLATFORMS: SupportedPlatform[] = [
  ...ALL_SOCIAL_PLATFORMS,
  "GENERIC_WEB",
];

export const PLATFORM_CAPABILITY_PROFILES = {
  YOUTUBE: webProfile("YOUTUBE", "YOUTUBE", "YouTube Web"),
  YOUTUBE_MOBILE: nativeMobileProfile("YOUTUBE_MOBILE", "YOUTUBE", "YouTube Mobile"),
  X: webProfile("X", "X", "X Web"),
  X_MOBILE: nativeMobileProfile("X_MOBILE", "X", "X Mobile"),
  INSTAGRAM_WEB: webProfile("INSTAGRAM_WEB", "INSTAGRAM", "Instagram Web"),
  INSTAGRAM_MOBILE: nativeMobileProfile("INSTAGRAM_MOBILE", "INSTAGRAM", "Instagram Mobile"),
  TIKTOK_WEB: webProfile("TIKTOK_WEB", "TIKTOK", "TikTok Web"),
  TIKTOK_MOBILE: nativeMobileProfile("TIKTOK_MOBILE", "TIKTOK", "TikTok Mobile"),
  FACEBOOK_WEB: webProfile("FACEBOOK_WEB", "FACEBOOK", "Facebook Web"),
  FACEBOOK_MOBILE: nativeMobileProfile("FACEBOOK_MOBILE", "FACEBOOK", "Facebook Mobile"),
  WHATSAPP_WEB: webProfile("WHATSAPP_WEB", "WHATSAPP", "WhatsApp Web"),
  WHATSAPP_MOBILE: nativeMobileProfile("WHATSAPP_MOBILE", "WHATSAPP", "WhatsApp Mobile"),
  REDDIT: webProfile("REDDIT", "REDDIT", "Reddit Web"),
  REDDIT_MOBILE: nativeMobileProfile("REDDIT_MOBILE", "REDDIT", "Reddit Mobile"),
  LINKEDIN: webProfile("LINKEDIN", "LINKEDIN", "LinkedIn Web"),
  LINKEDIN_MOBILE: nativeMobileProfile("LINKEDIN_MOBILE", "LINKEDIN", "LinkedIn Mobile"),
  GENERIC_WEB: webProfile("GENERIC_WEB", "GENERIC", "Generic Web"),
} satisfies Record<SupportedPlatform, PlatformCapabilityProfile>;

export function platformLabel(platform: SupportedPlatform): string {
  return PLATFORM_CAPABILITY_PROFILES[platform].label;
}

export function enforceableProfilesForPlatform(
  platform: SupportedPlatform,
): readonly EnforcementProfile[] {
  return PLATFORM_CAPABILITY_PROFILES[platform].enforcementProfiles;
}

export function platformSupportsCapability(
  platform: SupportedPlatform,
  capability: EnforcementCapability,
  os?: ClientOperatingSystem,
): boolean {
  return enforceableProfilesForPlatform(platform).some(
    (profile) =>
      profile.capabilities.includes(capability) && (os === undefined || profile.os === os),
  );
}

function webProfile(
  platform: WebSupportedPlatform,
  family: SocialPlatformFamily,
  label: string,
): PlatformCapabilityProfile {
  return {
    platform,
    family,
    label,
    nativeMobile: false,
    enforcementProfiles: [
      {
        surface: "BROWSER_EXTENSION",
        capabilities: ["VISIBLE_TEXT_FILTERING", "WEB_CONTENT_FILTERING"],
        supportedActions: DOM_ACTIONS,
        note: "Filters visible web content locally in the browser extension.",
      },
      {
        surface: "IOS_SAFARI_CONTENT_BLOCKER",
        os: "IOS",
        capabilities: ["WEB_CONTENT_FILTERING"],
        supportedActions: SHIELD_ACTIONS,
        note: "Filters mobile web domains and page elements in Safari, not native social apps.",
      },
      {
        surface: "IOS_NETWORK_CONTENT_FILTER",
        os: "IOS",
        capabilities: ["WEB_CONTENT_FILTERING"],
        supportedActions: SHIELD_ACTIONS,
        note: "Can allow or block network flows under Apple's Network Extension restrictions.",
      },
    ],
  };
}

function nativeMobileProfile(
  platform: NativeMobilePlatform,
  family: SocialPlatformFamily,
  label: string,
): PlatformCapabilityProfile {
  return {
    platform,
    family,
    label,
    nativeMobile: true,
    enforcementProfiles: [
      {
        surface: "ANDROID_NOTIFICATION_LISTENER",
        os: "ANDROID",
        capabilities: ["NOTIFICATION_FILTERING"],
        supportedActions: ["BLOCK", "WARN", "ALLOW"],
        note: "Can dismiss or warn on matching social app notifications after explicit user permission.",
      },
      {
        surface: "ANDROID_ACCESSIBILITY_OVERLAY",
        os: "ANDROID",
        capabilities: ["VISIBLE_TEXT_FILTERING"],
        supportedActions: DOM_ACTIONS,
        note: "Can inspect visible text and cover matching social app content after explicit user permission.",
      },
      {
        surface: "IOS_SCREEN_TIME_SHIELD",
        os: "IOS",
        capabilities: ["APP_OR_DOMAIN_SHIELDING"],
        supportedActions: SHIELD_ACTIONS,
        note: "Can shield the whole app or domain; iOS does not allow third-party inspection of another app's message or feed text.",
      },
    ],
  };
}

import { describe, expect, it } from "vitest";
import {
  ALL_SUPPORTED_PLATFORMS,
  NATIVE_MOBILE_SOCIAL_PLATFORMS,
  PLATFORM_CAPABILITY_PROFILES,
  WEB_SOCIAL_PLATFORMS,
  platformSupportsCapability,
} from "../src/platform-capabilities.js";

describe("platform capability profiles", () => {
  it("covers every supported platform", () => {
    expect(Object.keys(PLATFORM_CAPABILITY_PROFILES).sort()).toEqual(
      [...ALL_SUPPORTED_PLATFORMS].sort(),
    );
  });

  it("keeps native mobile platforms out of the browser-extension web set", () => {
    for (const platform of NATIVE_MOBILE_SOCIAL_PLATFORMS) {
      expect(WEB_SOCIAL_PLATFORMS).not.toContain(platform);
    }
  });

  it("allows Android native social apps to filter notifications and visible text", () => {
    for (const platform of NATIVE_MOBILE_SOCIAL_PLATFORMS) {
      expect(platformSupportsCapability(platform, "NOTIFICATION_FILTERING", "ANDROID")).toBe(true);
      expect(platformSupportsCapability(platform, "VISIBLE_TEXT_FILTERING", "ANDROID")).toBe(true);
    }
  });

  it("limits iOS native social apps to app or domain shielding", () => {
    for (const platform of NATIVE_MOBILE_SOCIAL_PLATFORMS) {
      expect(platformSupportsCapability(platform, "VISIBLE_TEXT_FILTERING", "IOS")).toBe(false);
      expect(platformSupportsCapability(platform, "NOTIFICATION_FILTERING", "IOS")).toBe(false);
      expect(platformSupportsCapability(platform, "APP_OR_DOMAIN_SHIELDING", "IOS")).toBe(true);
    }
  });

  it("supports Safari/web filtering for social web platforms on iOS", () => {
    for (const platform of WEB_SOCIAL_PLATFORMS) {
      expect(platformSupportsCapability(platform, "WEB_CONTENT_FILTERING", "IOS")).toBe(true);
    }
  });
});

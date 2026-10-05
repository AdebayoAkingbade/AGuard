# Mobile Social Media Support

AGuard supports one shared rule model across browser, Android, and iOS, but each operating system enforces rules differently.

## Supported Social Targets

The shared platform model covers:

- YouTube: `YOUTUBE`, `YOUTUBE_MOBILE`
- X/Twitter: `X`, `X_MOBILE`
- Instagram: `INSTAGRAM_WEB`, `INSTAGRAM_MOBILE`
- TikTok: `TIKTOK_WEB`, `TIKTOK_MOBILE`
- Facebook: `FACEBOOK_WEB`, `FACEBOOK_MOBILE`
- WhatsApp: `WHATSAPP_WEB`, `WHATSAPP_MOBILE`
- Reddit: `REDDIT`, `REDDIT_MOBILE`
- LinkedIn: `LINKEDIN`, `LINKEDIN_MOBILE`

## Implementation Status

| Surface | Status | Notes |
| --- | --- | --- |
| Browser extension | IMPLEMENTED | Web DOM filtering with block, blur, warn, show less, and local restore controls. |
| Android Share | IMPLEMENTED | User-initiated `ACTION_SEND text/plain` checks with BLOCK/WARN/ALLOW, child/locked policy handling, offline cached-policy behavior, and privacy-safe feedback. It does not directly control the source app. |
| Android Keyboard | IMPLEMENTED WITH LIMITATIONS | Optional AGuard IME. Evaluates typed query text locally, excludes sensitive fields, and uses debounce. It is not a keylogger and does not record everything typed. |
| Android Accessibility / Screen Protection | IMPLEMENTED WITH LIMITATIONS | Uses AccessibilityService APIs after explicit permission. Only selected supported packages are inspected. Uses accessibility node text, not screenshots. |
| Android signed policy sync | IMPLEMENTED FOUNDATION | Backend issues signed policy snapshots and device credentials; Android core verifies signature, context, expiration, and rollback. Production secure storage and live-device E2E remain. |
| Android notifications | NOT IMPLEMENTED | Architecture documented only. |
| iOS Safari/mobile web | NOT IMPLEMENTED | Planned via Safari-supported mechanisms. |
| iOS native apps | NOT SUPPORTED for per-post inspection | iOS support should use app/domain shielding where appropriate. |

## Enforcement Matrix

| Device target             | What AGuard can do                                                      | What AGuard cannot do                                               |
| ------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Desktop browser extension | Block, blur, warn, or show less on supported social websites            | Filter native mobile apps                                           |
| Android Share              | Check text the user explicitly shares into AGuard                      | Intercept another app directly, inspect feeds in place, handle images/files in the first slice |
| Android notifications     | Dismiss or warn on matching social app notifications                    | Read messages if notification previews are hidden                   |
| Android keyboard          | Warn or block locally while typing through the AGuard IME               | See text typed through other keyboards; record typing histories     |
| Android native apps       | Cover or warn on visible matching text through an accessibility overlay | Delete posts, delete messages, silently modify another app, or record the screen |
| iOS Safari/mobile web     | Block or hide supported social web content in Safari                    | Filter native app feeds/messages                                    |
| iOS native apps           | Shield a whole app or domain through Screen Time-style controls         | Inspect, blur, or hide individual posts/messages inside another app |

## How To Create A Rule

1. Open the AGuard web settings UI.
2. Create a new rule.
3. Set `Type` to `Keyword` or `Phrase`.
4. Set `Value` to the text to avoid, such as `porn`.
5. Set `Action` to `Block`, `Blur`, or `Warn`.
6. Set `Platform` to one of:
   - `All social media`
   - `All social mobile apps`
   - a specific product such as `Instagram`, `Facebook`, or `X`
   - a specific target such as `Instagram Mobile` or `Facebook Web`
7. Save the rule.
8. Sync the client that should enforce it.

## Android Companion Behavior

The Android companion should sync the same enabled rules from the backend and enforce them locally:

- Policy sync:
  - Device enrollment uses a parent-created, short-lived one-time code.
  - Device sync uses an opaque backend-issued credential, not a client-supplied `deviceId`.
  - Policy snapshots are signed by backend-only key material and verified on-device with public keys.
  - Android rejects invalid signatures, unknown signing keys, wrong family/child/device context, expired snapshots, and rollback below the last trusted version.
- Share Protection:
  - Supports `ACTION_SEND` with `text/plain`.
  - Shows only a small decision surface: Checking, Block, Warn, or Allow.
  - Reuses the existing `ProtectionEngine` and `ProtectionPolicy`; no separate Share rule engine exists.
  - Evaluates locally first and does not call cloud AI for every share.
  - If the active verified policy is cached and the network is unavailable, local protection continues and the child sees only "Protection is working offline."
  - Feedback stores decision ID, content hash, action, policy version, vote, reason, and timestamp, not raw shared text.
  - Source apps are supported only to the extent they expose text through Android Share. Do not claim support for a specific app/version until it has been manually tested.
- Keyboard:
  - Runs only when the user selects AGuard Keyboard as the active input method.
  - Evaluates current typed query text locally against the active policy.
  - Suppresses evaluation for password, OTP, authentication, and payment fields where metadata or field labels indicate sensitivity.
  - Never blocks typing on a network request.
  - Does not log, store, or transmit raw typed text by default.
- Notification listener:
  - Watch only selected package names, such as `com.whatsapp`, `com.instagram.android`, `com.facebook.katana`, `com.twitter.android`, `com.zhiliaoapp.musically`, `com.google.android.youtube`, `com.reddit.frontpage`, and `com.linkedin.android`.
  - Extract notification title/text/bigText locally.
  - Evaluate against the matching `*_MOBILE` platform.
  - Cancel or warn on matching notifications.
- Accessibility overlay:
  - Requires explicit Android Accessibility permission and an in-app disclosure before opening settings.
  - Listen only to selected package names.
  - Extract visible text from the current window tree locally.
  - Evaluate against the matching `*_MOBILE` platform.
  - Draw an overlay over matching visible content for `BLOCK`, `BLUR`, or `WARN`.
  - Does not capture screenshots, record the screen, or upload screen content by default.
  - This app is not declared as an Android accessibility tool for disability support; Google Play declaration and prominent disclosure requirements apply.

Android permissions must be opt-in. The app should show a prominent permission disclosure before sending users to Notification Access or Accessibility settings.

## iOS Companion Behavior

iOS native social app filtering is intentionally limited:

- Use Safari content blocking for social websites opened in Safari.
- Use Screen Time/Managed Settings shielding for whole native apps or domains.
- Do not promise keyword-level filtering inside native Instagram, Facebook, WhatsApp, X/Twitter, TikTok, Reddit, LinkedIn, or YouTube apps.

For example, a rule for `porn` scoped to `Instagram Mobile` can trigger an Android overlay, but on iPhone the app should present it as an app/domain shield option rather than a per-post filter.

## Showcase Demo Script

Use this script when demonstrating to testers, parents, schools, or partners.

1. Create a rule:
   - `Type`: `Keyword`
   - `Value`: `porn`
   - `Action`: `Block`
   - `Platform`: `All social media`
2. Run the automated tests:
   - `pnpm --filter @aguard/domain test`
   - `pnpm --filter @aguard/browser-extension test`
   - `pnpm --filter @aguard/web typecheck`
   - `mvn test` from `services/backend`
3. Show the domain test named `matches one rule scoped to every social mobile app`.
4. Show the capability tests:
   - Android native social apps support notification and visible text filtering.
   - iOS native social apps are limited to app/domain shielding.
   - iOS Safari/web supports web content filtering.
5. Open `https://web.whatsapp.com` or another supported web social site with the browser extension synced.
6. Explain the mobile split plainly:
   - Android can filter notifications and visible on-screen content with user permission.
   - iPhone can filter Safari/mobile web and shield apps/domains, but cannot inspect another app's feed or messages.

## Platform References

- Android notification listeners: https://developer.android.com/reference/android/service/notification/NotificationListenerService
- Android accessibility services: https://developer.android.com/reference/android/accessibilityservice/AccessibilityService
- Google Play accessibility policy: https://support.google.com/googleplay/android-developer/answer/16558241
- Apple Safari content blockers: https://developer.apple.com/documentation/SafariServices/creating-a-content-blocker
- Apple Managed Settings and Family Controls: https://developer.apple.com/documentation/managedsettings/connectionwithframeworks
- Apple Screen Time frameworks: https://developer.apple.com/documentation/screentimeapidocumentation
- Apple Network Extension content filters: https://developer.apple.com/documentation/networkextension/content-filter-providers

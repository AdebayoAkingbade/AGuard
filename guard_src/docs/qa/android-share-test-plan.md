# Android Share Manual Test Plan

Use this manual plan after `apps/android-share` builds and installs on a test Android device or emulator.

## General Setup

1. Install the debug app.
2. Confirm AGuard appears as a Sharesheet target for text shares.
3. Keep the device offline for the offline-mode pass, then repeat online.
4. Use a policy containing at least one `BLOCK`, one `WARN`, and one locked parent rule.

## Automated Coverage

Unit coverage should include:

- `ACTION_SEND text/plain` parsing;
- empty, huge, unsupported MIME, multiple share, malformed replacement-character, null-character, and Unicode input;
- policy loading and in-memory policy caching;
- signed policy verification, unknown key, tamper, expiry, wrong device, and rollback;
- mapping a verified signed snapshot into the existing `ProtectionEngine`;
- locked rule and child-mode block behavior;
- stale/offline policy behavior;
- AI unavailable fallback and "do not call AI when local rules decide";
- privacy-safe feedback recording and queued feedback metadata;
- revoked policy and revoked assignment blocking.

## Instagram To AGuard

1. Open Instagram.
2. Share a public post link or selected text when the app exposes text sharing.
3. Choose AGuard.
4. Confirm AGuard opens as a decision surface.
5. Confirm it does not claim direct Instagram in-app filtering.

## Facebook To AGuard

1. Open Facebook.
2. Use Share on selected text, a post link, or any Facebook-provided text payload.
3. Choose AGuard if it appears in the Sharesheet.
4. Record the exact Facebook app version, payload type, and whether the payload was `text/plain`.
5. Confirm AGuard does not claim direct Facebook feed filtering.

## WhatsApp To AGuard

1. Select message text or a shared text payload.
2. Use Share -> AGuard.
3. Confirm matching blocked or warned content is explained without showing a generic browser.
4. Submit Correct or Incorrect feedback.
5. Verify feedback does not contain raw message text.

## Telegram To AGuard

1. Select message text or a text payload in Telegram.
2. Use Share -> AGuard when Telegram exposes `text/plain`.
3. Confirm `ALLOW`, `WARN`, or `BLOCK` result.
4. Submit feedback and verify no raw message text is stored.
5. Record the Telegram version and payload shape.

## Chrome To AGuard

1. Share selected text or a page URL as text.
2. Choose AGuard.
3. Confirm `ALLOW`, `WARN`, or `BLOCK` result.
4. Repeat offline and confirm local policy still works.

## YouTube To AGuard

1. Share a video title, URL, or selected text where YouTube exposes text sharing.
2. Choose AGuard.
3. Confirm AGuard evaluates only the shared text/URL payload.
4. Confirm it does not claim direct YouTube in-app comment/feed filtering.

## Notes To AGuard

1. Create a plain text note containing allowed text, warning text, and blocked text.
2. Share selected note text to AGuard.
3. Confirm only the shared text is evaluated and no note history is collected.

## App Matrix

| App | Payload to test | Status until executed |
| --- | --- | --- |
| Chrome | Selected text and page URL | Untested on this device. |
| WhatsApp | Selected message text or text payload | Untested on this device. |
| Instagram | Shared post link or selected text where available | Untested on this device. |
| Facebook | Shared post link or selected text where available | Untested on this device. |
| YouTube | Video URL/title text where available | Untested on this device. |
| Telegram | Selected message text or text payload | Untested on this device. |
| Notes/text editor | Plain selected text | Untested on this device. |

## Gallery/Text Content To AGuard

1. Share text metadata where Gallery or another app supports text sharing.
2. Confirm text/plain shares are checked.
3. Confirm image/file-only shares are rejected as unsupported in the first slice.

## Negative Cases

- Empty shared text.
- Very long text.
- Unsupported MIME type.
- Multiple shares.
- App backgrounding during result display.
- Device policy state set to stale, revoked, no policy, or device not authorized.

## Expected Product Claim

AGuard Share Protection checks content that the user explicitly shares into AGuard. It does not filter native app feeds, messages, stories, reels, or timelines in place.

## Status Language

- IMPLEMENTED: `ACTION_SEND text/plain` Share flow, local deterministic evaluation, child block behavior, locked policy copy, offline cached-policy status, privacy-safe feedback queue.
- SUPPORTED WITH LIMITATIONS: Chrome, WhatsApp, Instagram, Facebook, YouTube, Telegram, Notes, and other apps only after the exact app/version exposes text through Android Share and that behavior has been manually tested.
- NOT SUPPORTED: direct interception or modification of third-party app feeds, messages, timelines, stories, reels, images, files, or screenshots through Android Share.

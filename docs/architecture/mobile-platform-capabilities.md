# Mobile Platform Capabilities

This document describes what each target surface can and cannot do. It is intentionally conservative and should be updated only after verifying platform documentation, store policy, and entitlement requirements.

## Capability Matrix

| Surface | Supported protection | Not supported | Shared policy usage |
| --- | --- | --- | --- |
| Android Share | User-initiated checks of shared text, URLs, and metadata | Background filtering of other apps | Evaluate a `ProtectionRequest` created from the share payload. |
| Android Keyboard | Checks text typed through the AGuard keyboard | Inspecting text not typed through the keyboard; protected password/payment fields | Evaluate typed text locally before commit or warning. |
| Android Notification Listener | Checks notification preview fields after permission | Reading hidden previews; modifying another app's database | Evaluate notification title/text/big text locally. |
| Android Accessibility | Checks visible text in selected apps after permission | Deleting, rewriting, or silently changing another app's content | Evaluate visible text locally and apply overlay/warn decisions. |
| iOS Share extension | User-initiated checks of shared content | Global native app filtering | Evaluate explicit share payloads locally. |
| iOS Safari/web protection | Declarative or Safari-extension-based web protection | Full inspection of native app feeds | Compile web-capable rules to Safari-supported formats where possible. |
| iOS Screen Time / Family Controls | App and domain shielding | Per-post native app filtering | Map app/domain policy rules to shield decisions. |
| Browser extension | Rendered web content filtering | Native mobile app filtering | Existing reference adapter consumes shared `FilterRule` contracts. |

## Android Share

Android Share is the recommended first mobile surface.

Capabilities:

- receives user-initiated shared text, URLs, and metadata through Android intent flows;
- can evaluate content locally;
- can show block/warn/allow results without monitoring other apps;
- can record privacy-safe decision metadata.
- implemented first in `apps/android-share` for `ACTION_SEND` with `text/plain`.

Limits:

- content exists only because the user shared it;
- source apps control what data is included;
- media OCR or transcription should be a later explicit feature with separate consent.
- `ACTION_SEND_MULTIPLE`, images, video, files, and arbitrary MIME types are intentionally out of scope for the first slice.

## Android Keyboard

An Android keyboard adapter can evaluate text typed through the AGuard IME.

Capabilities:

- inspect the text being composed through the keyboard;
- warn before committing text;
- block or require confirmation for protected terms where the keyboard controls commit behavior;
- run local policy checks offline.

Limits:

- it cannot inspect content elsewhere in the app;
- it must disable or reduce processing for password, payment, one-time-code, and sensitive input fields;
- users can switch keyboards unless device-management controls outside AGuard are used.

## Android Notification Listener

Capabilities:

- receive notifications from selected packages after the user grants Notification Access;
- inspect visible notification fields such as title, text, and big text where provided;
- cancel or warn on matching notifications;
- evaluate locally and store privacy-safe metadata.

Limits:

- if notification previews are hidden, AGuard may only see limited metadata;
- the adapter must not claim it can read encrypted message bodies unavailable to Android notifications;
- notification access requires clear user disclosure.

## Android Accessibility

Capabilities:

- inspect visible text in selected app windows after explicit Accessibility permission;
- evaluate matching visible text locally;
- cover, warn, or otherwise overlay matching content;
- support parent-controlled device policies once the family model exists.

Limits:

- Accessibility is a sensitive permission and must have a clear user-benefiting purpose;
- AGuard should scope to selected packages and avoid unrelated screens;
- it cannot delete posts, delete messages, or modify another app's underlying data;
- performance must be bounded to avoid degrading the device.

## iOS Share Extension

Capabilities:

- receive content explicitly shared to AGuard;
- evaluate shared text or URLs locally;
- show a result, warning, or request path;
- sync privacy-safe metadata if allowed.

Limits:

- it is user initiated;
- it does not enable background inspection of other apps;
- source apps decide what data they expose to the share extension.

## iOS Safari / Web Protection

Capabilities:

- protect Safari/mobile web through Safari-supported extension or content-blocking mechanisms;
- block or hide URLs, domains, resources, and declarative patterns where supported;
- enforce web-specific policy without reading native app feeds.

Limits:

- Safari content blockers are declarative and should not be treated as a full arbitrary per-post policy engine;
- dynamic classification and per-item decisions may require a different Safari extension design and review;
- native iOS apps remain outside Safari web protection.

## iOS Screen Time / Family Controls

Capabilities:

- support app and web-domain shielding where Apple's Family Controls and Managed Settings frameworks allow it;
- help parents apply whole-app or domain-level protection;
- map AGuard policy assignments to shield configuration.

Limits:

- does not inspect individual posts, DMs, comments, or feed items inside another native iOS app;
- entitlement, review, and guardian authorization requirements must be handled before implementation;
- product copy must avoid promising unsupported native-app keyword filtering.

## Browser Extension

The browser extension remains the reference implementation:

- syncs enabled rules from `/api/v1/extension/rules`;
- evaluates rendered web content locally;
- applies `BLOCK`, `BLUR`, `WARN`, `SHOW_LESS`, or `ALLOW`;
- stores local decision records;
- avoids sensitive surfaces with denylist guards.

Future web adapters should continue using the shared policy model and should not load remote executable code.

## Action Mapping

| Action | Browser extension | Android Share | Android Keyboard | Android Notification | Android Accessibility | iOS Share | Safari/web | iOS shielding |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `BLOCK` | Hide or replace content | Show blocked result | Refuse commit or require confirmation | Cancel notification where allowed | Cover matching visible text | Show blocked result | Block/hide matching web content | Shield app/domain |
| `BLUR` | Blur DOM content | Not primary | Not primary | Not primary | Overlay or obscure | Not primary | Hide where declarative rules allow | Not primary |
| `WARN` | Overlay warning | Show warning | Show warning | Warning notification or queue | Overlay warning | Show warning | Warning page/extension UI where supported | Shield warning screen where supported |
| `SHOW_LESS` | Deprioritize or hide less aggressively | Not primary | Not primary | Not primary | Lower-intensity warning/overlay | Not primary | Hide/deprioritize where supported | Not primary |
| `ALLOW` | No action | Allow/share continues | Commit allowed | Leave notification | No overlay | Allow | Allow | No shield |

Where an action is "not primary", the adapter should either downgrade to the nearest supported safe behavior or report `ACTION_UNSUPPORTED_ON_SURFACE` in privacy-safe metadata.

## References

- Android Sharesheet and `ACTION_SEND`: https://developer.android.com/reference/android/content/Intent
- Android input methods: https://developer.android.com/reference/android/inputmethodservice/InputMethodService
- Android notification listeners: https://developer.android.com/reference/android/service/notification/NotificationListenerService
- Android accessibility services: https://developer.android.com/reference/android/accessibilityservice/AccessibilityService
- Google Play accessibility policy: https://support.google.com/googleplay/android-developer/answer/10964491
- Apple Share extensions: https://developer.apple.com/library/archive/documentation/General/Conceptual/ExtensibilityPG/Share.html
- Apple Safari content blockers: https://developer.apple.com/documentation/safariservices/creating-a-content-blocker
- Apple Family Controls: https://developer.apple.com/documentation/familycontrols
- Apple Managed Settings: https://developer.apple.com/documentation/managedsettings

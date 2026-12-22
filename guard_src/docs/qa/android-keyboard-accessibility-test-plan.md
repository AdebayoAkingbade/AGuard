# Android Keyboard And Accessibility Test Plan

This plan covers the Android Keyboard and Accessibility protection MVP. Do not claim production support for an app or Android version until the relevant manual tests pass.

## Automated Tests

Run when Gradle is available:

```bash
gradle :apps:android-share:testDebugUnitTest
```

Coverage expectations:

- local keyword matching;
- category matching;
- locked child policy behavior;
- password, OTP, and payment field exclusion;
- debounce;
- no raw input retained in telemetry;
- offline cached policy enforcement;
- accessibility package allowlist;
- malformed accessibility nodes;
- huge text bounding;
- prompt-injection text treated as plain text;
- revoked-device behavior.

## Manual Keyboard Tests

Supported Android versions to exercise:

- Android 10
- Android 11
- Android 12
- Android 13
- Android 14
- Android 15

Scenarios:

- Enable AGuard Keyboard from Android input settings.
- Type an ordinary safe search and confirm no warning appears.
- Type a protected keyword search and confirm the warning appears.
- For normal policy, confirm Continue allows the user to proceed.
- For locked child policy, confirm no Continue option is shown.
- Type in password, OTP, and payment fields and confirm no protection content is evaluated or shown.
- Turn off network access and confirm the last valid local policy still applies.

## Manual Accessibility Tests

Before requesting Accessibility permission, show this disclosure:

```text
AGuard can use Android accessibility access to identify protected content displayed in selected apps. Processing is performed locally whenever possible.
```

Default selected apps for testing:

- YouTube
- TikTok
- Instagram
- Facebook
- WhatsApp

Scenarios:

- Enable AGuard Screen Protection from Android accessibility settings after the disclosure.
- Confirm unsupported apps are ignored.
- Open each selected app and verify matching visible text can trigger an overlay.
- Confirm BLOCK shows an AGuard overlay with Go back.
- Confirm WARN shows an AGuard warning with Continue.
- Confirm BLUR uses an AGuard-owned cover and does not modify the underlying app.
- Disable the accessibility service and confirm the parent dashboard/manual status says coverage needs attention.
- Rapidly scroll a feed and confirm overlays are debounced and do not repeat continuously for the same content.
- Test offline behavior with the last valid policy.
- Test revoked-device behavior.

## Unsupported Or Limited

- Screenshots are not part of this MVP.
- Continuous screen recording is not supported.
- Cloud AI is not enabled by default.
- Apps not in the selected package list are not claimed as protected.


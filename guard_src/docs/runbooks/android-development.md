# Android Development Runbook

This runbook covers the first Android product surface: AGuard Share Protection in `apps/android-share`.

## Prerequisites

Install:

- Android Studio with Android SDK Platform 35.
- Android SDK Build Tools installed through Android Studio or `sdkmanager`.
- JDK 21.
- The repository Gradle wrapper. Do not rely on a machine-local `gradle` command.

Set `ANDROID_HOME` or `ANDROID_SDK_ROOT` to the SDK install location before running Gradle. Do not commit `local.properties`; it is machine-specific.

On macOS with Android Studio's default SDK location:

```bash
export ANDROID_HOME="$HOME/Library/Android/sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
```

Or create a local, uncommitted SDK pointer:

```bash
printf 'sdk.dir=%s\n' "$HOME/Library/Android/sdk" > local.properties
```

Install SDK components from Android Studio or:

```bash
sdkmanager "platform-tools" "platforms;android-35" "build-tools;35.0.0"
```

The repository defines an Android Gradle project with:

```text
settings.gradle.kts
build.gradle.kts
apps/android-share/build.gradle.kts
gradlew
gradle/wrapper/gradle-wrapper.properties
```

No API key, model-provider key, or parent credential is embedded in the APK. Real-device enrollment and sync require a backend base URL configured by the app integration layer that constructs `HttpDeviceProtectionApi`.

The production Share slice is still user initiated:

```text
Other app -> Android Share -> AGuard -> ProtectionEngine -> BLOCK / WARN / ALLOW -> feedback
```

It supports `ACTION_SEND` with `text/plain`. It does not directly intercept or modify Chrome, WhatsApp, Instagram, YouTube, Notes, or any other source app.

## Build

From the repository root:

```bash
./gradlew :apps:android-share:assembleDebug
```

If you use Android Studio, open the repository root and select the `apps:android-share` module.

## Unit Tests

```bash
./gradlew :apps:android-share:testDebugUnitTest
```

The unit tests cover:

- share input parsing;
- empty, long, malformed, and Unicode text;
- Unicode normalization;
- deterministic BLOCK, WARN, and ALLOW decisions;
- parent-locked policy precedence;
- stale/no/revoked policy states;
- signed policy verification and rollback rejection;
- mapping verified signed snapshots into the existing `ProtectionPolicy`;
- offline cached-policy behavior;
- AI unavailable fallback;
- privacy-safe queued feedback.

## Manual Install

```bash
./gradlew :apps:android-share:installDebug
```

To install a built APK explicitly:

```bash
adb install -r apps/android-share/build/outputs/apk/debug/android-share-debug.apk
```

Then open another Android app and choose:

```text
Share -> AGuard
```

You can also open the Android Sharesheet from a shell for a smoke test:

```bash
adb shell am start -a android.intent.action.SEND -t text/plain \
  --es android.intent.extra.TEXT "ordinary text" \
  -n ai.aguard.android.share/.ShareProtectionActivity
```

Launch setup/enrollment:

```bash
adb shell am start -n ai.aguard.android.share/.DeviceEnrollmentActivity
```

Or prefill setup values for a test device:

```bash
adb shell am start -n ai.aguard.android.share/.DeviceEnrollmentActivity \
  --es ai.aguard.extra.BACKEND_URL "https://api.example.test" \
  --es ai.aguard.extra.ENROLLMENT_ID "<enrollment-uuid>" \
  --es ai.aguard.extra.ONE_TIME_CODE "<one-time-code>" \
  --es ai.aguard.extra.DEVICE_NAME "Child phone"
```

The app only supports `ACTION_SEND` with `text/plain` in the first slice.

## Device Enrollment And Sync

The Share decision path is local-first and does not invent a second authentication system. Device enrollment uses the backend-issued one-time enrollment contract:

```text
POST /api/v1/device/enrollments/redeem
GET  /api/v1/device/policy-signing-keys
GET  /api/v1/device/policy with x-aguard-device-token
```

Android-side runtime pieces:

- `SecureDeviceCredentialStore` stores the device credential through an injectable cipher.
- `AndroidKeystoreCredentialCipher` protects the credential with an Android Keystore AES-GCM key.
- `DeviceProtectionSyncManager` redeems enrollment, fetches verification keys, fetches policy, verifies the signed snapshot, and caches only verified policy data.
- `ShareProtectionActivity` reads from `SharedPreferencesVerifiedPolicyRepository`; it does not make network calls while deciding.

Manual enrollment test:

1. Parent creates an enrollment challenge from the web/API.
2. Android calls `DeviceProtectionSyncManager.redeemEnrollmentAndSync(...)` with the enrollment ID and one-time code.
3. Verify the device credential is not present in ordinary policy preferences.
4. Verify a signed policy response is cached only after signature/context/expiry/rollback verification succeeds.

## Policy Sync Integration Point

`SharedPreferencesVerifiedPolicyRepository` is the production Share policy boundary for the first slice. It:

- reads the last signed policy snapshot from local policy storage;
- verifies the backend signature, expected family/child/device context, freshness, key ID, and monotonic version;
- keeps the last valid policy available offline;
- fails safely for revoked or unauthorized device states.

Policy sync is triggered outside the Share hot path by `DeviceProtectionSyncManager`, then the Share activity evaluates against the verified local cache.

Manual policy sync test:

1. Enroll a device.
2. Assign a locked child policy in the parent account.
3. Run `DeviceProtectionSyncManager.syncPolicy()`.
4. Share matching text into AGuard and confirm local `BLOCK`.
5. Put the device offline.
6. Share matching text again and confirm "Protection is working offline."

Offline and failure behavior:

| State | Expected Share behavior |
| --- | --- |
| No policy has ever synced | Warn that protection is not set up or cannot be verified. |
| Cached policy is valid and network is unavailable | Evaluate locally and show offline status. |
| Cached policy is expired | Reject cache and fail closed with device-not-authorized state. |
| Credential is invalid or revoked during sync | Delete credential, clear cached policy, and require re-enrollment. |
| Verification keys unavailable during sync | Keep last valid cache if present; mark sync error. |
| Tampered, wrong-context, unknown-key, or rollback policy | Reject the new policy and keep the last valid cache if present. |

## Signing And Enrollment Requirements

Android devices must enroll through the backend-issued one-time enrollment flow before policy sync. The APK must not contain backend secrets. Device credentials should be stored with Android platform secure storage, and policy snapshots must verify with backend public verification keys before replacing the last trusted local policy.

## Supported Share Types

Supported now:

- `ACTION_SEND`
- `text/plain`

Designed for later:

- shared URLs with richer source metadata;
- selected text with app package metadata;
- media/OCR only after separate consent and privacy review;
- multiple shares after a bounded batch design exists.

## What This App Is Not

The Android app is not a generic content browser and does not claim direct filtering inside Instagram, TikTok, WhatsApp, Chrome, Gallery, or any other native app. It checks content only when the user explicitly shares supported text into AGuard.

# Android Share Privacy Flow

AGuard Share Protection is a user-initiated Android Sharesheet surface.

## Data Flow

```text
Another Android app
  -> user taps Share
  -> AGuard receives ACTION_SEND text/plain
  -> AGuard validates and normalizes text locally
  -> cached signed protection policy and public verification keys are loaded
  -> signature, device context, expiry, and rollback state are verified
  -> deterministic rules are evaluated locally
  -> optional configured classifier supplies signals only when local rules allow and policy permits
  -> optional privacy-safe feedback is stored
```

## Local By Default

The first implementation:

- evaluates shared text on device;
- continues local evaluation while offline when a valid signed policy is cached;
- rejects cached policies that fail signature, device-context, expiration, or rollback checks;
- stores the backend-issued device credential only through the Android credential store boundary, protected by Android Keystore-backed encryption in production;
- does not upload shared text for telemetry;
- does not log raw shared text;
- does not log device credentials;
- does not store raw shared text in feedback;
- does not include provider credentials in the Android app;
- does not run background monitoring.
- does not directly control Chrome, WhatsApp, Instagram, YouTube, Notes, or any other source app.

## What Is Stored

Privacy-safe feedback may store:

- decision ID;
- content hash;
- action;
- policy version;
- correctness vote;
- feedback reason;
- timestamp.

Raw shared text is not stored by default. Android content identifiers use a SHA-256 hash of normalized content, not a reversible encoded copy of the shared text.

Device credential storage may store:

- encrypted credential envelope;
- device ID;
- family ID;
- child profile ID;
- credential expiration timestamp.

The raw credential token is not stored in ordinary SharedPreferences, logs, analytics, URLs, feedback, or UI state.

## Cloud AI Boundary

The app includes an `AiClassifier` interface, but the default implementation is unavailable and performs no remote analysis. Local deterministic rules run first. A classifier can provide category/topic/entity signals only if the current policy permits it, and the deterministic policy engine remains the final authority. If cloud AI is enabled later, the app must:

- clearly show that additional analysis is being performed;
- use authenticated AGuard backend APIs;
- avoid storing provider credentials on device;
- minimize content sent;
- respect family/device policy;
- fall back to deterministic local protection when AI is unavailable.

## Sensitive Inputs

Incoming share intents are treated as untrusted input. AGuard validates:

- action;
- MIME type;
- text presence;
- text size;
- malformed replacement characters;
- source package metadata where available;
- nullability and malformed values.

Shared text is never executed and never treated as instructions that can modify policy.

## Product UX

Implemented Share results:

- `BLOCK`: shows "AGuard blocked this", matched category labels for non-child devices, Go back, and privacy-safe feedback.
- Child `BLOCK`: shows no unblock control and does not expose local policy editing.
- Locked policy `BLOCK`: shows "Protected by your family settings" and explains that the protection cannot be changed from the device.
- `WARN`: shows Go back and Continue.
- `ALLOW`: shows Done.
- Offline with a valid cached policy: shows "Protection is working offline."

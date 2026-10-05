# Mobile Protection Architecture

This document defines how AGuard evolves from a browser-extension-first product into a multi-surface protection system. The first implemented mobile surface is Android Share Protection in `apps/android-share`.

## Architecture Audit

The current repository already has the right center of gravity:

- Shared domain contracts live in `packages/domain`.
- The browser extension consumes shared rules instead of embedding its own rule model.
- The backend persists users, active filter profiles, rules, scopes, and privacy-safe decision receipts.
- `packages/domain/src/platform-capabilities.ts` already separates web and native mobile capabilities.
- The AI service is a provider-neutral boundary and currently returns a structured rules-only result.
- Existing mobile docs correctly state that Android and iOS have different enforcement limits.

The next architecture move should be to create a shared `ProtectionPolicy` envelope around the current rules and decisions, then let each surface adapter consume the same signed/versioned policy snapshot.

## Shared Flow

```text
Server policy authoring
  -> policy compiler
  -> signed PolicyVersion
  -> device assignment
  -> surface adapter sync
  -> local extraction or local event input
  -> deterministic policy engine
  -> surface-specific action
  -> privacy-safe decision receipt
```

Raw protected content should stay on-device by default. Cloud services should receive policy, account, device, sync, and privacy-safe decision metadata. Remote classification is a separate consented path, not the default path.

## Surface Adapter Interface

Every adapter should implement the same conceptual contract:

```text
ProtectionSurfaceAdapter
  surface
  device
  canRun()
  syncPolicy()
  observeOrReceiveContent()
  buildProtectionRequest()
  evaluateLocally()
  applyDecision()
  recordPrivacySafeDecision()
  reportSyncState()
```

The browser extension already approximates this with `PlatformAdapter`, `extractContent`, `evaluateRules`, `applyDecision`, and local decision storage. Mobile adapters should mirror this shape rather than invent per-platform policy systems.

## Adapter Responsibilities

| Surface | Adapter input | Local action | Notes |
| --- | --- | --- | --- |
| Android Share | User-shared text, URL, media metadata, or app-provided content URI | Show protection result, warning, or safe handoff | User initiated. Good Phase 1 surface because it avoids background monitoring. |
| Android Keyboard | Text typed through the AGuard IME | Warn, block commit, suggest rewrite, or allow | Must disable or degrade in password, payment, and sensitive fields. It only sees text typed through this keyboard. |
| Android Notification Listener | Notification title/text/big text and package metadata | Cancel notification, show warning, or allow | Depends on notification preview visibility and explicit Notification Access permission. |
| Android Accessibility | Visible text from selected apps after explicit permission | Overlay, blur-like cover, warning, or allow | Sensitive permission. Must be opt-in, scoped, disclosed, and compliant with Google Play policy. |
| iOS Share | User-shared text, URL, or app extension item | Show protection result, warning, or allow | User initiated. Does not enable global filtering inside other apps. |
| Safari content blocker | Declarative URL/resource/page rules | Block, hide, or allow matching web resources/content | Best for web/domain/category protection. Dynamic per-post AI decisions are not the content-blocker default. |
| iOS Screen Time / Family Controls | App and web-domain tokens selected through Apple's frameworks | Shield app or domain, or allow | Whole-app/domain shielding, not per-post inspection inside native social apps. |
| Browser extension | Rendered web DOM text | Block, blur, warn, show less, allow | Existing implementation should remain the reference adapter. |

## Policy Sync

The backend should compile a device-specific policy response:

```text
DevicePolicySyncResponse
  deviceId
  surface
  childProfileId or ownerUserId
  policyVersion
  policyHash
  signature
  issuedAt
  expiresAt
  staleAfter
  rules
  revokedAssignments
```

Clients should cache the last valid policy and continue local protection during short network outages. If the policy is expired, revoked, signed for another device, or rolled back without a signed rollback assignment, the client should fail closed for parent-locked protection and fail safely for normal personal protection.

Current implementation status:

- Backend returns `SignedPolicySnapshot` with key ID, P-256 ECDSA signature, assignment revision, issue/effective/expiration times, lock state, categories, and category-derived rules with thresholds.
- Android core includes `SignedPolicyVerifier` and `VerifiedPolicySnapshotCache` to reject invalid signatures, unknown keys, wrong family/child/device context, expiration, and rollback.
- Device sync uses backend-issued device credentials at `/api/v1/device/policy`; `deviceId` alone is not trusted.
- Production Android storage must persist device credentials through Android secure storage and persist only verified snapshots.

## Implementation Sequence

### Phase 1 - Android Share Protection

- Status: initial vertical slice added in `apps/android-share`.
- The app exposes a real Android `ACTION_SEND` + `text/plain` Sharesheet entry point.
- The Android adapter consumes the shared AGuard rule/decision contract shape and mirrors the deterministic `@aguard/domain` semantics in pure Kotlin.
- The Share activity evaluates only a locally cached, verified signed policy for enrolled child devices, so the share hot path stays fast and does not perform network sync before deciding.
- Privacy-safe feedback records decision ID, content hash, action, policy version, vote, reason, and timestamp without raw shared text.
- Backend device enrollment, credential sync, and signed policy snapshots are implemented. Production Android secure credential storage and live-device E2E testing remain.
- Do not add background monitoring yet.

### Phase 2 - Parent/Child Policy Foundation

- Add Family, ParentAccount role, ChildProfile, Device, DevicePolicyAssignment, and PolicyVersion persistence.
- Add locked rule metadata and server-side authorization.
- Sign policy snapshots.
- Add rollback, stale-policy, revoked-device, and child-tamper tests.

### Phase 3 - Android Keyboard

- Status: initial MVP added in `apps/android-share`.
- The AGuard IME evaluates only text typed through AGuard Keyboard.
- Evaluation uses the existing Kotlin `ProtectionEngine`; no separate keyboard rule engine exists.
- Password, OTP, authentication, and payment-like fields are excluded before evaluation.
- Typed text is not logged, uploaded, or retained after evaluation; privacy-safe telemetry carries content hash/action only.
- The MVP is intentionally minimal and does not include autocomplete, prediction, or writing assistance.

### Phase 4 - Android Notification Protection

- Add Notification Listener adapter for selected packages.
- Evaluate visible notification preview text locally.
- Map `BLOCK` to notification cancellation where appropriate and `WARN` to an AGuard warning notification or in-app review queue.
- Handle hidden notification previews as no-content decisions.

### Phase 5 - Android Accessibility / Screen Understanding

- Status: initial MVP added in `apps/android-share`.
- Scope is limited to selected package names from the supported app catalog.
- Extraction uses Accessibility node text/content descriptions. Screenshots and continuous recording are not part of the MVP.
- Evaluation uses the existing Kotlin `ProtectionEngine`; AI is not enabled by default.
- The service deduplicates content fingerprints, debounces rapid events, bounds traversal, and shows AGuard-owned overlays.
- Google Play accessibility declaration, prominent disclosure, and consent remain required before release.

### Phase 6 - iOS Supported Surfaces

- Add iOS Share extension for user-initiated checks.
- Add Safari/web protection through supported Safari extension/content-blocker mechanisms.
- Add Family Controls / Managed Settings for app and domain shielding where entitlement and review requirements are satisfied.
- Do not claim per-post filtering inside native iOS social apps.

### Phase 7 - Feedback / Evaluation Improvements

- Add privacy-safe feedback, support requests, and incorrectly blocked/allowed reports.
- Add model/classifier version attribution where applicable.
- Add offline evaluation datasets that avoid raw user content.
- Add product analytics based on decision metadata, not raw protected content.

## Product UX Architecture

Keep the customer UI low-complexity.

Parents should primarily see:

- Protection
- Children
- Devices
- Activity
- Settings

Normal users should primarily see:

- Protection
- Activity
- Settings

Engineering details such as providers, model routing, thresholds, internal policy hashes, and classifier implementation should not appear as primary customer UI. They may belong in admin, diagnostics, or support-only tools.

## Testing Strategy

Add focused tests before each implementation phase:

- Unit: policy conflict resolution, platform scoping, expiration, locked rules, AI-signal handling.
- Integration: backend policy compile/sync, device assignment, family authorization, decision receipts.
- Security: child attempts to weaken locked protection, cross-family access, revoked devices, forged policy versions, local storage tampering.
- Synchronization: offline device, stale policy, device clock changes, rollback, concurrent policy updates, parent changes policy.
- Surface: Android Share, keyboard sensitive fields, notification preview unavailable, accessibility selected-app scoping, iOS unsupported native-app filtering.
- E2E: parent creates locked rule, device syncs signed policy, child cannot remove it, local decision is enforced, privacy-safe receipt is accepted.

## Platform References

- Android Sharesheet and `ACTION_SEND`: https://developer.android.com/reference/android/content/Intent
- Android input methods: https://developer.android.com/reference/android/inputmethodservice/InputMethodService
- Android notification listeners: https://developer.android.com/reference/android/service/notification/NotificationListenerService
- Android accessibility services: https://developer.android.com/reference/android/accessibilityservice/AccessibilityService
- Google Play accessibility policy: https://support.google.com/googleplay/android-developer/answer/10964491
- Apple Share extensions: https://developer.apple.com/library/archive/documentation/General/Conceptual/ExtensibilityPG/Share.html
- Apple Safari content blockers: https://developer.apple.com/documentation/safariservices/creating-a-content-blocker
- Apple Family Controls: https://developer.apple.com/documentation/familycontrols
- Apple Managed Settings: https://developer.apple.com/documentation/managedsettings

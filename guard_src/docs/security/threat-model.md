# AGuard AI Threat Model

## Scope

This model covers the Phase 0 foundation, the browser-extension vertical slice, and the AGuard Family Protection security foundation.

## Key Threats

- Malicious page DOM attempts to poison extracted content or impersonate AGuard UI.
- Prompt-like social content attempts to influence future AI classification behavior.
- Remote selector configuration could be malformed or tampered with.
- Broad extension permissions could expose more browsing data than required.
- Rule values, tokens, or raw social content could leak through logs or telemetry.
- Mutation storms or expensive regex rules could degrade page performance.
- Frontend-only authorization could allow cross-user rule access.
- Malicious child or compromised client attempts to weaken, delete, replace, or roll back a locked policy.
- Modified local storage attempts to make an unsigned policy look trusted.
- Replay attacker presents an older signed policy or a policy signed for another device.
- Stolen or cloned device credential attempts policy sync.
- Malicious API client attempts parent-only operations without step-up authorization.
- Forged policy snapshot attempts local enforcement under AGuard branding.

## Controls

- AGuard-injected elements use stable `data-aguard-*` namespaces and Shadow DOM where practical.
- Content scripts treat all page content as untrusted text and avoid executing page-provided markup.
- Phase 1 does local matching only and records privacy-safe decisions without raw content.
- Backend APIs validate input, enforce ownership boundaries, and emit structured problem responses.
- Extension storage is namespaced and sync payloads are minimized.
- Platform selectors are isolated in versioned configs, and malformed selectors fail closed at the adapter boundary.
- Observers debounce, deduplicate, cap pending work, support cancellation, and avoid repeated whole-document rescans.
- Future AI outputs must be schema-validated and reject prompt-like or executable fields.
- Device policy sync uses backend-issued device credentials; a client-supplied `deviceId` is not enough to become trusted.
- Device policies are signed by backend-only ECDSA P-256 signing keys. Clients verify signature, key ID, expected family/child/device context, expiration, and monotonic version before trusting a snapshot.
- Locked policy mutation and protected device removal require a short-lived parent step-up authorization token bound to parent, family, and action context.
- Decision receipts and feedback store action/category/device/platform/timestamps, hashes, and decision IDs only. Raw keyboard input, raw accessibility text, private messages, screenshots, and search queries are not persisted by default.
- Revoked or expired device credentials are denied future sync. Devices must keep enforcing the last valid signed policy while offline until the signed snapshot expires.

## Family Protection Abuse Cases

| Threat | Expected Control |
| --- | --- |
| Malicious child edits local storage | Android verifier rejects unsigned or tampered snapshots; local storage alone is not authority. |
| Compromised client calls parent mutation API | Backend ownership checks and step-up checks are authoritative. |
| Policy rollback from version 11 to 10 | Client rejects snapshots below the last trusted monotonic version. |
| Signed policy replay from another device | Client rejects mismatched family, child, or device IDs. |
| Stolen device token | Parent revokes the device; backend denies future sync, and parent dashboard shows reduced coverage until the device refreshes. |
| Signing key rotation | Devices keep active and previous verification keys; snapshots signed by unknown keys are rejected. |
| Unauthorized parent operation | Sensitive operations require a provider-backed step-up contract; no administrator bypass is implemented. |

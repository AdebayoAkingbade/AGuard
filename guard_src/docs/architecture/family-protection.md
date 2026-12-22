# Family Protection Architecture

This document defines the parent, family, child, device, policy-assignment, and locked-protection model for AGuard.

## Target Relationship

```text
ParentAccount
  -> Family
  -> ChildProfile
  -> Device
  -> DevicePolicyAssignment
  -> ProtectionPolicy / PolicyVersion
```

`ParentAccount` should be a role for an authenticated `app_users` row inside a family. Do not create a second identity system. The existing user table can remain the account anchor while family membership and roles are added around it.

## Current Vertical Slice

The first implementation foundation is in place across the local app surfaces:

- Backend: `/api/v1/family/protection`, `/children`, `/devices`, `/policy-assignments`, `/devices/{deviceId}/policy`, `/device-enrollments`, `/step-up-authorizations`, `/policy-signing-keys`, `/protection-requests`, and `/feedback`.
- Device sync: `/api/v1/device/enrollments/redeem` and `/api/v1/device/policy` use backend-issued credentials instead of trusting client-supplied IDs.
- Web: parent navigation is reduced to Protection, Children, Devices, Activity, and Settings.
- Domain: shared family dashboard, signed device policy sync, protection category, feedback, enrollment, and step-up contracts.
- Android Share: local policies carry assignment status, revocation state, signed snapshot metadata, and last sync metadata while retaining the last valid policy offline.

The customer UI remains parent-facing and intentionally hides policy hashes, model IDs, provider settings, and internal assignment diagnostics.

## Domain Model

```text
Family
  id
  name
  ownerUserId
  createdAt
  updatedAt

FamilyMember
  familyId
  userId
  role: OWNER | PARENT | CHILD | SUPPORT
  status: ACTIVE | INVITED | REMOVED

ChildProfile
  id
  familyId
  displayName
  birthYear or ageBand
  status
  createdAt
  updatedAt

Device
  id
  familyId
  childProfileId or ownerUserId
  deviceName
  platform: ANDROID | IOS | CHROME_EXTENSION | SAFARI_EXTENSION
  surface
  publicKey or attestation metadata
  status: ACTIVE | LOST | REVOKED
  enrolledAt
  lastSeenAt

DevicePolicyAssignment
  id
  deviceId
  policyId
  policyVersionId
  assignedBy
  assignedAt
  status: ACTIVE | REVOKED | STALE
```

## Authorization Boundaries

Server-side authorization is mandatory:

- A parent can read and mutate policies only for families where they are an active `OWNER` or `PARENT`.
- A child can read assigned policy state for their own devices but cannot weaken parent-managed or locked rules.
- A device can sync only the policy assigned to its own device ID and surface.
- A device sync request is authenticated by an opaque backend-issued credential hash, not by `deviceId`.
- Support users cannot change locked protection directly. They can review support requests according to a separate support role and audit trail.
- Frontend checks and hidden UI controls are not authorization.

Every policy mutation should include:

- authenticated actor;
- family ID;
- child profile ID where applicable;
- previous policy version;
- new policy version;
- reason code;
- request ID or support ticket ID where applicable;
- audit timestamp.

## Locked Protection

A locked rule is not a separate matching primitive. It is a normal policy rule with lock and authority metadata.

```text
LockedProtectionRule
  ruleId
  lockState: PARENT_LOCKED | SYSTEM_LOCKED
  lockedBy
  lockedAt
  lockReason
  unlockRequires: PARENT_AUTH | SUPPORT_REVIEW | COURT_OR_LEGAL_PROCESS
```

Rules:

- A child must not delete, disable, lower priority, narrow scope, expire, or override a parent-locked rule.
- A child-created `ALLOW` rule must not override a parent-locked protective action.
- A parent can modify locked rules only after normal authentication and any required step-up verification.
- A support agent must not have a secret bypass.
- A server-generated policy snapshot must include policy identity, family/child/device assignment, monotonic assignment revision, issue time, effective time, expiry, lock state, categories, rules, signing key ID, and signature.
- Devices must reject unsigned, expired, revoked, or rolled-back policies unless the server explicitly signs the rollback.

## Signed Policy Snapshots

Status: implemented as a backend and Android-core foundation.

AGuard signs a deterministic policy snapshot payload with standard JCA `SHA256withECDSA` over the P-256 curve. The private key is backend-only. Android receives public verification keys and verifies:

- the signature and signing key ID;
- expected family, child profile, and device IDs;
- monotonic `versionNumber` based on assignment revision;
- issue/effective/expiration timestamps;
- policy status, assignment status, revocation, control level, lock state, categories, and rules.

Key rotation:

- `activeKeyId` identifies the signing key used for new snapshots.
- Previous public verification keys remain advertised during a rotation window so devices can verify cached snapshots.
- Devices reject unknown keys.
- Production must configure `AGUARD_POLICY_SIGNING_ACTIVE_KEY_ID`, `AGUARD_POLICY_SIGNING_ACTIVE_PRIVATE_KEY_PKCS8_PEM`, and `AGUARD_POLICY_SIGNING_ACTIVE_PUBLIC_KEY_X509_PEM`.
- Local development may use an ephemeral key, but production readiness fails if that key is used with `AGUARD_DEV_PRINCIPAL_ENABLED=false`.

## No Backdoor Support Flow

If a parent needs help changing locked protection, the system should create a support or review request:

```text
ProtectionRequest
  id
  familyId
  childProfileId
  deviceId optional
  relatedDecisionId optional
  type: LOCKED_POLICY_CHANGE | INCORRECTLY_BLOCKED | INCORRECTLY_ALLOWED | USER_REPORT | SUPPORT_REQUEST
  requestedBy
  status: OPEN | IN_REVIEW | APPROVED | DENIED | CLOSED
  reason
  privacySafeContext
  createdAt
  updatedAt
```

The first implementation may use a Google Form as an intake path, but the internal domain model should remain independent of Google Forms. Form submissions should create or be manually transcribed into `ProtectionRequest` records with no raw protected content unless explicit consent and retention policy are documented.

## Device Enrollment

Device enrollment binds the device to a family and child profile before receiving parent-controlled policies.

Implemented flow:

1. Parent creates or selects a child profile.
2. Parent starts device enrollment and receives a short-lived one-time code.
3. Device redeems the code with device name, platform, surface, and optional public key.
4. Backend creates the protected device row and issues an opaque device credential.
5. Backend stores only credential hashes and expiration metadata.
6. Device sync uses `x-aguard-device-token: <device credential>` at `/api/v1/device/policy`.
7. Backend returns the assigned signed policy snapshot.
8. Device stores the credential with Android platform secure storage and stores only verified policy snapshots.

Revoked devices should be denied future sync. Parent-locked rules should fail closed after the offline grace period if the device cannot prove it still has a valid assignment.

Device replacement, lost device handling, and re-enrollment use the same primitives: parent performs step-up, revokes the old device, starts a new enrollment, and the new device receives a new credential. A logged-out device should delete its local credential and cached signed snapshots.

## Parent Step-Up Authorization

Status: backend contract implemented; production identity-provider integration still required.

Sensitive parent operations require a short-lived step-up token bound to:

- authenticated parent user;
- family;
- context, such as `LOCKED_POLICY_CHANGE` or `DEVICE_REMOVE`;
- expiration and single consumption.

The current backend contract accepts a provider assertion at `/api/v1/family/step-up-authorizations`. Production must validate that assertion using the configured identity provider's reauthentication, MFA, or step-up capability before issuing a token. A normal active session alone is not enough for locked policy changes or device removal.

## Offline And Expiration Semantics

| Scenario | Expected behavior |
| --- | --- |
| Offline for 1 hour | Continue enforcing the last valid signed policy. |
| Offline for 1 day | Continue enforcing if the snapshot has not expired; surface stale-sync health to the parent on next contact. |
| Offline for 7 days | Snapshot expiration is reached by default; locked child protection should fail closed or require refresh before weakening. |
| Policy expires | Device must not replace it with unsigned local data; use the last valid locked behavior and request refresh. |
| Account revoked | Backend denies future sync; parent/admin health should show reduced or revoked coverage. |
| Device revoked | Backend denies future sync and revokes the credential; offline device cannot learn this until refresh, so parent dashboard must not pretend coverage remains current. |
| Signing key rotated | Active and previous public keys verify during the rotation window; unknown-key snapshots are rejected. |
| Policy cannot be refreshed | Device keeps the last valid signed policy until expiration and avoids claiming fresh protection. |

## Policy Mutation Rules

| Actor | Normal personal rule | Parent-managed rule | Parent-locked rule | Device assignment |
| --- | --- | --- | --- | --- |
| Normal user | Create, update, delete own rules | Not applicable | Not applicable | Manage own devices |
| Parent | Create, update, delete for family children | Create, update, delete | Lock, update, unlock with audit | Assign, revoke |
| Child | Suggest or request changes | Request change | Request change only | Read own assignment state |
| Device | Read assigned policy, send sync state | Read only | Read only | Read only |
| Support | Review requests with audit | No direct mutation by default | No backdoor | No direct mutation by default |

## Security Tests

Required adversarial tests:

- Child attempts to disable protection locally.
- Child modifies local policy storage.
- Child creates an `ALLOW` rule matching a parent-locked block.
- Child changes device clock to bypass expiration.
- Device goes offline beyond grace period.
- Device syncs a stale policy.
- Device attempts policy rollback.
- Device replays an old signed policy from another device.
- Revoked device requests policy sync.
- Device presents expired or revoked credentials.
- Locked policy replacement through direct assignment endpoint.
- Missing, expired, or wrong-context step-up token.
- Parent changes policy while device is offline.
- Concurrent parent policy updates race.
- Cross-family parent tries to access another family.
- Support actor tries to mutate locked policy directly.

## Audit And Retention

Audit logs should capture policy mutations, lock/unlock events, device enrollment, device revocation, support request state changes, and administrative access. Audit logs must not store raw protected content by default.

Retention defaults should separate:

- account and family records;
- policy versions and lock audit;
- device sync records;
- privacy-safe decision receipts;
- support requests;
- optional consented evidence attachments.

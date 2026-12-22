# Shared Policy Model

This document audits the current AGuard domain model and defines the target shared protection-policy model for browser, Android, and iOS surfaces. It is an implementation plan, not a mobile implementation.

## Current Repository Audit

AGuard already has a useful rules-and-decision foundation:

- `packages/domain/src/types.ts` defines `FilterRule`, `FilterAction`, `RuleType`, `SupportedPlatform`, `FilterDecision`, `DecisionRecord`, and extension sync contracts.
- `packages/domain/src/policy.ts` defines deterministic conflict resolution for current local rules.
- `packages/domain/src/rule-engine.ts` evaluates enabled rules locally against extracted content.
- `packages/domain/src/platform-capabilities.ts` already models web and native mobile platform capability differences.
- `services/backend` persists users, filter profiles, rules, rule scopes, and privacy-safe decision receipts.
- `apps/browser-extension` syncs enabled rules, evaluates them locally, stores local decision history, and applies DOM actions.

The existing `FilterRule`, `FilterAction`, `RuleType`, `SupportedPlatform`, `FilterDecision`, `DecisionRecord`, `FilterProfileEntity`, extension sync, and decision receipt concepts should be retained. The next architecture step is to wrap them in a versioned policy aggregate rather than replace them.

## Concept Mapping

| Requested concept | Current equivalent | Target decision |
| --- | --- | --- |
| `ProtectionPolicy` | Partial: active `filter_profiles` plus enabled `filter_rules` and static `policyVersion` | Add as the versioned aggregate that owns rules, AI-signal settings, assignment metadata, and signing metadata. |
| `ProtectionProfile` | `FilterProfileEntity`, `FilterRule.profileId` | Retain and evolve. A protection profile is the human-facing preset or mode; a policy is the immutable assigned snapshot generated from it. |
| `Device` | None | Add. Represents a browser extension install, Android app install, Android IME, iOS app, Safari extension, or managed shielding client. |
| `ChildProfile` | None | Add. Represents a protected child/member and their age-appropriate settings, without replacing `app_users`. |
| `ParentAccount` / `Family` | Partial: `app_users` | Add family membership and role tables. A parent is a role of an app user within a family. |
| `LockedProtectionRule` | Partial: `FilterRule.enabled`, current owner-only update/delete | Do not duplicate rule matching. Add lock metadata to policy rules and enforce it in authorization and policy compilation. |
| `Decision` | `FilterDecision`, `DecisionRecord`, `filter_decisions` | Retain and extend with `policyVersion`, `surface`, `deviceId`, classifier metadata, and lock/category fields where privacy-safe. |
| `Feedback` | None | Add privacy-preserving feedback records linked to a decision or content hash, not raw content by default. |
| `ProtectionRequest` | None | Add for user reports, support requests, incorrectly blocked/allowed reports, and locked-policy change requests. |
| `DevicePolicyAssignment` | None | Add. Assigns a policy snapshot or profile to a device and surface. |
| `PolicyVersion` | Partial: `CURRENT_POLICY_VERSION`, backend `POLICY_VERSION`, `profile.version` | Add immutable version records with monotonic version, hash, signature, issued time, expiry, and rollback protection. |
| `SyncState` | Partial: extension `SyncMetadata` | Generalize for every surface with last seen policy, sync token, freshness, and failure state. |

## Target Aggregate

`ProtectionPolicy` should become the shared policy envelope consumed by every adapter:

```text
ProtectionPolicy
  id
  familyId or ownerUserId
  profileId
  policyVersion
  versionNumber
  status: DRAFT | ACTIVE | SUPERSEDED | REVOKED
  rules: ProtectionRule[]
  aiSignalConfig
  categoryCatalogVersion
  defaultAction
  createdBy
  approvedBy
  issuedAt
  expiresAt
  hash
  signature
```

`ProtectionRule` should retain the current `FilterRule` matching fields and add governance metadata:

```text
ProtectionRule
  id
  profileId
  type: KEYWORD | PHRASE | HASHTAG | ENTITY | TOPIC | CATEGORY | SENTIMENT | ACCOUNT | DOMAIN | REGEX
  value
  normalizedValue
  action: BLOCK | BLUR | WARN | SHOW_LESS | ALLOW
  priority
  enabled
  platformScope
  surfaceScope
  languageScope
  categoryScope
  aiSignalCriteria
  threshold
  expiresAt
  lockState: UNLOCKED | PARENT_LOCKED | SYSTEM_LOCKED
  authority: USER | PARENT | FAMILY_ADMIN | SYSTEM
  createdBy
  updatedBy
  version
```

The current `FilterRule` can be the first implementation shape of `ProtectionRule`; the new fields can be added by append-only migrations and backward-compatible package exports.

## Deterministic Evaluation

The policy engine must remain deterministic. AI can produce structured signals, but AI must never directly decide whether content is blocked, blurred, warned, allowed, or shown less.

Evaluation order:

1. Build a `ProtectionRequestContext` from the adapter: content hash, platform, surface, device ID, language, URL/app package where applicable, and local timestamp.
2. Normalize local text using the shared normalization rules already in `packages/domain`.
3. Collect deterministic local matches from keyword, phrase, hashtag, account, domain, regex, category, and platform scopes.
4. Add AI classification signals only as inputs such as categories, topics, entities, severity, model version, and confidence.
5. Filter rules by enabled state, platform/surface/language scope, device assignment, expiration, and policy version.
6. Sort matches by authority tier, lock state, explicit priority, action precedence within the same authority tier, confidence, and stable rule ID.
7. Produce a `FilterDecision` with action, confidence, matched rule IDs, matched categories/topics/entities, explanation code, policy version, source, and optional model version.

The current action precedence allows `ALLOW` to override lower-priority local warnings. That behavior should remain only within the same authority tier. A child-created `ALLOW` must never override a parent-controlled locked `BLOCK`, `BLUR`, `WARN`, or `SHOW_LESS`.

Recommended authority order:

```text
SYSTEM_LOCKED
PARENT_LOCKED
PARENT_MANAGED
USER_MANAGED
LOCAL_TEMPORARY
```

Within the same authority tier, current deterministic action precedence can continue:

```text
ALLOW > BLOCK > BLUR > WARN > SHOW_LESS
```

This preserves trusted local allow rules for normal users while preventing a child from weakening parent-controlled locked policy.

## AI Signals

AI classification should return strict structured fields only:

```text
ClassificationSignal
  categories: { name, confidence, severity }[]
  topics: { name, confidence }[]
  entities: { name, type, confidence }[]
  modelVersion
  classifierVersion
  source: LOCAL_MODEL | REMOTE_MODEL
```

Rules may match AI signals, for example `CATEGORY=explicit_content` with threshold `0.85`. The final policy action still comes from the deterministic policy engine. If AI is unavailable, malformed, stale, or outside consent scope, the engine continues with local deterministic rules and records an explanation such as `AI_SIGNAL_UNAVAILABLE`.

## Versioning And Assignment

`PolicyVersion` should be immutable:

```text
PolicyVersion
  id
  policyId
  versionNumber
  policyHash
  signingKeyId
  signature
  issuedAt
  expiresAt
  supersedesVersionId
  createdBy
```

`DevicePolicyAssignment` connects a device to a policy version:

```text
DevicePolicyAssignment
  id
  familyId
  childProfileId or ownerUserId
  deviceId
  surface
  policyId
  policyVersionId
  status: ACTIVE | PENDING | REVOKED | STALE
  assignedBy
  assignedAt
  expiresAt
```

Clients should reject unsigned policies, policies issued to another device when device binding is required, revoked assignments, expired assignments unless an offline grace period is explicitly allowed, and rollback to an older version unless the server has signed a rollback assignment.

## Sync State

Every client surface should track sync state locally:

```text
SyncState
  deviceId
  surface
  lastPolicyVersion
  lastPolicyHash
  lastSuccessfulSyncAt
  lastAttemptedSyncAt
  staleAfter
  offlineGraceUntil
  revokedAt
  errorCode
```

The current extension `SyncMetadata` is the browser-extension-specific first version of this concept.

## Server Persistence Plan

Use append-only migrations. Do not edit `V1__initial_keyword_rules.sql`.

Suggested sequence:

1. Add family, child profile, and device tables.
2. Add policy and policy version tables.
3. Add assignment and sync receipt tables.
4. Extend filter rules with governance metadata, expiration, and optional parent ownership.
5. Extend decision receipts with device, surface, policy version, model version, and privacy-safe category fields.
6. Add feedback and protection request tables.

Keep backend controllers scoped by authenticated user and family role. Frontend checks are convenience only and must not be authorization boundaries.

## Tests

Policy tests should cover:

- current keyword, phrase, account, domain, regex, topic, category, and sentiment behavior;
- `ALLOW` overriding local user rules in the same authority tier;
- parent-locked rules overriding child allow attempts;
- platform and surface scoping;
- expired rules;
- device assignment mismatch;
- stale policy and rollback rejection;
- malformed classification response;
- AI unavailable;
- network unavailable;
- deterministic tie-breaking by priority, confidence, and rule ID.


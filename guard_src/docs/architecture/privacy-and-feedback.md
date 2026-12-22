# Privacy And Feedback Architecture

AGuard should remain local-first as it expands across browser, Android, and iOS surfaces.

## Privacy Principles

- Evaluate protected content locally whenever the surface can do so.
- Do not send raw protected content to telemetry.
- Do not store raw user content unless there is an explicit, documented, consented product requirement.
- Cloud services should sync policies, assignments, device state, and privacy-safe decision metadata.
- AI classification is an optional signal source, not the final policy authority.
- Private messages, payment, banking, authentication, and other sensitive surfaces should be avoided or require explicit, surface-specific design.

## Local Evaluation

The following should be local by default:

- browser extension DOM extraction and rule matching;
- Android Share evaluation;
- Android keyboard checks;
- Android notification preview checks;
- Android accessibility visible-text checks;
- iOS Share checks;
- Safari-supported web rules;
- app/domain shield decisions on iOS.

The backend should not need raw content for these flows. It needs signed policy, device assignment, sync state, and privacy-safe receipts.

## Cloud Use

Cloud services are appropriate for:

- authentication and account recovery;
- family membership and role authorization;
- policy authoring and sync;
- signed policy version generation;
- device enrollment and revocation;
- privacy-safe decision aggregation;
- support and review requests;
- optional consented AI classification where product requirements justify it.

Remote AI classification must require clear consent, retention terms, provider disclosure, and exclusion rules for sensitive surfaces. AI output must be schema-validated and treated as an input signal only.

## Decision Telemetry

Privacy-safe decision telemetry should include:

```text
DecisionTelemetry
  decisionId
  familyId or ownerUserId
  childProfileId optional
  deviceId
  surface
  platform
  contentHash
  action
  matchedRuleIds
  matchedCategories
  explanationCode
  policyVersion
  policyHash
  source: LOCAL_RULE | LOCAL_MODEL | REMOTE_MODEL | CACHE
  classifierVersion optional
  modelVersion optional
  latencyMs
  decidedAt
  receivedAt
```

It must not include raw text, raw notification body, raw DOM snippets, screenshots, copied content, URLs with sensitive query parameters, access tokens, cookies, or full browser history.

## Feedback Model

Feedback should be linked to a decision or content hash, not raw content by default.

```text
Feedback
  id
  decisionId optional
  contentHash optional
  familyId or ownerUserId
  childProfileId optional
  deviceId optional
  platform
  surface
  action
  category
  policyVersion
  classifierVersion optional
  modelVersion optional
  feedbackType: INCORRECTLY_BLOCKED | INCORRECTLY_ALLOWED | TOO_STRICT | TOO_WEAK | HELPFUL | NOT_HELPFUL
  reasonCode
  userComment optional
  rawContentIncluded: false by default
  consentId optional
  createdAt
```

Optional comments should be treated as sensitive user-entered data. If the product later allows users to attach raw examples, the flow must require explicit consent, display retention terms, and mark the record for restricted access.

## Protection Requests

`ProtectionRequest` covers user reports, support requests, incorrectly blocked content, incorrectly allowed content, and locked-policy change requests.

```text
ProtectionRequest
  id
  type: USER_REPORT | SUPPORT_REQUEST | INCORRECTLY_BLOCKED | INCORRECTLY_ALLOWED | LOCKED_POLICY_CHANGE
  status: OPEN | IN_REVIEW | APPROVED | DENIED | CLOSED
  requesterUserId
  familyId optional
  childProfileId optional
  deviceId optional
  decisionId optional
  category optional
  action optional
  platform optional
  surface optional
  policyVersion optional
  reason
  privacySafeContext
  externalIntakeId optional
  createdAt
  updatedAt
```

The first implementation may route users to a Google Form for intake, but AGuard's internal model must not depend on Google Forms. A submitted form should become a `ProtectionRequest` with an `externalIntakeId`.

## Public And Private Boundary

Public documentation may describe:

- product capabilities;
- privacy principles;
- supported platforms;
- high-level protection behavior;
- user controls;
- local-first defaults;
- broad OS limitations.

Private documentation should keep these details internal:

- classifier architecture;
- model thresholds;
- routing strategy;
- provider strategy;
- personalization algorithms;
- evaluation datasets;
- future commercial roadmap;
- internal abuse-prevention mechanisms;
- proprietary scoring and decision logic.

Customer UI should not expose provider routing, thresholds, model internals, policy hashes, or proprietary decision logic.

## Product UX Information Architecture

Keep primary navigation simple.

Parent accounts:

- Protection
- Children
- Devices
- Activity
- Settings

Normal users:

- Protection
- Activity
- Settings

Implementation detail pages such as AI providers, billing internals, policy hashes, model versions, and raw sync diagnostics should stay out of the primary IA. They can exist as advanced, admin, or support surfaces when needed.

## Retention Defaults

Recommended defaults:

- raw protected content: not retained;
- local decision history: bounded and clearable;
- backend decision receipts: privacy-safe fields only, with retention configured by account type;
- policy versions: retained for audit and rollback protection;
- support requests: retained according to published support retention;
- raw evidence attachments: disabled by default and retained only with explicit consent.

## Tests

Privacy and feedback tests should cover:

- decision receipts reject raw content fields;
- telemetry redacts token, cookie, authorization, password, and API key fields;
- cloud AI is disabled without consent;
- feedback can be submitted without raw content;
- support requests can reference decision metadata without raw content;
- local-only mode continues when network is unavailable;
- sensitive surfaces are excluded;
- model/classifier failures produce safe explanation codes;
- exported user data excludes proprietary internal scoring details.


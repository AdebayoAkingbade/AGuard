# Production Security Readiness Review

This review is written from principal security, SRE, and QA perspectives. It is a living checklist, not a final certification.

## Current Risk Rating

Current public-launch posture:

```text
Private/unlisted beta: conditionally acceptable after auth, CORS, privacy, and reviewer flows are completed.
Full public launch: not ready yet.
```

## High-Severity Blockers

### Production Authentication

Status: implemented in code, pending provider configuration and live E2E verification.

The backend now supports JWT resource-server authentication when a JWT decoder is configured. Production must set:

```bash
AGUARD_DEV_PRINCIPAL_ENABLED=false
SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI=https://<issuer>
```

or:

```bash
SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI=https://<issuer>/.well-known/jwks.json
```

Remaining work:

- configure Auth0 applications and API audience;
- create reviewer test account;
- verify unauthorized API calls fail against production;
- verify refresh-token rotation and logout behavior with the live provider.

### Production CORS

Status: configured but requires deployment-specific values.

Production must set:

```bash
AGUARD_CORS_ALLOWED_ORIGINS=https://app.<domain>,chrome-extension://<published-extension-id>
```

The backend fails startup in production mode if CORS contains wildcard, localhost, loopback, or local-development extension origins.

### Policy Signing Keys

Status: implemented, pending production key provisioning.

Production must set:

```bash
AGUARD_POLICY_SIGNING_ACTIVE_KEY_ID=prod-<rotation-id>
AGUARD_POLICY_SIGNING_ACTIVE_PRIVATE_KEY_PKCS8_PEM=<PEM>
AGUARD_POLICY_SIGNING_ACTIVE_PUBLIC_KEY_X509_PEM=<PEM>
```

The backend signs device policy snapshots with backend-only P-256 ECDSA key material. Android verifies public keys only. Production startup fails if the server would use the local ephemeral development signing key.

Rotation requirements:

- create a new active signing key server-side;
- keep previous public verification keys available during the cache-expiration window;
- revoke compromised keys by removing them from verification material and forcing policy refresh;
- never embed private signing keys in mobile, web, browser extension, or CI artifacts.

### Broad Extension Permissions

Status: review risk.

The extension currently matches all HTTP and HTTPS pages. For a first beta, decide whether to:

- keep broad matches and provide strong disclosure; or
- narrow the initial public build to X and YouTube.

Narrowing permissions will likely make store review and user trust easier.

### Private Messages And Sensitive Surfaces

Status: denylist guard and unit tests added; still needs browser E2E verification.

Before public launch, test that the extension does not inspect or modify:

- direct messages;
- account settings pages;
- checkout/payment pages;
- banking or healthcare pages;
- password managers;
- identity verification flows.

If broad permissions stay, keep expanding denylist protections as new sensitive URL patterns are found.

## Medium-Severity Risks

### Raw Content Leakage

Risk:

Raw rendered social text must not appear in backend logs, analytics, crash reporting, or decision receipts in the local-rule default path.

Controls:

- decision receipts should contain hashes and metadata only;
- logging must avoid request bodies;
- telemetry must be privacy-safe by design;
- cloud analysis must remain off until disclosures and retention are complete.

### Account And Tenant Isolation

Risk:

Rules and decisions must never cross users.

Controls:

- every rule query must scope by authenticated user ID;
- backend authorization tests must cover create/list/update/delete across two users;
- API clients must not rely on frontend-only filtering.

### Family Device Trust

Risk:

Devices must not become trusted by sending arbitrary `familyId`, `childId`, or `deviceId` values.

Controls:

- parent-created enrollment challenges are short-lived and store only code hashes;
- device credentials are opaque, long-lived only by policy, and stored server-side as hashes;
- `/api/v1/device/policy` authenticates with the credential and derives device/family/child server-side;
- parent device removal requires step-up authorization;
- revoked and expired credentials are denied future sync.

### Extension Update And Selector Breakage

Risk:

Social platform markup changes can silently break filtering.

Controls:

- maintain platform selector tests;
- run weekly canary tests against supported platforms;
- keep remote selector updates declarative and signed if introduced;
- do not load remote executable JavaScript.

### Dependency And License Compliance

Risk:

Public release without dependency/license inventory creates legal and operational exposure.

Controls:

- generate SBOM;
- generate third-party notices;
- block unknown or non-commercial dependencies;
- document model and dataset rights separately.

## Required Security Tests

- unauthenticated API access fails for rule endpoints;
- invalid bearer token fails;
- expired bearer token fails;
- token for user A cannot access user B rules;
- CORS rejects unknown origins;
- CORS accepts production app origin;
- extension sync fails gracefully when unauthenticated;
- extension never sends raw post text in local-rule mode;
- deleting a rule removes it from next sync;
- pause state persists locally;
- restore does not remove user data or corrupt page state;
- backend rejects invalid rule types, invalid UUIDs, empty values, and duplicate enabled rules.
- modified signed policy payload is rejected;
- unknown signing key is rejected;
- policy rollback is rejected;
- replayed policy for another device is rejected;
- revoked, expired, and missing device credentials are rejected;
- missing, expired, and wrong-context parent step-up is rejected;
- activity aggregation uses category/action/device/platform/timestamp metadata only.

## Required SRE Tests

- backend health check;
- database migration from empty production database;
- database backup and restore drill;
- Redis outage behavior;
- backend restart behavior;
- API rate limiting plan;
- extension sync retry behavior;
- deploy rollback;
- log retention and access controls;
- incident contact path.

## Required QA Tests

- rule create/edit/delete;
- keyword, phrase, account, hashtag, and regex rules;
- block, blur, warn, show-less behavior;
- X search, home feed, profile page, and media-heavy posts;
- YouTube home/search/results if enabled;
- empty state;
- duplicate rule handling;
- long text and non-English text;
- mobile-width web dashboard;
- Chrome extension reload/update;
- browser restart;
- slow network;
- offline mode;
- accessibility keyboard path for popup and web dashboard.

## Go/No-Go Criteria

Private beta can start when:

- production auth and CORS are active;
- privacy policy draft is reviewed;
- extension can sync from production API;
- reviewer test path works end to end;
- at least the critical security tests pass.

Full public launch requires:

- legal review;
- dependency/license review;
- broader QA matrix;
- support process;
- monitoring and incident response;
- at least one beta cycle with real feedback.

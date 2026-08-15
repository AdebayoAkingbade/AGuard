# Public Launch Runbook

This runbook explains how to publish AGuard AI for public users. It is operational guidance, not legal advice.

## Current Release Status

AGuard AI is not ready to submit as a public Chrome Web Store item exactly as-is.

The extension engine works locally, but the production release still needs:

- a deployed HTTPS backend API;
- a deployed web settings app;
- real authentication instead of the development principal;
- production CORS values;
- a public privacy policy and terms;
- Chrome Web Store listing assets;
- private-message exclusion validation;
- a legal review of open-core licensing, privacy claims, and trademark language.

## Recommended First Public Path

Launch as a hosted SaaS-backed browser extension first.

```text
Chrome extension
  -> HTTPS API
  -> backend service
  -> managed Postgres
  -> managed Redis
  -> web settings app
```

This path lets users install the extension, manage rules through the web app, and sync rules through your cloud.

## Community-Only Path

A standalone community extension can be published later, but it needs local rule management inside the extension or options page before it is useful without your hosted backend.

Minimum standalone community features:

- create, edit, delete, import, and export local rules;
- no required cloud account;
- local-only privacy mode;
- clear on-device data handling disclosure;
- at least two maintained platform adapters;
- restore and filtered-history controls;
- self-hosting documentation for users who want sync.

## Production Infrastructure

Provision these production services:

- `web`: Next.js app, public HTTPS URL such as `https://app.aguard.ai`;
- `backend`: Spring Boot API, public HTTPS URL such as `https://api.aguard.ai`;
- `postgres`: managed production PostgreSQL;
- `redis`: managed production Redis;
- `ai-inference`: deploy only when cloud analysis is enabled;
- logs/metrics: privacy-safe operational telemetry only;
- secrets manager: database credentials, auth secrets, API keys.

Required backend environment changes:

```bash
AGUARD_DEV_PRINCIPAL_ENABLED=false
AGUARD_CORS_ALLOWED_ORIGINS=https://app.aguard.ai,chrome-extension://<published-extension-id>
SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI=https://<issuer>
SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_AUDIENCES=https://api.aguard.ai
DATABASE_URL=jdbc:postgresql://<prod-host>:5432/aguard
DATABASE_USERNAME=<prod-user>
DATABASE_PASSWORD=<prod-password>
```

Do not use the local Docker Compose passwords or `AGUARD_DEV_PRINCIPAL_ENABLED=true` in production.

## Build And Verify

Run the full workspace checks:

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm build
```

Build the Chrome extension against the production API and identity provider:

```bash
VITE_AGUARD_API_BASE_URL=https://api.aguard.ai \
VITE_AGUARD_AUTH_ISSUER=https://<tenant>.<region>.auth0.com/ \
VITE_AGUARD_AUTH_CLIENT_ID=<extension-client-id> \
VITE_AGUARD_AUTH_AUDIENCE=https://api.aguard.ai \
pnpm --filter @aguard/browser-extension build
```

Package the extension:

```bash
cd apps/browser-extension/dist
zip -r ../aguard-ai-chrome-0.1.0.zip .
```

Upload `apps/browser-extension/aguard-ai-chrome-0.1.0.zip` to the Chrome Developer Dashboard.

## Chrome Web Store Checklist

Before submission:

- register a Chrome Web Store developer account;
- verify publisher identity;
- prepare 128px extension icon and store graphics;
- prepare screenshots showing filtering, filtered drawer, settings, privacy mode, and restore;
- write a single-purpose description: privacy-first personal content filtering;
- provide test instructions for reviewers;
- fill privacy practices truthfully;
- link a public privacy policy;
- disclose local processing of website content and browsing activity;
- disclose whether rule sync, account data, or decision metadata is transmitted;
- use HTTPS for every production API endpoint;
- avoid unsupported claims such as medical, mental health, or safety guarantees.

Recommended first submission mode:

- submit as unlisted or limited testing first;
- use deferred publishing;
- test review-approved artifact with real users;
- then publish broadly.

## Browser Permission Notes

The extension currently uses broad content-script matches:

```text
http://*/*
https://*/*
```

That supports filtering across many platforms, but it increases privacy-review sensitivity. For the first public release, decide between:

- broad permissions with very clear in-product disclosure and consent; or
- narrower platform permissions, such as X and YouTube first.

Recommended first beta posture:

```text
Support X first, keep YouTube behind a tested adapter flag, and avoid claiming all-site filtering until sensitive-surface exclusions are proven.
```

The production API host permission is build-time configurable through `VITE_AGUARD_API_BASE_URL`.

## Detailed Release Documents

- [SaaS deployment runbook](/Users/akingbacrown/Desktop/personal/a_filter/docs/release/saas-deployment.md)
- [Production environment reference](/Users/akingbacrown/Desktop/personal/a_filter/docs/release/production-env-reference.md)
- [Chrome Web Store review package](/Users/akingbacrown/Desktop/personal/a_filter/docs/release/chrome-web-store-review.md)
- [Chrome Web Store listing assets](/Users/akingbacrown/Desktop/personal/a_filter/docs/release/store-listing-assets.md)
- [Production testing guide](/Users/akingbacrown/Desktop/personal/a_filter/docs/qa/production-testing-guide.md)
- [Public privacy policy draft](/Users/akingbacrown/Desktop/personal/a_filter/docs/privacy/public-privacy-policy-draft.md)
- [Production security readiness review](/Users/akingbacrown/Desktop/personal/a_filter/docs/security/production-readiness-review.md)
- [Private beta plan](/Users/akingbacrown/Desktop/personal/a_filter/docs/qa/private-beta-plan.md)
- [Open-core licensing architecture](/Users/akingbacrown/Desktop/personal/a_filter/docs/licensing/open-core-architecture.md)
- [Legal review packet](/Users/akingbacrown/Desktop/personal/a_filter/docs/legal/legal-review-packet.md)

## Release Gates

Do not publish until all gates pass:

- extension build passes;
- backend tests pass on Java 21;
- web production build passes;
- end-to-end tests cover sign up, rule creation, sync, filtering, restore, pause, delete, and logout;
- private-message and sensitive-surface exclusions are tested;
- privacy policy is reviewed;
- terms of service are reviewed;
- license matrix is reviewed;
- dependency license report is reviewed;
- security contact is public;
- support channel is ready.

## Post-Launch Operations

After launch:

- watch Chrome Web Store review feedback;
- monitor backend errors, latency, and sync failures;
- collect only privacy-safe telemetry;
- keep selector configs under active maintenance;
- publish changelogs;
- keep public security disclosure process visible;
- maintain a fast rollback path for extension updates and backend releases.

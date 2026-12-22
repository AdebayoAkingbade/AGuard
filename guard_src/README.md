# AGuard AI

AGuard AI is a privacy-first content filtering platform. The first vertical slice is a browser extension that syncs keyword rules, evaluates rendered content locally, applies block/blur/warn actions, supports undo, and records privacy-safe decisions locally.

## Workspace

```text
apps/web                 Next.js settings UI
apps/browser-extension   Manifest V3 extension
apps/android-share       Android Sharesheet protection surface
apps/admin               Reserved admin boundary
services/backend         Spring Boot modular monolith
services/ai-inference    FastAPI provider-neutral inference boundary
packages/domain          Shared rule and decision contracts
packages/api-client      Typed REST API client
packages/config          Environment validation helpers
packages/security        Security helpers
packages/telemetry       Structured logging helpers
packages/testing         Test fixtures/helpers
packages/ui              Shared design tokens
```

## Local Setup

```bash
pnpm install
docker compose up postgres redis
pnpm --filter @aguard/web dev
pnpm --filter @aguard/browser-extension build
```

Backend target runtime is Java 21:

```bash
cd services/backend
AGUARD_DEV_PRINCIPAL_ENABLED=true mvn spring-boot:run   # dev only; the default is now false
```

AI service target runtime is Python 3.11 or newer:

```bash
cd services/ai-inference
python -m pip install ".[dev]"
uvicorn app.main:app --reload
```

Android Share Protection setup is in [android-development.md](./docs/runbooks/android-development.md).

## First Vertical Slice

1. Create a keyword rule in the web app.
2. The backend validates and persists it with Flyway-managed schema.
3. The extension service worker syncs enabled rules from `/api/v1/extension/rules`.
4. The content script extracts visible content and evaluates rules locally.
5. Matching content is blocked, blurred, or warned with an undo control.
6. Decisions are stored locally with content hashes and explanation codes.

Architecture details are in [initial-architecture.md](./docs/architecture/initial-architecture.md).

## Public Release Planning

- [WhatsApp support and mobile limits](./docs/platforms/whatsapp.md)
- [Mobile social media support](./docs/platforms/mobile-social-media.md)
- [Android Share privacy flow](./docs/privacy/android-share-flow.md)
- [Public launch runbook](./docs/release/public-launch.md)
- [SaaS deployment runbook](./docs/release/saas-deployment.md)
- [Production environment reference](./docs/release/production-env-reference.md)
- [Chrome Web Store review package](./docs/release/chrome-web-store-review.md)
- [Chrome Web Store listing assets](./docs/release/store-listing-assets.md)
- [Public privacy policy draft](./docs/privacy/public-privacy-policy-draft.md)
- [Production security readiness review](./docs/security/production-readiness-review.md)
- [Private beta plan](./docs/qa/private-beta-plan.md)
- [Open-core licensing architecture](./docs/licensing/open-core-architecture.md)
- [Legal review packet](./docs/legal/legal-review-packet.md)

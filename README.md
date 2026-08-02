# AGuard AI

AGuard AI is a privacy-first content filtering platform. The first vertical slice is a browser extension that syncs keyword rules, evaluates rendered content locally, applies block/blur/warn actions, supports undo, and records privacy-safe decisions locally.

## Workspace

```text
apps/web                 Next.js settings UI
apps/browser-extension   Manifest V3 extension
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
mvn spring-boot:run
```

AI service target runtime is Python 3.11 or newer:

```bash
cd services/ai-inference
python -m pip install ".[dev]"
uvicorn app.main:app --reload
```

## First Vertical Slice

1. Create a keyword rule in the web app.
2. The backend validates and persists it with Flyway-managed schema.
3. The extension service worker syncs enabled rules from `/api/v1/extension/rules`.
4. The content script extracts visible content and evaluates rules locally.
5. Matching content is blocked, blurred, or warned with an undo control.
6. Decisions are stored locally with content hashes and explanation codes.

Architecture details are in [initial-architecture.md](/Users/akingbacrown/Desktop/personal/a_filter/docs/architecture/initial-architecture.md).

## Public Release Planning

- [Public launch runbook](/Users/akingbacrown/Desktop/personal/a_filter/docs/release/public-launch.md)
- [Open-core licensing architecture](/Users/akingbacrown/Desktop/personal/a_filter/docs/licensing/open-core-architecture.md)

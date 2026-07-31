# AGuard AI Initial Architecture

## 1. Product Assumptions

- The MVP is a privacy-first browser extension that filters rendered web content on supported sites.
- Native social media feeds cannot be modified unless a platform exposes an official, authorized integration.
- Local rule evaluation is the default path; cloud analysis is opt-in and only used when policy permits it.
- The backend starts as a modular monolith to keep operational complexity low while preserving extraction boundaries.
- Advanced AI, mobile, billing, and social media management are future phases behind explicit feature flags.

## 2. Technical Constraints

- The monorepo uses pnpm, Turborepo, TypeScript, Java/Spring Boot, Python/FastAPI, PostgreSQL, and Redis.
- Browser extension code targets Manifest V3 with minimal host permissions and no remote executable code.
- Extension content scripts treat page DOM and social content as untrusted input.
- The backend target runtime is Java 21, although local development can document toolchain gaps.
- No production migration may be edited after release; Flyway migrations are append-only.

## 3. Functional Requirements

- Users can create, list, update, and delete keyword filter rules.
- Rules support `BLOCK`, `BLUR`, `WARN`, `SHOW_LESS`, and `ALLOW` decisions.
- The extension can sync rules, detect matching rendered content, apply an action, undo it, and record a local decision.
- Rule matching supports normalization, case-insensitive keyword/phrase matching, hashtag normalization, and deterministic conflict handling.
- The architecture reserves domain contracts for topic detection, category filtering, smart learning, and future official social media management.

## 4. Non-Functional Requirements

- Local keyword decisions should target p95 under 10 ms per content item.
- Rule evaluation must be deterministic, testable, and explainable.
- Raw social content is not logged by default and is not sent remotely without user consent.
- APIs use validation, authorization boundaries, structured errors, audit trails, rate-limit hooks, and OpenTelemetry.
- The extension must degrade gracefully when sync, storage, or adapters fail.

## 5. C4 System Context

```mermaid
flowchart LR
  User[User] --> Extension[AGuard Browser Extension]
  User --> Web[AGuard Web Settings]
  Extension --> Browser[Supported Web Sites]
  Extension --> Backend[AGuard API]
  Web --> Backend
  Backend --> Postgres[(PostgreSQL)]
  Backend --> Redis[(Redis)]
  Backend --> AI[AI Inference Service]
  AI --> ModelProviders[Local or Cloud Model Providers]
  Backend --> Observability[Logs Metrics Traces]
```

## 6. C4 Container Diagram

```mermaid
flowchart TB
  subgraph Apps
    Web[Next.js Web App]
    Admin[Admin App Placeholder]
    Extension[Manifest V3 Extension]
  end
  subgraph Services
    Backend[Spring Boot Modular Monolith]
    AI[FastAPI AI Inference]
  end
  subgraph Packages
    Domain[Domain Contracts]
    Types[Shared Types]
    ApiClient[Typed API Client]
    Security[Security Helpers]
    Telemetry[Telemetry Helpers]
    Config[Config and Env Validation]
  end
  Web --> ApiClient
  Extension --> Domain
  Extension --> ApiClient
  ApiClient --> Backend
  Backend --> AI
  Backend --> DB[(PostgreSQL)]
  Backend --> Cache[(Redis)]
```

## 7. Domain Boundaries

- Identity and access: users, sessions, devices, roles, token/session policy.
- Preferences: filter profiles, platform preferences, privacy settings, trusted sources.
- Filter rules: keyword, phrase, hashtag, account, domain, regex, topic, category, and sentiment rules.
- Content analysis: fingerprints, classification requests, model/provider results, explanations.
- Decisioning: policy priority, conflict resolution, decision records, local cache semantics.
- Feedback and learning: feedback events, learned preferences, reversible/versioned user preferences.
- Audit and privacy: audit events, retention policy, export, deletion, consent versions.
- Future social management: isolated contracts for official integrations, workflow, content calendar, approval, and publishing.

## 8. MVP Service Decomposition

- `services/backend`: modular monolith for auth boundary, rule APIs, audit hooks, feature flags, and sync endpoints.
- `services/ai-inference`: provider-neutral FastAPI service with health and schema contracts only in Phase 0/1.
- `apps/browser-extension`: local-first decision engine, adapters, popup/options UI, storage, and DOM actions.
- `apps/web`: settings UI for rule management.
- `packages/*`: shared contracts, client, config, security, telemetry, UI, and test helpers.

## 9. Monorepo Structure

```text
apps/web
apps/browser-extension
apps/admin
services/backend
services/ai-inference
packages/ui
packages/domain
packages/types
packages/api-client
packages/config
packages/security
packages/telemetry
packages/testing
infrastructure
docs
```

## 10. Database ERD

```mermaid
erDiagram
  users ||--o{ filter_profiles : owns
  filter_profiles ||--o{ filter_rules : contains
  filter_profiles ||--o{ trusted_sources : trusts
  users ||--o{ user_feedback : submits
  users ||--o{ audit_events : generates
  filter_rules ||--o{ filter_decisions : matches
  content_fingerprints ||--o{ filter_decisions : evaluated_as

  users {
    uuid id PK
    text email UK
    text display_name
    timestamptz created_at
    timestamptz updated_at
    bigint version
  }
  filter_profiles {
    uuid id PK
    uuid user_id FK
    text name
    boolean active
    timestamptz created_at
    timestamptz updated_at
    bigint version
  }
  filter_rules {
    uuid id PK
    uuid profile_id FK
    text type
    text value
    text normalized_value
    text action
    numeric threshold
    int priority
    boolean enabled
    text[] platform_scope
    text[] language_scope
    timestamptz created_at
    timestamptz updated_at
    bigint version
  }
  filter_decisions {
    uuid id PK
    uuid user_id FK
    uuid profile_id FK
    text content_hash
    text platform
    text action
    text[] matched_rule_ids
    text explanation_code
    text source
    int latency_ms
    timestamptz decided_at
    timestamptz received_at
  }
```

## 11. API Contract

- `GET /api/v1/health`: service health.
- `GET /api/v1/filter-rules`: list the authenticated user's rules.
- `POST /api/v1/filter-rules`: create a rule with validated type, value, action, scopes, and threshold.
- `PATCH /api/v1/filter-rules/{id}`: update editable rule fields.
- `DELETE /api/v1/filter-rules/{id}`: delete a rule.
- `GET /api/v1/extension/rules`: extension sync endpoint returning enabled rules, profile version, and policy version.
- `POST /api/v1/content/decisions`: privacy-safe decision receipt endpoint that stores content hash, action, matched rule IDs, explanation code, source, platform, and latency without raw page text.

Errors follow RFC 9457 problem details with stable `code`, `traceId`, and field-level validation entries.

## 12. Browser Extension Architecture

- `service-worker`: sync rules, cache policy metadata, receive decision receipts.
- `content-script`: choose a platform adapter, observe feed mutations, batch visible nodes, extract content, evaluate rules, apply decisions, and re-scan safely when synced rules or pause state changes.
- `popup`: pause filtering, quick rule status, recent decisions, privacy status.
- `options`: manage profiles, keyword rules, categories, trusted sources, cloud analysis consent.
- `storage`: namespaced local storage for rules, decisions, undo history, profile version, and privacy settings.
- `adapters`: selectors isolated per platform, versioned selector configs, YouTube/X/GitHub-style registry selection, bounded queues, debouncing, cancellation, IntersectionObserver support, and GenericWebAdapter fallback.

## 13. AI Inference Architecture

- FastAPI exposes health and provider-neutral classification contracts.
- Providers implement a `ContentClassifier` protocol.
- Structured outputs are validated with Pydantic and never include arbitrary HTML, JavaScript, or instructions.
- Phase 1 uses rules-only mode. Remote AI is feature-flagged and requires explicit cloud-analysis consent.

## 14. Mobile Architecture

- Mobile is a companion app, not a global native-feed rewriting tool.
- React Native is the default for profile management, privacy settings, preference sync, share-to-AGuard analysis, and keyboard assistant.
- Protected-field detection disables the keyboard assistant for passwords and sensitive inputs.
- VPN/DNS filtering is limited to domain, tracker, or endpoint-level blocking without TLS interception.

## 15. Security Threat Model

- Spoofing: extension impersonation, stolen sessions, malicious OAuth callbacks.
- Tampering: selector configuration tampering, poisoned feedback, DOM poisoning, model output manipulation.
- Repudiation: missing audit trails for rule changes, admin actions, consent updates.
- Information disclosure: raw social content in logs, tokens in extension storage, accidental private-message processing.
- Denial of service: mutation storms, cache stampedes, expensive regex rules, inference overload.
- Elevation of privilege: frontend-only auth checks, extension message forgery, overly broad host permissions.

Primary controls: schema validation, least privilege, local-first processing, CSP, extension namespace isolation, rate limiting, audit logs, bounded queues, and strict model output schemas.

## 16. Privacy Data-Flow Analysis

```mermaid
flowchart LR
  Page[Rendered Page Content] --> LocalExtract[Local Extractor]
  LocalExtract --> Normalize[Normalize and Fingerprint]
  Normalize --> RuleEngine[Local Rule Engine]
  RuleEngine --> Decision[Local Decision]
  Decision --> DOM[DOM Action]
  Decision --> LocalLog[Local Decision Log]
  RuleEngine -. consent and minimization .-> Backend[Backend]
  Backend -. optional .-> AI[AI Inference]
```

- Raw content stays local for Phase 1 decisions.
- Decision receipts contain hashes, actions, explanation codes, latency, and rule IDs, not raw post text.
- Cloud analysis requires explicit user consent and excludes private messages and configured domains.
- Export/delete workflows are first-class backend boundaries in later phases.

## 17. Observability Plan

- Backend: OpenTelemetry traces, Micrometer metrics, JSON logs, correlation IDs, no raw content logs.
- Extension: local health counters for adapter errors, decision latency, cache hit rate, and sync status.
- AI service: request duration, provider latency, schema rejection rate, model version, and queue depth.
- Dashboards: backend health, extension health, classification quality, adapter reliability, account security, and cost.

## 18. Testing Strategy

- Shared TypeScript packages: Vitest unit tests for normalization, matching, conflict resolution, and API schemas.
- Extension: fixture-based DOM tests for adapters and actions.
- Backend: JUnit controller/service/repository tests with Testcontainers for PostgreSQL.
- AI service: pytest schema validation and adversarial prompt-injection fixture tests.
- E2E: Playwright for web settings and extension fixture flows.

## 19. CI/CD Plan

- Run format, lint, typecheck, unit tests, backend tests, AI tests, build, and artifact checks on pull requests.
- Generate SBOM and run dependency, secret, and container scans before release.
- Start with managed container deployment plus managed PostgreSQL and Redis; add Kubernetes when scaling or ownership demands justify it.

## 20. Phased Roadmap

- Phase 0: monorepo, standards, docs, Docker Compose, health endpoints, CI, telemetry foundation.
- Phase 1: browser extension MVP with keyword rules, sync, actions, undo, privacy controls.
- Phase 2: AI topic detection and optional remote classification.
- Phase 3: sentiment/category filtering and mode-specific thresholds.
- Phase 4: smart learning with inspectable/reversible preferences.
- Phase 5: mobile companion.
- Phase 6: official partner integrations.
- Phase 7: social media management agent through authorized APIs only.

## 21. Architecture Decision Records

- ADR 0001: Modular monolith and local-first extension filtering.
- ADR 0002: Provider-neutral AI classification contract.
- ADR 0003: Versioned platform selector adapters.
- ADR 0004: Managed container deployment before Kubernetes.

## 22. Initial Development Backlog

- Create workspace config, shared TypeScript config, linting, formatting, and dependency boundaries.
- Implement `FilterRule` domain contracts, normalization, keyword matcher, decision resolver, and tests.
- Implement Spring Boot rule persistence API and Flyway migration.
- Implement typed API client for rule CRUD and extension sync.
- Implement Next.js settings UI for keyword rules.
- Implement extension sync, GenericWebAdapter, DOM actions, undo, and local decision log.
- Add Docker Compose for PostgreSQL, Redis, backend, AI, web, and extension build support.
- Add CI checks and initial security/privacy documentation.

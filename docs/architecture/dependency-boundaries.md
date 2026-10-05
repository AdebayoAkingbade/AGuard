# Dependency Boundaries

## Allowed Direction

```text
apps/* -> packages/*
apps/android-share -> shared AGuard policy contract semantics; no imports from web or browser extension internals
services/backend -> backend domain/application/infrastructure modules
services/ai-inference -> app schemas/classifier providers
packages/api-client -> packages/domain
packages/types -> packages/domain
packages/testing -> packages/domain
packages/domain -> no internal package dependencies
```

## Rules

- UI code must call typed API clients, not raw service internals.
- Content scripts may use `@aguard/domain` for local evaluation and storage modules for persistence.
- Android Share Protection must not create a browser or generic content viewer; it is a Sharesheet decision surface that evaluates local policy and stores privacy-safe feedback.
- Backend controllers delegate to services and never expose JPA entities.
- AI provider code stays behind `ContentClassifier`.
- Shared packages must not import from apps or services.

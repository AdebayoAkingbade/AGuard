# Dependency Boundaries

## Allowed Direction

```text
apps/* -> packages/*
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
- Backend controllers delegate to services and never expose JPA entities.
- AI provider code stays behind `ContentClassifier`.
- Shared packages must not import from apps or services.

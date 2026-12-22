# ADR 0002: Provider-Neutral AI Classification Contract

## Status

Accepted

## Context

AGuard AI will need local, self-hosted, and cloud model providers over time. Hardcoding one provider into product logic would make privacy, cost, and enterprise deployment harder.

## Decision

Expose AI classification through a provider-neutral FastAPI service and keep provider-specific logic behind a `ContentClassifier` protocol.

## Consequences

- The browser extension and backend never call model providers directly.
- Classification outputs must pass strict schema validation before entering the decision pipeline.
- Phase 1 can run in rules-only mode while preserving the future integration boundary.

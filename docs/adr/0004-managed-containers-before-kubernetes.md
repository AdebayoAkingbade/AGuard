# ADR 0004: Managed Containers Before Kubernetes

## Status

Accepted

## Context

AGuard AI needs production-grade deployment practices, but the earliest MVP does not yet require the operational overhead of self-managed Kubernetes. The platform still needs a path to scale to managed PostgreSQL, Redis, observability, and separate runtime boundaries for web, backend, and AI inference.

## Decision

Use managed container hosting for the initial production environment, backed by managed PostgreSQL, managed Redis, managed secrets, object storage where needed, and a CDN for static assets. Defer Kubernetes, Helm, and multi-cluster operations until independent scaling, team ownership, tenancy, or reliability requirements justify the added complexity.

## Consequences

- The MVP can ship with fewer platform operations risks.
- Infrastructure remains container-compatible so Kubernetes migration stays possible.
- CI must still produce reproducible build artifacts, run scans, and publish signed images before production rollout.
- Runbooks must document promotion, rollback, secret rotation, and database migration procedures for each managed environment.

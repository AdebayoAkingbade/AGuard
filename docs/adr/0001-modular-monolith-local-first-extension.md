# ADR 0001: Modular Monolith and Local-First Extension Filtering

## Status

Accepted

## Context

AGuard AI needs strong domain boundaries, privacy-first behavior, and a quick MVP path. The product prompt identifies many future services, but also warns against premature microservices.

## Decision

Start with a Spring Boot modular monolith for backend APIs and a Manifest V3 browser extension that evaluates keyword rules locally before any remote analysis.

## Consequences

- The MVP can ship with fewer infrastructure moving parts.
- Domain modules must keep clean ports and adapters so high-scale or isolation-driven services can be extracted later.
- Remote AI classification remains optional, feature-flagged, and consent-gated.

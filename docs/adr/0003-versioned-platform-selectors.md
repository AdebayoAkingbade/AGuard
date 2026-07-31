# ADR 0003: Versioned Platform Selector Adapters

## Status

Accepted

## Context

The browser extension must filter rendered feeds without hardcoding selectors throughout the codebase. Social platforms change DOM structure often, and hostile or malformed selector updates can create reliability or security issues.

## Decision

Keep platform selectors in versioned configuration objects and route pages through a registry of selector-backed adapters. The shared selector adapter owns mutation observation, debouncing, deduplication, bounded queues, cancellation, and optional IntersectionObserver-based discovery.

## Consequences

- Platform-specific selectors are testable without live platform access.
- New adapters can be added without rewriting the content script.
- Remote selector configuration can be introduced later behind schema validation and signature checks.
- Selector breakage metrics can be attached at the adapter boundary.

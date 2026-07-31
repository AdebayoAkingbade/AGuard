# AGuard AI Threat Model

## Scope

This model covers the Phase 0 foundation and Phase 1 keyword-rule browser extension vertical slice.

## Key Threats

- Malicious page DOM attempts to poison extracted content or impersonate AGuard UI.
- Prompt-like social content attempts to influence future AI classification behavior.
- Remote selector configuration could be malformed or tampered with.
- Broad extension permissions could expose more browsing data than required.
- Rule values, tokens, or raw social content could leak through logs or telemetry.
- Mutation storms or expensive regex rules could degrade page performance.
- Frontend-only authorization could allow cross-user rule access.

## Controls

- AGuard-injected elements use stable `data-aguard-*` namespaces and Shadow DOM where practical.
- Content scripts treat all page content as untrusted text and avoid executing page-provided markup.
- Phase 1 does local matching only and records privacy-safe decisions without raw content.
- Backend APIs validate input, enforce ownership boundaries, and emit structured problem responses.
- Extension storage is namespaced and sync payloads are minimized.
- Platform selectors are isolated in versioned configs, and malformed selectors fail closed at the adapter boundary.
- Observers debounce, deduplicate, cap pending work, support cancellation, and avoid repeated whole-document rescans.
- Future AI outputs must be schema-validated and reject prompt-like or executable fields.

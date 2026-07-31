# AGuard AI Privacy Data Flow

## Phase 1 Local Filtering

```mermaid
flowchart LR
  RenderedContent[Rendered page text] --> ContentScript[Extension content script]
  ContentScript --> Normalize[Normalize and hash]
  Normalize --> LocalRules[Local rule engine]
  LocalRules --> DOMAction[Block blur warn allow]
  LocalRules --> LocalDecisionLog[Local decision log]
  LocalDecisionLog -. optional receipt .-> BackendReceipt[Backend decision receipt]
```

## Data Handling

- Raw rendered content is processed locally for keyword matching.
- Synced rules contain user-authored values, normalized values, action, priority, and scopes.
- Local decision logs store content hashes, rule IDs, action, explanation code, platform, and timestamp.
- Remote decision receipts store only content hash, platform, action, matched rule IDs, explanation code, source, latency, and timestamps. They must not include raw social content.
- Cloud analysis is disabled by default and requires explicit consent in a later phase.

## Retention Defaults

- Raw content: not retained in Phase 1.
- Content hashes: local retention up to 30 days by default.
- Decisions: local retention up to 30 days, exportable and clearable.
- Backend audit events: 1 year initially, with enterprise policy override.
- Telemetry: opt-out available, anonymous mode preferred, raw content excluded.

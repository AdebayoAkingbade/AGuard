# Data Classification

| Data                 | Classification | Phase 1 Handling                                          |
| -------------------- | -------------- | --------------------------------------------------------- |
| User-authored rules  | Confidential   | Stored in PostgreSQL and synced to extension storage      |
| Raw rendered content | Sensitive      | Processed locally, not retained                           |
| Content hashes       | Confidential   | Stored locally, optional backend receipt without raw text |
| Decision logs        | Confidential   | Local retention, privacy-safe fields only                 |
| Tokens and cookies   | Secret         | Never collected from third-party sites                    |
| Telemetry            | Internal       | Redacted, bounded, opt-out planned                        |

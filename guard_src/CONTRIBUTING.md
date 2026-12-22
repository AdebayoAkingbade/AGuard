# Contributing

## Standards

- Keep domain logic out of UI components and controllers.
- Prefer local-first filtering and privacy-safe telemetry.
- Add or update tests with behavioral changes.
- Do not log raw social content, tokens, cookies, or private-message text.
- Keep migrations append-only after release.

## Checks

```bash
pnpm format
pnpm lint
pnpm typecheck
pnpm test
```

Backend and AI service checks run from their service directories.

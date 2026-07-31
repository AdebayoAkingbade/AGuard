# Local Development Runbook

## Prerequisites

- Node.js 24 or newer
- pnpm 9 or newer
- Java 21 for the Spring Boot backend
- Python 3.11 or newer for the AI service
- Docker for PostgreSQL and Redis

## Common Commands

```bash
pnpm install
pnpm lint
pnpm typecheck
pnpm test
docker compose up postgres redis
```

The backend and AI service are scaffolded with production target versions. If local Java or Python versions are older than the target, install the target runtime before running service-specific commands.

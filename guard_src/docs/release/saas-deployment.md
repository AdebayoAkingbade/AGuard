# SaaS Deployment Runbook

This runbook describes the first hosted AGuard AI deployment. It is written for a private or unlisted beta before public launch.

## Target Architecture

```text
Chrome extension
  -> https://api.<domain>
  -> Spring Boot backend
  -> managed PostgreSQL
  -> managed Redis

Web app
  -> https://app.<domain>
  -> same backend API
```

The AI inference service is not required for the first local-rule beta because cloud analysis is off by default.

## Minimum Production Services

- DNS domain for the product.
- HTTPS web app URL.
- HTTPS backend API URL.
- Managed PostgreSQL database.
- Managed Redis instance.
- OIDC/JWT identity provider.
- Secrets manager or encrypted environment variables.
- Error and uptime monitoring.

## Backend Environment

Required:

```bash
PORT=8080
DATABASE_URL=jdbc:postgresql://<postgres-host>:5432/aguard
DATABASE_USERNAME=<postgres-user>
DATABASE_PASSWORD=<postgres-password>
AGUARD_DEV_PRINCIPAL_ENABLED=false
AGUARD_CORS_ALLOWED_ORIGINS=https://app.<domain>,chrome-extension://<published-extension-id>
SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI=https://<issuer>
SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_AUDIENCES=https://api.<domain>
```

Alternative to issuer URI:

```bash
SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI=https://<issuer>/.well-known/jwks.json
```

Optional JWT claim mapping:

```bash
AGUARD_JWT_USER_ID_CLAIM=aguard_user_id
AGUARD_JWT_EMAIL_CLAIM=email
AGUARD_JWT_DISPLAY_NAME_CLAIM=name
AGUARD_JWT_ROLES_CLAIM=roles
```

If `aguard_user_id` is not present, the backend derives a stable internal UUID from JWT issuer and subject.

Production startup intentionally fails when:

- dev principal auth is disabled and no JWT decoder is configured;
- CORS contains `*`, `localhost`, `127.0.0.1`, or `chrome-extension://local-development`.

## Web Environment

Required:

```bash
NEXT_PUBLIC_AGUARD_API_BASE_URL=https://api.<domain>
NEXT_PUBLIC_AGUARD_AUTH_ISSUER=https://<tenant>.<region>.auth0.com/
NEXT_PUBLIC_AGUARD_AUTH_CLIENT_ID=<auth0-web-client-id>
NEXT_PUBLIC_AGUARD_AUTH_AUDIENCE=https://api.<domain>
NEXT_PUBLIC_AGUARD_AUTH_REDIRECT_URI=https://app.<domain>/auth/callback
```

The web app uses Authorization Code with PKCE. In production, the dashboard blocks rule management until the user signs in.

## Extension Build

Build the extension against the production API:

```bash
VITE_AGUARD_API_BASE_URL=https://api.<domain> \
VITE_AGUARD_AUTH_ISSUER=https://<tenant>.<region>.auth0.com/ \
VITE_AGUARD_AUTH_CLIENT_ID=<auth0-extension-client-id> \
VITE_AGUARD_AUTH_AUDIENCE=https://api.<domain> \
pnpm --filter @aguard/browser-extension build
```

Package it:

```bash
cd apps/browser-extension/dist
zip -r ../aguard-ai-chrome-0.1.0.zip .
```

Upload the zip to the Chrome Web Store developer dashboard.

## Deployment Steps

1. Create production Postgres and Redis.
2. Build and deploy `services/backend` using `infrastructure/docker/backend.Dockerfile`.
3. Set backend environment variables.
4. Confirm `/actuator/health` returns healthy over HTTPS.
5. Configure the identity provider and JWT issuer/JWK URL.
6. Deploy `apps/web` using `infrastructure/docker/web.Dockerfile`.
7. Set the web API and Auth0 public env vars.
8. Configure CORS with the production web origin.
9. Build the extension with production API and Auth0 env vars.
10. After Chrome assigns the extension ID, add `chrome-extension://<id>` to backend CORS and the extension callback URL to Auth0.
11. Rebuild/redeploy backend with the final CORS value.
12. Submit the extension as private or unlisted beta.

## Smoke Test

Run these checks before inviting testers:

- unauthenticated API calls to `/api/v1/filter-rules` are rejected;
- authenticated web app can create a rule;
- authenticated web app can list/delete a rule;
- extension can sync rules from the production API;
- X feed content matching a rule is blocked;
- filtered drawer displays the blocked item;
- restore works;
- pause/resume works;
- API logs do not contain raw social post text;
- CORS rejects unknown origins.

See [production-env-reference.md](/Users/akingbacrown/Desktop/personal/a_filter/docs/release/production-env-reference.md) for exact env var sources.

## Rollback

Keep a rollback plan for both surfaces:

- backend: previous container image tag and database migration rollback assessment;
- web: previous deployment artifact;
- extension: Chrome Web Store staged rollout or previous version upload;
- configuration: previous environment-variable snapshot.

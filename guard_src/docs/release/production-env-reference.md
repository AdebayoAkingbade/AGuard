# Production Environment Reference

This file answers where each production value comes from. Use it together with the SaaS deployment runbook.

## Recommended Identity Provider

Use Auth0 for the first beta.

Reason:

- it supports Authorization Code with PKCE for public browser clients;
- it issues standard JWT access tokens Spring Security can validate;
- it has hosted login, email/password, social login, MFA, test users, and logout URLs without building auth yourself;
- it is easy to replace later because the app uses OIDC/OAuth concepts, not Auth0-only SDK calls.

For the first beta, create:

- one Auth0 API named `AGuard API`;
- one Auth0 SPA application named `AGuard Web`;
- one Auth0 SPA or Native public application named `AGuard Chrome Extension`.

Do not use a client secret in the web app or extension.

## Production Values To Collect

Create these before the first Chrome Web Store upload.

| Value                                                  | Where it comes from                                     | Used by                                            |
| ------------------------------------------------------ | ------------------------------------------------------- | -------------------------------------------------- |
| production web URL, for example `https://app.<domain>` | hosting provider and DNS                                | web env, backend CORS, Auth0 callbacks             |
| production API URL, for example `https://api.<domain>` | backend hosting provider and DNS                        | web env, extension build env, Auth0 audience       |
| Chrome extension ID                                    | Chrome Web Store Developer Dashboard after first upload | backend CORS, Auth0 extension callback/logout URLs |
| Auth issuer URL                                        | Auth0 tenant settings                                   | backend, web, extension                            |
| Auth API audience                                      | Auth0 API identifier                                    | backend, web, extension                            |
| Web client ID                                          | Auth0 `AGuard Web` app                                  | web env                                            |
| Extension client ID                                    | Auth0 `AGuard Chrome Extension` app                     | extension build env                                |
| Postgres host, database, username, password            | managed Postgres provider                               | backend env                                        |
| privacy policy URL                                     | public legal/marketing site                             | Chrome Web Store listing                           |
| support email or support URL                           | support inbox/helpdesk                                  | Chrome Web Store listing                           |

Current code does not require an OpenAI API key, Sentry DSN, PostHog key, Stripe key, Redis URL, or AI provider key for the first local-rule beta. Add those only after the matching feature is implemented and the privacy disclosures are updated.

## Example Production Domains

Pick and buy one real domain, then create DNS records:

```text
app.<your-domain> -> web deployment
api.<your-domain> -> backend deployment
www.<your-domain> -> public marketing/legal site, optional for beta
```

Example:

```text
https://app.aguard.example
https://api.aguard.example
```

The app cannot have final production env values until the domain and hosting provider are chosen.

## Backend Env Vars

### `DATABASE_URL`

Get this from the managed Postgres provider connection settings.

If the provider gives:

```text
postgresql://aguard_user:secret_password@db.example.com:5432/aguard?sslmode=require
```

Spring needs JDBC format:

```bash
DATABASE_URL=jdbc:postgresql://db.example.com:5432/aguard?sslmode=require
DATABASE_USERNAME=aguard_user
DATABASE_PASSWORD=secret_password
```

For local Docker Compose only:

```bash
DATABASE_URL=jdbc:postgresql://localhost:5432/aguard
DATABASE_USERNAME=aguard
DATABASE_PASSWORD=aguard
```

Never use the local Docker Compose password in production.

### `AGUARD_CORS_ALLOWED_ORIGINS`

This is the exact list of browser origins allowed to call the backend.

Production shape:

```bash
AGUARD_CORS_ALLOWED_ORIGINS=https://app.<your-domain>,chrome-extension://<extension-id>
```

Replace `https://app.<your-domain>` with your deployed web app origin, for example:

```bash
https://app.aguard.example
```

Replace `chrome-extension://<extension-id>` with the Chrome extension origin, for example:

```bash
chrome-extension://abcdefghijklmnopabcdefghijklmnop
```

How to get the extension ID:

- during local testing: open `chrome://extensions`, enable Developer mode, and copy the ID shown on the AGuard extension card;
- after Chrome Web Store upload: copy the item ID from the Developer Dashboard or from the listing URL.

If the extension ID changes between unpacked dev and Web Store builds, update backend CORS and rebuild/redeploy before testing the store artifact.

### `SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI`

Get this from Auth0 tenant settings.

Auth0 calls it the tenant domain or issuer. It usually looks like:

```bash
SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI=https://<tenant>.<region>.auth0.com/
```

Include the trailing slash if Auth0 displays it with one. The JWT `iss` claim must match exactly.

Recommended audience:

```bash
SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_AUDIENCES=https://api.<your-domain>
```

Set the same Auth0 API identifier/audience in the web and extension env vars.

### Backend Production Example

```bash
PORT=8080
DATABASE_URL=jdbc:postgresql://db.example.com:5432/aguard?sslmode=require
DATABASE_USERNAME=aguard_user
DATABASE_PASSWORD=<from-secret-manager>
AGUARD_DEV_PRINCIPAL_ENABLED=false
AGUARD_CORS_ALLOWED_ORIGINS=https://app.aguard.example,chrome-extension://abcdefghijklmnopabcdefghijklmnop
SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI=https://aguard.us.auth0.com/
SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_AUDIENCES=https://api.aguard.example
AGUARD_JWT_EMAIL_CLAIM=email
AGUARD_JWT_DISPLAY_NAME_CLAIM=name
```

## Web Env Vars

### `NEXT_PUBLIC_AGUARD_API_BASE_URL`

This is your public backend API base URL.

Use:

```bash
NEXT_PUBLIC_AGUARD_API_BASE_URL=https://api.<your-domain>
```

It does not come from Auth0. It comes from where you deploy the Spring backend.

### Web Auth Env

Get these from Auth0:

```bash
NEXT_PUBLIC_AGUARD_AUTH_ISSUER=https://<tenant>.<region>.auth0.com/
NEXT_PUBLIC_AGUARD_AUTH_CLIENT_ID=<Auth0 AGuard Web application client ID>
NEXT_PUBLIC_AGUARD_AUTH_AUDIENCE=https://api.<your-domain>
NEXT_PUBLIC_AGUARD_AUTH_SCOPE=openid profile email offline_access
NEXT_PUBLIC_AGUARD_AUTH_REDIRECT_URI=https://app.<your-domain>/auth/callback
```

In Auth0 `AGuard Web`, configure:

```text
Allowed Callback URLs: https://app.<your-domain>/auth/callback
Allowed Logout URLs: https://app.<your-domain>
Allowed Web Origins: https://app.<your-domain>
Allowed Origins (CORS): https://app.<your-domain>
Grant Types: Authorization Code, Refresh Token
```

## Extension Build Env Vars

### `VITE_AGUARD_API_BASE_URL`

This must be the same public backend API base URL:

```bash
VITE_AGUARD_API_BASE_URL=https://api.<your-domain>
```

The extension uses it at build time to know where to sync rules.

### Extension Auth Env

Get these from Auth0:

```bash
VITE_AGUARD_AUTH_ISSUER=https://<tenant>.<region>.auth0.com/
VITE_AGUARD_AUTH_CLIENT_ID=<Auth0 AGuard Chrome Extension application client ID>
VITE_AGUARD_AUTH_AUDIENCE=https://api.<your-domain>
VITE_AGUARD_AUTH_SCOPE=openid profile email offline_access
```

In Auth0 `AGuard Chrome Extension`, configure:

```text
Allowed Callback URLs: https://<extension-id>.chromiumapp.org/auth/callback
Allowed Logout URLs: https://<extension-id>.chromiumapp.org/auth/logout
Grant Types: Authorization Code, Refresh Token
```

The callback host is generated by Chrome from the extension ID. The extension code calls:

```text
chrome.identity.getRedirectURL("auth/callback")
```

## Production Build Commands

Web:

```bash
NEXT_PUBLIC_AGUARD_API_BASE_URL=https://api.<your-domain> \
NEXT_PUBLIC_AGUARD_AUTH_ISSUER=https://<tenant>.<region>.auth0.com/ \
NEXT_PUBLIC_AGUARD_AUTH_CLIENT_ID=<web-client-id> \
NEXT_PUBLIC_AGUARD_AUTH_AUDIENCE=https://api.<your-domain> \
NEXT_PUBLIC_AGUARD_AUTH_REDIRECT_URI=https://app.<your-domain>/auth/callback \
pnpm --filter @aguard/web build
```

Extension:

```bash
VITE_AGUARD_API_BASE_URL=https://api.<your-domain> \
VITE_AGUARD_AUTH_ISSUER=https://<tenant>.<region>.auth0.com/ \
VITE_AGUARD_AUTH_CLIENT_ID=<extension-client-id> \
VITE_AGUARD_AUTH_AUDIENCE=https://api.<your-domain> \
pnpm --filter @aguard/browser-extension build
```

## Reviewer Test Account

Create a normal Auth0 database user dedicated to review:

```text
reviewer+chrome@<your-domain>
```

Set a temporary strong password, add one starter rule after login, and include the credentials only inside the Chrome Web Store reviewer notes. Rotate or delete this account after review.

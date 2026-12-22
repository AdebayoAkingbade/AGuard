# Production Testing Guide

Use this as the launch gate before Chrome Web Store submission and before each public rollout.

## 1. Static Checks

Run these from the repo root:

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm build
```

Focused checks while developing:

```bash
pnpm --filter @aguard/browser-extension typecheck
pnpm --filter @aguard/browser-extension test
pnpm --filter @aguard/browser-extension build
pnpm --filter @aguard/web typecheck
pnpm --filter @aguard/web lint
pnpm --filter @aguard/web build
```

Do not submit if typecheck, tests, lint, or builds fail.

## 2. Backend Checks

Use a production-like Postgres database and `AGUARD_DEV_PRINCIPAL_ENABLED=false`.

Verify:

- `/actuator/health` returns healthy over HTTPS.
- unauthenticated calls to `/api/v1/filter-rules` are rejected.
- authenticated users can create, list, update, and delete their own rules.
- one user cannot read or delete another user's rules.
- CORS accepts only `https://app.<domain>` and `chrome-extension://<extension-id>`.
- API logs do not contain raw social feed text.
- database migrations run cleanly from an empty database.

## 3. Web App Checks

Test on Chrome stable with the production web URL.

Verify:

- sign in redirects through the configured OIDC provider and returns to `/auth/callback`;
- rule creation works for `KEYWORD`, `PHRASE`, `ACCOUNT`, and `DOMAIN`;
- duplicate rules show a clear error;
- deleting a rule removes it from the list;
- signed-out users cannot manage rules when production auth is enabled;
- mobile widths do not overlap text, buttons, or cards.

## 4. Extension Checks

Build the extension with production env vars, then load the `dist` folder unpacked before uploading the ZIP.

Verify:

- popup opens without console errors;
- sign in works through `chrome.identity`;
- Sync pulls the user's current rules;
- Pause stops filtering after refresh;
- Resume restarts filtering;
- options page syncs correctly;
- content script does not run on private-message, login, payment, checkout, or account-settings surfaces;
- extension storage contains rules and decision metadata only, not raw social post text.

## 5. End-To-End Flow

Use a seeded reviewer/test account.

1. Sign in to the web app.
2. Add `KEYWORD` rule `Carter Efe` with action `BLOCK`.
3. Open the extension popup and click Sync.
4. Visit a public supported feed page with matching content.
5. Confirm the post is replaced by an AGuard blocked card.
6. Open AGuard Shield and confirm the filtered item appears.
7. Restore the item.
8. Pause filtering from the popup and refresh the page.
9. Delete the rule in the web app.
10. Sync again and confirm the rule count updates.

## 6. Africa-First Device Matrix

Before public launch, test at least:

- Chrome stable on Windows laptop;
- Chrome stable on macOS laptop;
- Microsoft Edge desktop if you plan to support Chromium users outside Chrome;
- low-bandwidth network simulation;
- flaky network during sign in and rule sync;
- common screen widths from 360 px to 1440 px;
- English locale first, then add localized listing text when translation is ready.

Chrome extensions are desktop-first. Mobile Chrome does not support normal Chrome Web Store extensions, so do not market it as a mobile Chrome product.

## 7. Chrome Web Store Review Gate

Before upload:

- manifest name, version, icons, and description are final;
- `manifest.json` is at the ZIP root;
- extension version is higher than any prior upload;
- privacy policy URL is public and accessible;
- privacy practices match the implementation;
- reviewer account works;
- reviewer notes include exact test steps;
- screenshots use public/non-sensitive content;
- remote code declaration is accurate;
- permission justifications match manifest permissions.

## 8. Release Decision

Ship a private or unlisted beta when:

- all automated checks pass;
- E2E flow passes on production URLs;
- Chrome reviewer account is ready;
- privacy policy and terms have been reviewed;
- rollback steps are documented;
- monitoring and support inbox are live.

Move from unlisted to public after at least one real tester completes the E2E flow without help.

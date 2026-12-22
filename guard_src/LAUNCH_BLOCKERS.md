# AGuard AI: launch status (2026-12-20)

## Built and tested in this pass
- `packages/domain/src/commitment.ts`: date-range lock. Adults (SELF) pay a fee for early release; parent locks (PARENT) can only be changed by the parent. Strengthening is always allowed. Cross-device merge: strictest lock wins, unreceipted releases are ignored.
- `packages/domain/src/chat-guard.ts`: sexual-chat detector (either side, obfuscation-aware, health/education dampening) plus thread suspension until the lock end date, or 24h with no lock. Only a hashed thread key is stored.
- Extension: pause is refused while locked; the content script ignores a tampered pause flag; the lock lives in local + Chrome Sync storage; popup lock/release UI; opt-in "Chat guard" for WhatsApp Web with an overlay.
- Production extension build now refuses to ship pointing at localhost.
- Tests: domain 37, extension 13. Lint, typecheck and build are clean.

## Must fix before a public launch (honest list)
1. **Payment + server-enforced lock (blocks the paid-release promise).** No payment code exists. Need Stripe Checkout + webhook, backend endpoints to create a lock and release it only after a verified payment, and a signed lock the extension verifies (reuse the existing policy-signing in `services/backend`). Until then, uninstalling the extension or using another browser bypasses the lock. Do not market it as "cannot be undone".
2. **The AI is a stub.** `services/ai-inference` returns an empty result. Detection is a keyword heuristic: bypassable (other languages, slang, images) and it will misfire. Plug a real classifier in and feed `modelConfidence` into `assessSexualChat`.
3. **Parent control of a child's dashboard.** Backend primitives exist (families, child profiles, device assignments, lock state, step-up auth). The extension does not consume signed policy snapshots yet, and I did not verify the web dashboard flows end to end.
4. **Production config.** `AGUARD_DEV_PRINCIPAL_ENABLED` defaults to true, so set it to false. Configure the OIDC issuer and JWKS, policy signing keys and explicit CORS origins. Set `VITE_AGUARD_API_BASE_URL`. README and docs links point at a local Mac path.
5. **Store and legal.** Chrome Web Store review takes days and reading chat content gets extra scrutiny (disclosure, limited use). Reading other people's messages touches WhatsApp terms and privacy law (NDPA, GDPR, COPPA for minors). Charging an early-release fee needs clear terms and a refund policy. Get a lawyer to review.
6. **Unverified.** WhatsApp Web selectors are best-effort and untested against the live site. Android is untouched. Tested on Node 22 (repo wants 24). The Java backend was not built or run here.

## Realistic "today"
Ship an **unlisted** Chrome Web Store beta to about 20 trusted users with the lock labelled "accountability, not unbreakable", the chat guard off by default, and the payment flow as the next sprint.

## Update: design pass (2026-12-20, evening)
- New logo (shield + "A" with a node), dark design system, collapsible sidebar with account footer, responsive layouts (desktop sidebar, tablet icon rail, phone bottom bar).
- Dashboard rebuilt: stat cards, activity chart, category bars, device and child tables, first-run onboarding card.
- Removed fabricated fallback data ("Child 1", "12 blocked"). When the API is unreachable the dashboard now shows zeros and says the numbers are not live.
- Web app is an installable PWA (manifest + icons). This installs the dashboard only. It is not device-level protection.
- Backend `dev-principal-enabled` now defaults to false. docker-compose still sets it true for local dev.
- Extension icons regenerated from the new logo.
- Still open: payment, a real AI classifier, extension reading parent policies, native Windows/macOS/iOS agents, store review, legal.

## Update: payments + blocking (2026-12-20, night)
- **Site blocking** (new): social media, streaming and betting presets (Chrome network rules, redirect to a "blocked" page). Removing sites is refused while a lock is active.
- **Paystack billing service** (`services/billing`, TypeScript, 8 tests): server-side lock record, fee computed on the server, Paystack checkout, HMAC-SHA512 webhook verification, payment re-verified with Paystack (amount, currency, lock), idempotent release, ES256-signed status. Smoke-tested as a built server.
- **Extension**: creates locks on the server, pays through Paystack to release, and only accepts a release carrying a valid server signature. A hand-edited release is ignored (tested).
- The Java backend was not changed. The billing service is separate, so deploy it separately.
- Not tested against real Paystack (no keys here). Test with `sk_test_` first.
- See `docs/GO_LIVE.md` for the ordered steps.

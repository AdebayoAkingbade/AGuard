# Go-live checklist (AGuard AI)

Order matters. Steps 1-4 you can do this week. Steps 5-7 have waiting time you do not control.

## 1. Deploy the billing service (about 1 hour)
1. Host: Render, Railway or Fly.io with a **persistent disk** (SQLite file lives there). Node 22.13+ or 24.
2. Build: `corepack enable && pnpm install && pnpm --filter @aguard/domain build && pnpm --filter @aguard/billing build`
3. Start: `node services/billing/dist/main.js`
4. Generate keys: `node services/billing/scripts/gen-signing-key.mjs`. The private key goes in the server's env, the public key goes in the extension build. Back the private key up. If you lose it, every lock's proof breaks.
5. Set the env vars from `services/billing/.env.example`. Start with `sk_test_` keys.
6. Paystack dashboard, Settings, API Keys & Webhooks: set the webhook URL to `https://YOUR-HOST/v1/webhooks/paystack`.
7. Test: make a lock, click Release, pay with a Paystack test card, watch the lock release. Then switch to `sk_live_` (needs Paystack business verification).

## 2. Build and test the extension
```
VITE_AGUARD_API_BASE_URL=https://api.yourdomain.com \
VITE_AGUARD_BILLING_URL=https://billing.yourdomain.com \
VITE_AGUARD_BILLING_PUBLIC_KEY=<from step 1.4> \
pnpm --filter @aguard/browser-extension build
```
Load `apps/browser-extension/dist` in `chrome://extensions` (Developer mode), lock Instagram for 1 day, confirm it is redirected and Pause is refused. Then pay to release it using a test card.

## 3. Pages you must publish (Chrome Web Store and Paystack both need them)
Privacy policy, terms (including the release fee and your refund position), support email. `PRIVACY.md` is a starting point only.

## 4. Chrome Web Store
$5 developer fee, then upload the `dist` zip. Choose **Unlisted** for the beta. Describe the chat guard and the host permissions honestly. Expect days of review.

## 5. Android (the real product for addiction, because most scrolling happens in apps)
The repo has an Android module. Blocking apps needs an Accessibility Service or a VPN-based filter, and Google Play requires a policy declaration for both. New developer accounts also have testing requirements before production access, so check Google's current rules. Bind the lock to the same billing service: same `/v1/locks` API, the app stores `lockToken` and verifies the signed status.

## 6. Windows / macOS / iOS / tablets
Not started. Realistic order: Windows (hosts-file/DNS service plus tray app), macOS, then iOS (needs Apple's Screen Time / Network Extension entitlements and review). Until then, say plainly: "Chrome today, Android next."

## 7. Legal (before taking real money or any child's data)
A Nigerian lawyer should review: terms and refund wording for the release fee, NDPA data-protection obligations (including any registration duty), and the rules on children's data if the family dashboard is live. Not legal advice.

## Known limits to say out loud
- Uninstalling the extension or using another browser bypasses it. Android and desktop apps close that gap; the extension alone cannot.
- Changing the computer clock can confuse expiry offline. The server's signed status corrects it when online.
- Adult-site blocking needs DNS-level filtering (for example Cloudflare Family DNS) in addition to this extension. A small domain list cannot cover it.

# Chrome Web Store Review Package

Use this file as the working package for the first private, unlisted, and public submissions.

## Store Listing Draft

Name:

```text
AGuard AI
```

Short description:

```text
Privacy-first local content filtering for your social feeds.
```

Single purpose:

```text
AGuard AI lets users create personal filter rules and apply those rules locally to supported web feeds so matching content can be blocked, blurred, warned, restored, or reviewed.
```

Long description:

```text
AGuard AI is a personal content firewall. Add keyword, phrase, account, or category rules, sync them to the extension, and AGuard evaluates supported feeds locally in your browser. Matching posts can be blocked, blurred, warned, or restored from an in-page filtered-post drawer.

By default, raw social content stays on the device. Rule sync uses the hosted AGuard API, and local decision logs store privacy-safe metadata such as content hashes, rule IDs, action, platform, explanation code, and timestamp.
```

## Permission Justification

`storage`:

```text
Stores user rules, sync metadata, pause state, and local decision metadata on the device.
```

`alarms`:

```text
Periodically syncs enabled filter rules from the user's AGuard account.
```

`identity`:

```text
Lets the user sign in through the configured identity provider so the extension can sync only that user's rules.
```

Host permission for API:

```text
Allows the extension to sync rules with the user's AGuard account through the production API.
```

Content-script page access:

```text
Needed to inspect rendered feed items on supported websites and apply the user's local block, blur, warn, restore, and filtered-history controls.
```

## Privacy Practice Answers

These answers must match the final privacy policy and implementation.

Data used locally:

- website content rendered in supported feeds;
- page URL for platform/context detection;
- user-created filter rules;
- local decision metadata.

Data transmitted to AGuard-hosted services:

- account identity needed for login;
- user-created rules when cloud sync is enabled;
- privacy-safe decision receipts if enabled by product configuration;
- no raw social post text in the current local-rule default path.

Data not sold:

- AGuard AI must not sell user data.

Data not used for unrelated purposes:

- Do not use browsing activity, rules, or decision metadata for ads, credit, lending, or unrelated profiling.

## Reviewer Test Instructions

Use a dedicated test account and reset it before submission.

```text
Test account:
Email: <reviewer-test-email>
Password: <reviewer-test-password>

Backend/API:
https://api.<domain>

Web settings:
https://app.<domain>

Steps:
1. Open https://app.<domain> and sign in with the test account.
2. Add a Keyword rule with value "Carter Efe" and action "Block".
3. Confirm the rule appears under Active Rules.
4. Install the submitted extension build.
5. Open the extension popup, sign in if prompted, and click Sync.
6. Visit https://x.com/search?q=carter%20efe&src=typed_query&f=top.
7. Confirm matching posts are replaced with an AGuard blocked card.
8. Click View filtered in the AGuard Shield panel.
9. Confirm the filtered drawer displays the blocked post, explanation, and Restore control.
10. Click Restore and confirm the post is visible again.
11. Open the extension popup, click Pause, refresh the X page, and confirm filtering is paused.
12. Return to the web app and delete the rule.
```

Expected behavior:

- matching content is filtered locally;
- restore reveals the item;
- pausing disables filtering;
- raw social post text is not sent to the backend in the default local-rule path.

## Screenshot Checklist

Prepare screenshots for:

- web rule creation;
- active rules list;
- extension popup showing synced rule count;
- matching X content blocked by AGuard;
- AGuard Shield filtered drawer;
- restore action;
- privacy/local-first state.

Do not include private messages, personal data, minors, or sensitive real user content in store screenshots.

## Review Risks

- Broad `http://*/*` and `https://*/*` content-script matches require strong privacy justification.
- The product must not claim medical, mental-health, safety, or guaranteed harm-prevention outcomes.
- Any cloud analysis feature must be off by default until raw-content transmission is fully disclosed and reviewed.
- The extension must not bypass platform access controls or automate prohibited platform behavior.
- OAuth callback URLs must match the submitted extension ID exactly.

See [store-listing-assets.md](/Users/akingbacrown/Desktop/personal/a_filter/docs/release/store-listing-assets.md) for the asset and reviewer notes checklist.

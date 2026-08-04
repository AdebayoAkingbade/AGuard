# Chrome Web Store Listing Assets

Use this checklist for the private beta listing first, then polish for public launch.

## Required Assets

- 128 x 128 extension icon in `apps/browser-extension/public/icons/icon-128.png`;
- at least one 1280 x 800 or 640 x 400 screenshot;
- short description;
- detailed description;
- privacy policy URL;
- reviewer test instructions;
- category and language;
- permission justification;
- support contact.

## Recommended Screenshot Set

Create screenshots with a seeded reviewer account and non-private public content:

- web dashboard with one keyword rule;
- extension popup signed in with synced rules;
- X search result blocked by AGuard;
- AGuard Shield filtered drawer;
- restore flow;
- pause/resume state;
- privacy/local-first status.

## Visual Direction

AGuard should look calmer and more trustworthy than a novelty blocker:

- use the green shield mark as the recognizable first signal;
- keep the blocked-card UI compact and readable inside feeds;
- show clear actions: Restore, View filtered, Pause, Sync;
- avoid dramatic harm-prevention language;
- avoid screenshots with real private data.

## Reviewer Notes Template

```text
AGuard AI is a personal content-filtering extension. It lets the user create rules in the web dashboard, sync those rules to the extension, and locally filter matching feed posts.

Reviewer test account:
Email: reviewer+chrome@<your-domain>
Password: <temporary-password>

Test steps:
1. Open https://app.<your-domain>.
2. Sign in with the reviewer account.
3. Add Keyword rule "Carter Efe" with action "Block".
4. Install the extension.
5. Open the extension popup, sign in if prompted, then click Sync.
6. Visit https://x.com/search?q=carter%20efe&src=typed_query&f=top.
7. Confirm matching public posts are replaced with AGuard blocked cards.
8. Open AGuard Shield, view filtered posts, restore one item, then pause filtering from the popup.

Privacy note:
In the default local-rule mode, visible feed text is evaluated locally in the browser. The hosted API stores user-created rules for sync. Raw social post text is not sent to AGuard servers for classification.
```

## Asset Storage

Keep final assets under:

```text
docs/release/store-assets/
```

Do not put reviewer passwords in the repo.

The extension icon source is `apps/browser-extension/public/icons/icon.svg`. Regenerate PNG sizes after icon changes.

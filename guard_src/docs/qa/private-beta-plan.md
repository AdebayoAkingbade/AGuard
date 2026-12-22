# Private Beta Plan

This plan is for the first AGuard AI beta before broad public launch.

## Goal

Prove that real users can:

- install the extension;
- sign in;
- create rules;
- sync rules;
- filter supported feeds;
- restore filtered content;
- pause filtering;
- understand privacy behavior;
- report issues.

## Recommended Beta Size

Ideal:

```text
10-20 testers
```

Minimum credible beta:

```text
3-5 careful testers
```

Founder-led fallback:

```text
1-2 humans plus structured multi-persona testing
```

Do not skip beta entirely. If there are fewer than 5 people, increase structure and repetition.

## If You Have Fewer Than 5 Testers

Use this solution:

1. Create at least three test personas:
   - privacy-first individual;
   - creator who wants to avoid distracting topics;
   - parent/admin-style user managing strict rules.
2. Create separate accounts for each persona.
3. Test on at least two Chrome profiles.
4. Test on at least two machines if available.
5. Test with a fresh browser profile that has no developer tools, cookies, or local data.
6. Ask one technical friend to try only the install and sync flow.
7. Ask one non-technical person to try the rule creation and filtering flow while you watch silently.
8. Use an unlisted Chrome Web Store item for the beta, not public listing.
9. Keep a bug log and repeat the same script after every fix.
10. Delay public launch until installation, sync, filtering, restore, and privacy comprehension are boringly reliable.

If you still have only yourself, do a solo beta with:

- clean Chrome profile;
- personal Chrome profile;
- incognito-disabled verification;
- slow network simulation;
- backend restart during sync;
- extension reload during page filtering;
- rule deletion during active browsing;
- browser restart;
- production-like account creation and logout.

## Beta Cohorts

### Technical Reviewers

Focus:

- install;
- console errors;
- permissions;
- privacy claims;
- broken selectors;
- reproducible bugs.

### Non-Technical Users

Focus:

- whether the product makes sense;
- whether they can add a rule without coaching;
- whether the extension behavior feels trustworthy;
- whether the restore controls are obvious.

### Adversarial Testers

Focus:

- rule bypass;
- weird text;
- unicode;
- long pages;
- private surfaces;
- malicious pages;
- auth and CORS abuse.

## Beta Script

For each tester:

1. Install the extension from the private or unlisted Chrome Web Store listing.
2. Open the web app.
3. Sign in.
4. Add rule `Carter Efe` as `Keyword` and `Block`.
5. Open the extension popup.
6. Sync.
7. Visit X search for `carter efe`.
8. Confirm content is blocked.
9. Open AGuard Shield.
10. Restore one item.
11. Pause filtering.
12. Refresh the page.
13. Resume filtering.
14. Delete the rule.
15. Confirm it stops filtering after sync.

Ask testers:

- What confused you?
- Did any page feel broken?
- Did the privacy explanation make sense?
- Did you trust the extension permissions?
- What would stop you from using this daily?

## Bug Severity

Critical:

- raw content leaks to backend;
- auth bypass;
- cross-user rule access;
- private messages filtered or inspected;
- extension breaks major page functionality;
- install or sync fails for most testers.

High:

- common feed content not filtered;
- restore does not work;
- pause does not work;
- repeated Chrome extension errors;
- privacy copy contradicts behavior.

Medium:

- confusing UI;
- bad empty states;
- duplicate rules;
- inconsistent selector behavior.

Low:

- cosmetic polish;
- copy improvements;
- non-blocking layout issues.

## Exit Criteria

Private beta is successful when:

- critical bugs are zero;
- high bugs are zero or have explicit mitigation;
- at least three end-to-end runs pass from fresh install to restore;
- at least one non-technical tester can complete the flow without coaching;
- privacy questions are answerable from the product and policy;
- Chrome reviewer test instructions are proven with a fresh account.

# Legal Review Packet

This is a legal-review preparation packet, not legal advice and not a substitute for counsel.

## Documents Counsel Should Review

- public privacy policy;
- terms of service;
- open-core and commercial license plan;
- Chrome Web Store listing language;
- data retention policy;
- security disclosure policy;
- cookie policy if the web app uses cookies, analytics, or payment tools;
- trademark use for `AGuard AI`;
- third-party dependency and license inventory;
- AI/provider terms before cloud analysis is enabled.

## Implementation Claims To Verify

Privacy claims must match implementation:

- raw social post text is processed locally by default;
- raw social post text is not sent to the backend in local-rule mode;
- rules sync to the hosted API only for authenticated users;
- local decision metadata is stored in the extension;
- no user data is sold;
- no data is used for ads, creditworthiness, lending, or unrelated profiling;
- cloud analysis is off by default.

## Chrome Web Store Risk Notes

- broad host permissions require a clear single purpose and privacy disclosure;
- screenshots must not expose private messages, minors, payment data, or third-party private content;
- the listing must avoid medical, mental-health, safety, or guaranteed-harm-prevention claims;
- reviewer credentials should be temporary and scoped to test data.

## Beta Release Legal Gate

Before private or unlisted beta:

- privacy policy draft reviewed;
- terms draft reviewed;
- data processing inventory complete;
- security contact is valid;
- deletion/export limitations disclosed;
- payment/subscription terms omitted unless payments are live.

## Public Release Legal Gate

Before public listing:

- counsel signs off on privacy policy and terms;
- license model is finalized;
- dependency/license inventory is accepted;
- support and abuse-reporting contacts are public;
- data retention periods are published;
- account deletion process is ready or clearly disclosed.

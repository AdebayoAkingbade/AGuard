# AGuard AI Privacy Policy Draft

This is a product/legal draft for review. Do not publish it without legal review and implementation verification.

## Summary

AGuard AI helps users filter content they choose not to see. The browser extension evaluates user-defined rules locally by default. In the default local-rule path, raw rendered social content is not sent to AGuard servers for classification.

## Information We Process

### Account Information

When users create an AGuard account, AGuard may process:

- email address;
- display name;
- authentication identifiers from the identity provider;
- subscription or plan status when commercial plans are enabled.

### User Rules

AGuard may process rules created by the user, such as:

- keywords;
- phrases;
- account names;
- hashtags;
- categories;
- selected actions such as block, blur, warn, or show less.

If cloud sync is enabled, these rules are stored in the AGuard backend so the browser extension can sync them across sessions and devices.

### Website Content

The browser extension reads visible content on supported websites to decide whether the user's rules match. This processing happens locally in the browser by default.

In the current local-rule mode:

- raw social post text is processed in the browser;
- raw social post text is not sent to AGuard servers for classification;
- matching content can be blocked, blurred, warned, restored, or shown in the local filtered drawer.

### Local Decision Metadata

The extension may store privacy-safe local decision metadata, such as:

- content hash;
- platform;
- action taken;
- matched rule IDs;
- explanation code;
- timestamp;
- local processing latency.

Decision metadata is used to power local product behavior, troubleshooting, and privacy-safe sync features.

## How We Use Information

AGuard uses information to:

- provide content filtering selected by the user;
- sync user rules when cloud sync is enabled;
- maintain account access;
- diagnose product issues;
- protect service reliability and prevent abuse;
- improve supported platform compatibility without collecting raw content by default.

AGuard must not sell user data.

AGuard must not use browsing activity, rules, or decision metadata for unrelated advertising, creditworthiness, lending, or unrelated profiling.

## Cloud Analysis

Cloud analysis is off by default in the current product. If future premium cloud classification is enabled, AGuard must clearly disclose:

- what content is sent;
- why it is sent;
- retention period;
- model or service provider;
- user controls;
- opt-out or local-only behavior.

## Local-Only Mode

AGuard should preserve local filtering functionality even when commercial or cloud services are unavailable. Local-only mode should not require a paid license server.

## Data Retention

Recommended retention defaults:

- account records: retained while the account exists;
- user rules: retained until deleted by the user;
- local extension decision metadata: bounded local history;
- server logs: short operational retention with no raw social post text;
- deleted user data: removed or anonymized according to published retention windows.

Final retention periods require legal and operational review.

## Security

AGuard should protect data with:

- HTTPS for all hosted services;
- bearer-token authentication;
- least-privilege backend access;
- managed database credentials;
- restricted CORS;
- privacy-safe logs;
- vulnerability disclosure process.

## User Controls

Users should be able to:

- create, edit, and delete rules;
- pause filtering;
- restore filtered content;
- clear local extension data;
- delete account data when account deletion is implemented;
- choose local-only behavior where supported.

## Contact

Privacy contact:

```text
<privacy@yourdomain>
```

Security contact:

```text
<security@yourdomain>
```

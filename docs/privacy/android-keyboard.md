# Android Keyboard Privacy

AGuard Keyboard is an optional Android input method for local protection checks in user-initiated text entry contexts such as searches and queries.

## Plain-Language Promise

AGuard does not record everything you type.

## What The Keyboard Does

- Evaluates the current typed query locally against the active AGuard protection policy.
- Shows a lightweight warning when typed text appears to match protected content.
- Blocks continuation for locked child protection when the assigned local policy requires it.
- Uses the last valid local policy while offline.
- Excludes sensitive fields when Android input metadata or field labels indicate password, OTP, authentication, or payment entry.

## What The Keyboard Does Not Do

- It does not transmit typed text to AGuard servers by default.
- It does not log raw typed text.
- It does not store typed text after evaluation.
- It does not build typing histories.
- It does not store passwords, authentication codes, payment card details, or private conversations.
- It does not run expensive AI inference on every keystroke.
- It does not replace the user's preferred keyboard features such as autocomplete or predictive writing.

## Processing Model

```text
typed query
  -> sensitive-field check
  -> local debounce
  -> local normalization
  -> local policy engine
  -> ALLOW / WARN / BLOCK
```

Telemetry, when enabled later, must only use privacy-safe metadata such as action, content hash, surface, and policy version. Raw input must not be sent automatically.

## Sensitive Field Handling

AGuard excludes fields that look like:

- passwords;
- PINs and passcodes;
- OTP and verification codes;
- payment card numbers;
- CVV/CVC fields;
- authentication fields.

Android metadata is not always complete. When AGuard cannot confidently treat a field as ordinary query text, the implementation should prefer not processing it.


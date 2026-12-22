# WhatsApp Support

AGuard supports WhatsApp through two platform scopes:

- `WHATSAPP_WEB`: filtered by the browser extension on `https://web.whatsapp.com`.
- `WHATSAPP_MOBILE`: reserved for a native mobile companion that evaluates WhatsApp notification or screen text locally.

For the full Android/iOS social media capability matrix, see [mobile-social-media.md](/Users/akingbacrown/Desktop/personal/a_filter/docs/platforms/mobile-social-media.md).

## Use It On WhatsApp Web

1. Run the backend and web settings app.
2. Open the web settings app and create a rule.
3. Set `Type` to `Keyword` or `Phrase`.
4. Set `Value` to the text you do not want to see, such as `porn`.
5. Set `Action` to `Block`, `Blur`, or `Warn`.
6. Set `Platform` to `WhatsApp` to cover both web and future mobile clients, or `WhatsApp Web` for only the browser extension.
7. Save the rule.
8. Open the AGuard browser extension popup and click `Sync`.
9. Visit `https://web.whatsapp.com`. New visible messages matching the rule are filtered locally.

## Mobile WhatsApp

Browser extensions cannot run inside the WhatsApp mobile app, so mobile support requires a native app component.

The shared rule model and backend now accept the `WHATSAPP_MOBILE` platform scope. A native mobile client should sync those same rules and evaluate message text on-device.

Recommended Android path:

- Use a notification listener to filter WhatsApp notifications before they are shown.
- Use an accessibility service only when the user explicitly enables in-app WhatsApp filtering.
- Keep raw WhatsApp text on the device; sync only rules, metadata, and privacy-safe decision receipts.
- Make the permission screens explicit, because Android notification and accessibility access are sensitive permissions.

Important mobile limits:

- Android notification filtering depends on WhatsApp message previews being visible in notifications.
- Android in-app filtering can hide or overlay matching message text, but it cannot delete messages from WhatsApp.
- iOS does not allow a third-party app to inspect and content-filter another app's WhatsApp messages.

## Platform References

- Android notification filtering should use `NotificationListenerService`: https://developer.android.com/reference/android/service/notification/NotificationListenerService
- Android in-app UI inspection requires `AccessibilityService`: https://developer.android.com/reference/android/accessibilityservice/AccessibilityService
- Google Play treats accessibility access as a sensitive capability: https://support.google.com/googleplay/android-developer/answer/10964491
- iOS notification service extensions can only modify remote notifications delivered to the app that owns the extension: https://developer.apple.com/documentation/usernotifications/unnotificationserviceextension

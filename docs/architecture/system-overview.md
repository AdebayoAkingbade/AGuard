# System Overview

AGuard AI starts as a local-first browser content firewall with a web settings UI and a modular backend for persisted preferences. Advanced AI classification, native mobile companion features, and social media management are isolated future phases.

WhatsApp Web is supported by the browser extension through the selector adapter layer. Mobile social platforms are represented in the shared platform model so native mobile companions can sync and evaluate the same rules on-device where the operating system allows it.

Android mobile enforcement is modeled for notification filtering and accessibility overlays. iOS mobile enforcement is modeled for Safari/mobile web filtering and app/domain shielding, because iOS does not allow third-party apps to inspect another app's feed or message text.

The full initial architecture is captured in [initial-architecture.md](/Users/akingbacrown/Desktop/personal/a_filter/docs/architecture/initial-architecture.md).

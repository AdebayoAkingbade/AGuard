package ai.aguard.android.share.core

enum class AccessibilityDecisionReason {
  ALLOWED,
  UNSUPPORTED_PACKAGE,
  EMPTY_CONTENT,
  DEBOUNCED,
  POLICY_UNAVAILABLE,
  POLICY_MATCH,
}

data class ProtectedApp(
  val packageName: String,
  val platform: String,
  val displayName: String,
)

object ProtectedAppCatalog {
  val defaultApps: List<ProtectedApp> = listOf(
    ProtectedApp("com.google.android.youtube", "YOUTUBE_MOBILE", "YouTube"),
    ProtectedApp("com.zhiliaoapp.musically", "TIKTOK_MOBILE", "TikTok"),
    ProtectedApp("com.instagram.android", "INSTAGRAM_MOBILE", "Instagram"),
    ProtectedApp("com.facebook.katana", "FACEBOOK_MOBILE", "Facebook"),
    ProtectedApp("com.whatsapp", "WHATSAPP_MOBILE", "WhatsApp"),
  )
}

data class AccessibilityNodeSnapshot(
  val text: String?,
  val visibleToUser: Boolean = true,
  val children: List<AccessibilityNodeSnapshot> = emptyList(),
)

data class AccessibilityWindowSnapshot(
  val packageName: String?,
  val eventType: Int,
  val root: AccessibilityNodeSnapshot?,
  val nowEpochMillis: Long,
)

data class ExtractedVisibleContent(
  val packageName: String,
  val platform: String,
  val text: String,
  val contentHash: String,
  val truncated: Boolean,
)

data class AccessibilityProtectionResult(
  val action: FilterAction,
  val title: String?,
  val message: String?,
  val showContinue: Boolean,
  val shouldShowOverlay: Boolean,
  val evaluated: Boolean,
  val reason: AccessibilityDecisionReason,
  val contentHash: String? = null,
)


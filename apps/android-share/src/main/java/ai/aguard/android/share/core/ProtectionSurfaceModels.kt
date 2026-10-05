package ai.aguard.android.share.core

enum class ProtectionSurface {
  ANDROID_SHARE,
  ANDROID_KEYBOARD,
  ANDROID_ACCESSIBILITY,
}

data class ProtectionTelemetryEvent(
  val surface: ProtectionSurface,
  val action: FilterAction,
  val contentHash: String,
  val policyVersion: String,
  val createdAtEpochMillis: Long,
)

interface ProtectionTelemetrySink {
  fun record(event: ProtectionTelemetryEvent)
}

object NoopProtectionTelemetrySink : ProtectionTelemetrySink {
  override fun record(event: ProtectionTelemetryEvent) = Unit
}


package ai.aguard.android.share.core

data class AiClassificationResult(
  val available: Boolean,
  val signals: ClassificationSignals? = null,
  val remoteAnalysisPerformed: Boolean = false,
)

interface AiClassifier {
  fun classify(payload: SharePayload, policy: ProtectionPolicy): AiClassificationResult
}

object AiUnavailableClassifier : AiClassifier {
  override fun classify(payload: SharePayload, policy: ProtectionPolicy): AiClassificationResult {
    return AiClassificationResult(available = false)
  }
}


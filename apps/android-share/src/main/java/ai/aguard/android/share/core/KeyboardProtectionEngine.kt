package ai.aguard.android.share.core

class KeyboardProtectionEngine(
  private val policyRepository: PolicyRepository,
  private val protectionEngine: ProtectionEngine = ProtectionEngine(),
  private val telemetrySink: ProtectionTelemetrySink = NoopProtectionTelemetrySink,
  private val debounceMillis: Long = 250,
) {
  private var lastEvaluationAtEpochMillis: Long = Long.MIN_VALUE
  private var lastFingerprint: String? = null
  private var lastResult: KeyboardProtectionResult? = null
  private var retainedRawTextForTests: String? = null

  fun evaluate(snapshot: KeyboardInputSnapshot): KeyboardProtectionResult {
    retainedRawTextForTests = null
    val text = snapshot.text.trim()
    if (text.isEmpty()) {
      return KeyboardProtectionResult(
        action = FilterAction.ALLOW,
        title = null,
        message = null,
        showContinue = false,
        evaluated = false,
        reason = KeyboardDecisionReason.EMPTY_TEXT,
      )
    }

    if (SensitiveInputDetector.isSensitive(snapshot.metadata)) {
      clearCachedDecisionForSafety()
      return KeyboardProtectionResult(
        action = FilterAction.ALLOW,
        title = null,
        message = null,
        showContinue = false,
        evaluated = false,
        reason = KeyboardDecisionReason.SENSITIVE_FIELD_EXCLUDED,
      )
    }

    val normalizedText = TextNormalizer.normalize(text)
    val fingerprint = TextNormalizer.stableContentFingerprint(normalizedText)
    val cachedResult = lastResult
    if (
      cachedResult != null &&
      fingerprint == lastFingerprint &&
      snapshot.nowEpochMillis - lastEvaluationAtEpochMillis < debounceMillis
    ) {
      return cachedResult.copy(evaluated = false, reason = KeyboardDecisionReason.DEBOUNCED)
    }

    val policyLoad = policyRepository.loadActivePolicy()
    val policy = policyLoad.policy ?: return KeyboardProtectionResult(
      action = FilterAction.WARN,
      title = "AGuard protection is not ready",
      message = policyLoad.state.userMessage,
      showContinue = true,
      evaluated = true,
      reason = KeyboardDecisionReason.POLICY_UNAVAILABLE,
      contentHash = fingerprint,
    )

    val decision = protectionEngine.evaluate(
      payload = SharePayload(
        id = "keyboard:$fingerprint",
        text = text,
        mimeType = ShareIntentContract.MIME_TEXT_PLAIN,
        sourcePackage = snapshot.metadata.packageName,
        contentHash = fingerprint,
      ),
      policy = policy,
      nowEpochMillis = snapshot.nowEpochMillis,
      platform = "ANDROID_KEYBOARD",
    )

    val result = toKeyboardResult(decision, policy)
    telemetrySink.record(
      ProtectionTelemetryEvent(
        surface = ProtectionSurface.ANDROID_KEYBOARD,
        action = result.action,
        contentHash = fingerprint,
        policyVersion = policy.policyVersion,
        createdAtEpochMillis = snapshot.nowEpochMillis,
      ),
    )
    lastEvaluationAtEpochMillis = snapshot.nowEpochMillis
    lastFingerprint = fingerprint
    lastResult = result
    return result
  }

  fun debugRetainedRawTextForTests(): String? = retainedRawTextForTests

  private fun clearCachedDecisionForSafety() {
    lastFingerprint = null
    lastResult = null
    lastEvaluationAtEpochMillis = Long.MIN_VALUE
  }

  private fun toKeyboardResult(
    decision: ProtectionDecision,
    policy: ProtectionPolicy,
  ): KeyboardProtectionResult {
    val hash = decision.contentHash
    if (decision.action == FilterAction.ALLOW) {
      return KeyboardProtectionResult(
        action = FilterAction.ALLOW,
        title = null,
        message = null,
        showContinue = false,
        evaluated = true,
        reason = KeyboardDecisionReason.ALLOWED,
        contentHash = hash,
      )
    }

    val lockedChildPolicy = policy.childDevice && policy.locked && decision.action == FilterAction.BLOCK
    if (lockedChildPolicy) {
      return KeyboardProtectionResult(
        action = FilterAction.BLOCK,
        title = "AGuard",
        message = "This search isn't available\nunder your protection settings.",
        showContinue = false,
        evaluated = true,
        reason = KeyboardDecisionReason.POLICY_MATCH,
        contentHash = hash,
      )
    }

    return KeyboardProtectionResult(
      action = FilterAction.WARN,
      title = "AGuard",
      message = "This search may contain protected content.",
      showContinue = true,
      evaluated = true,
      reason = KeyboardDecisionReason.POLICY_MATCH,
      contentHash = hash,
    )
  }
}

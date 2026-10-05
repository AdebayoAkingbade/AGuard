package ai.aguard.android.share.core

class AccessibilityProtectionEngine(
  private val policyRepository: PolicyRepository,
  private val extractor: AccessibilityContentExtractor = AccessibilityContentExtractor(),
  private val protectionEngine: ProtectionEngine = ProtectionEngine(),
  private val telemetrySink: ProtectionTelemetrySink = NoopProtectionTelemetrySink,
  private val debounceMillis: Long = 350,
) {
  private var lastFingerprint: String? = null
  private var lastEvaluationAtEpochMillis: Long = Long.MIN_VALUE
  private var lastResult: AccessibilityProtectionResult? = null
  private var retainedRawTextForTests: String? = null

  fun evaluate(snapshot: AccessibilityWindowSnapshot): AccessibilityProtectionResult {
    retainedRawTextForTests = null
    val extracted = extractor.extract(snapshot)
      ?: return AccessibilityProtectionResult(
        action = FilterAction.ALLOW,
        title = null,
        message = null,
        showContinue = false,
        shouldShowOverlay = false,
        evaluated = false,
        reason = if (!extractor.supportsPackage(snapshot.packageName)) {
          AccessibilityDecisionReason.UNSUPPORTED_PACKAGE
        } else {
          AccessibilityDecisionReason.EMPTY_CONTENT
        },
      )

    val cached = lastResult
    if (
      cached != null &&
      extracted.contentHash == lastFingerprint &&
      snapshot.nowEpochMillis - lastEvaluationAtEpochMillis < debounceMillis
    ) {
      return cached.copy(evaluated = false, reason = AccessibilityDecisionReason.DEBOUNCED)
    }

    val policyLoad = policyRepository.loadActivePolicy()
    val policy = policyLoad.policy ?: return AccessibilityProtectionResult(
      action = FilterAction.WARN,
      title = "AGuard protection is not ready",
      message = policyLoad.state.userMessage,
      showContinue = true,
      shouldShowOverlay = true,
      evaluated = true,
      reason = AccessibilityDecisionReason.POLICY_UNAVAILABLE,
      contentHash = extracted.contentHash,
    )

    val decision = protectionEngine.evaluate(
      payload = SharePayload(
        id = "accessibility:${extracted.contentHash}",
        text = extracted.text,
        mimeType = ShareIntentContract.MIME_TEXT_PLAIN,
        sourcePackage = extracted.packageName,
        contentHash = extracted.contentHash,
      ),
      policy = policy,
      nowEpochMillis = snapshot.nowEpochMillis,
      platform = extracted.platform,
      preserveVisualActions = true,
    )
    val result = toAccessibilityResult(decision, policy)
    telemetrySink.record(
      ProtectionTelemetryEvent(
        surface = ProtectionSurface.ANDROID_ACCESSIBILITY,
        action = result.action,
        contentHash = extracted.contentHash,
        policyVersion = policy.policyVersion,
        createdAtEpochMillis = snapshot.nowEpochMillis,
      ),
    )
    lastFingerprint = extracted.contentHash
    lastEvaluationAtEpochMillis = snapshot.nowEpochMillis
    lastResult = result
    return result
  }

  fun debugRetainedRawTextForTests(): String? = retainedRawTextForTests

  private fun toAccessibilityResult(
    decision: ProtectionDecision,
    policy: ProtectionPolicy,
  ): AccessibilityProtectionResult {
    if (decision.action == FilterAction.ALLOW) {
      return AccessibilityProtectionResult(
        action = FilterAction.ALLOW,
        title = null,
        message = null,
        showContinue = false,
        shouldShowOverlay = false,
        evaluated = true,
        reason = AccessibilityDecisionReason.ALLOWED,
        contentHash = decision.contentHash,
      )
    }

    val lockedChildPolicy = policy.childDevice && policy.locked && decision.action == FilterAction.BLOCK
    if (lockedChildPolicy || decision.action == FilterAction.BLOCK) {
      return AccessibilityProtectionResult(
        action = FilterAction.BLOCK,
        title = "AGuard blocked this content",
        message = "This content matches your protection settings.",
        showContinue = false,
        shouldShowOverlay = true,
        evaluated = true,
        reason = AccessibilityDecisionReason.POLICY_MATCH,
        contentHash = decision.contentHash,
      )
    }

    if (decision.action == FilterAction.BLUR) {
      return AccessibilityProtectionResult(
        action = FilterAction.BLUR,
        title = "AGuard blocked this content",
        message = "This content matches your protection settings.",
        showContinue = false,
        shouldShowOverlay = true,
        evaluated = true,
        reason = AccessibilityDecisionReason.POLICY_MATCH,
        contentHash = decision.contentHash,
      )
    }

    return AccessibilityProtectionResult(
      action = FilterAction.WARN,
      title = "AGuard warning",
      message = "This content may contain protected material.",
      showContinue = true,
      shouldShowOverlay = true,
      evaluated = true,
      reason = AccessibilityDecisionReason.POLICY_MATCH,
      contentHash = decision.contentHash,
    )
  }
}

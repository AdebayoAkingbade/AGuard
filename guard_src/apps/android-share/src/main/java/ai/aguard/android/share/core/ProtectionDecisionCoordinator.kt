package ai.aguard.android.share.core

class ProtectionDecisionCoordinator(
  private val policyRepository: PolicyRepository,
  private val aiClassifier: AiClassifier,
  private val feedbackStore: FeedbackStore,
  private val engine: ProtectionEngine = ProtectionEngine(),
  private val clock: () -> Long = { System.currentTimeMillis() },
) {
  fun evaluate(payload: SharePayload): ProtectionDecision {
    val policyLoad = policyRepository.loadActivePolicy()
    val policy = policyLoad.policy ?: ProtectionPolicy(
      id = "missing-policy",
      profileId = "missing-profile",
      policyVersion = "missing-policy",
      state = policyLoad.state,
      rules = emptyList(),
      childDevice = true,
    )

    val localDecision = engine.evaluate(payload, policy, nowEpochMillis = clock())
      .withPolicyLoadContext(policy, policyLoad)
    if (localDecision.action != FilterAction.ALLOW || !policy.cloudAiAllowed) {
      return localDecision
    }

    val aiResult = aiClassifier.classify(payload, policy)
    val signals = aiResult.signals
    return if (aiResult.available && signals != null) {
      engine.evaluate(payload, policy, signals, clock())
        .withPolicyLoadContext(policy, policyLoad)
    } else {
      localDecision
    }
  }

  fun recordFeedback(
    decision: ProtectionDecision,
    vote: FeedbackVote,
    reason: FeedbackReason?,
  ) {
    feedbackStore.record(
      ProtectionFeedback(
        decisionId = decision.decisionId,
        contentHash = decision.contentHash,
        action = decision.action,
        policyVersion = decision.policyVersion,
        vote = vote,
        reason = reason,
        createdAtEpochMillis = clock(),
      ),
    )
  }

  private fun ProtectionDecision.withPolicyLoadContext(
    policy: ProtectionPolicy,
    policyLoad: PolicyLoadResult,
  ): ProtectionDecision {
    val workingOffline = policyLoad.syncError || policy.state == PolicyState.STALE
    return copy(
      childDevice = policy.childDevice,
      locked = locked || (action != FilterAction.ALLOW && policy.locked),
      offline = workingOffline && policyLoad.policy != null,
    )
  }
}

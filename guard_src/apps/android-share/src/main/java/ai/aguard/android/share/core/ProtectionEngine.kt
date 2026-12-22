package ai.aguard.android.share.core

class ProtectionEngine {
  fun evaluate(
    payload: SharePayload,
    policy: ProtectionPolicy,
    signals: ClassificationSignals? = null,
    nowEpochMillis: Long = System.currentTimeMillis(),
    platform: String? = null,
    preserveVisualActions: Boolean = false,
  ): ProtectionDecision {
    if (policy.state == PolicyState.REVOKED || policy.state == PolicyState.DEVICE_NOT_AUTHORIZED) {
      return blockedByPolicyState(payload, policy)
    }

    if (policy.revoked || policy.assignmentStatus == PolicyAssignmentStatus.REVOKED) {
      return blockedByRevokedAssignment(payload, policy)
    }

    if (policy.state == PolicyState.NO_POLICY || policy.state == PolicyState.SYNC_PENDING) {
      return setupWarning(payload, policy)
    }

    val normalizedContent = TextNormalizer.normalize(payload.text)
    val matches = policy.rules
      .filter { canEvaluateRule(it, nowEpochMillis, platform) }
      .flatMap { matchRule(it, normalizedContent, signals) }
      .sortedWith(ruleMatchComparator)

    if (matches.isEmpty()) {
      return ProtectionDecision(
        decisionId = "${payload.id}:${policy.policyVersion}",
        contentHash = payload.contentHash,
        action = FilterAction.ALLOW,
        title = "✓ AGuard found no protection issue",
        userExplanation = "",
        matchedLabels = emptyList(),
        matchedRuleIds = emptyList(),
        policyVersion = policy.policyVersion,
        policyState = policy.state,
        source = DecisionSource.LOCAL_RULE,
        childDevice = policy.childDevice,
      )
    }

    val selected = matches.first()
    val action = selected.rule.action.toSurfaceAction(preserveVisualActions)
    val labels = matches.map { it.rule.displayLabel ?: it.rule.value }.distinct()
    val fromLockedRule = selected.rule.lockState == RuleLockState.PARENT_LOCKED ||
      selected.rule.lockState == RuleLockState.SYSTEM_LOCKED
    return ProtectionDecision(
      decisionId = "${payload.id}:${policy.policyVersion}:${selected.rule.id}",
      contentHash = payload.contentHash,
      action = action,
      title = titleForAction(action),
      userExplanation = explanationForAction(action, labels, policy.childDevice),
      matchedLabels = labels,
      matchedRuleIds = matches.map { it.rule.id },
      policyVersion = policy.policyVersion,
      policyState = policy.state,
      source = if (selected.fromClassificationSignal) DecisionSource.LOCAL_MODEL else DecisionSource.LOCAL_RULE,
      modelVersion = signals?.modelVersion,
      locked = action != FilterAction.ALLOW && (policy.locked || fromLockedRule),
      childDevice = policy.childDevice,
    )
  }

  private fun canEvaluateRule(rule: FilterRule, nowEpochMillis: Long, platform: String?): Boolean {
    if (!rule.enabled) {
      return false
    }
    val expiresAt = rule.expiresAtEpochMillis
    val timeAllowed = expiresAt == null || expiresAt > nowEpochMillis
    val platformAllowed = rule.platformScope.isEmpty() || platform == null || rule.platformScope.contains(platform)
    return timeAllowed && platformAllowed
  }

  private fun matchRule(
    rule: FilterRule,
    normalizedContent: String,
    signals: ClassificationSignals?,
  ): List<RuleMatch> {
    if (rule.normalizedValue.isBlank()) {
      return emptyList()
    }

    return when (rule.type) {
      RuleType.KEYWORD,
      RuleType.PHRASE,
      RuleType.HASHTAG,
      -> textMatch(rule, normalizedContent)
      RuleType.CATEGORY -> textOrSignalMatch(rule, normalizedContent, signals?.categories)
      RuleType.TOPIC -> textOrSignalMatch(rule, normalizedContent, signals?.topics)
      RuleType.ENTITY -> textOrSignalMatch(rule, normalizedContent, signals?.entities)
      RuleType.SENTIMENT -> textOrSignalMatch(rule, normalizedContent, signals?.sentiments)
      RuleType.ACCOUNT,
      RuleType.DOMAIN,
      RuleType.REGEX,
      -> textMatch(rule, normalizedContent)
    }
  }

  private fun textOrSignalMatch(
    rule: FilterRule,
    normalizedContent: String,
    signals: List<ClassificationSignal>?,
  ): List<RuleMatch> {
    val signal = signals?.firstOrNull {
      it.confidence >= rule.threshold &&
        containsNormalizedPhrase(TextNormalizer.normalize(it.name), rule.normalizedValue)
    }
    if (signal != null) {
      return listOf(
        RuleMatch(
          rule = rule,
          confidence = signal.confidence,
          fromClassificationSignal = true,
        ),
      )
    }
    return textMatch(rule, normalizedContent)
  }

  private fun textMatch(rule: FilterRule, normalizedContent: String): List<RuleMatch> {
    return if (containsNormalizedPhrase(normalizedContent, rule.normalizedValue)) {
      listOf(RuleMatch(rule = rule, confidence = rule.threshold))
    } else {
      emptyList()
    }
  }

  private fun containsNormalizedPhrase(normalizedContent: String, normalizedValue: String): Boolean {
    return normalizedContent == normalizedValue ||
      " $normalizedContent ".contains(" $normalizedValue ")
  }

  private fun FilterAction.toSurfaceAction(preserveVisualActions: Boolean): FilterAction {
    if (preserveVisualActions) {
      return this
    }
    return when (this) {
      FilterAction.BLUR,
      FilterAction.SHOW_LESS,
      -> FilterAction.WARN
      else -> this
    }
  }

  private fun titleForAction(action: FilterAction): String {
    return when (action) {
      FilterAction.BLOCK -> "🛡️ AGuard blocked this"
      FilterAction.WARN -> "⚠️ AGuard warning"
      FilterAction.ALLOW -> "✓ AGuard found no protection issue"
      FilterAction.BLUR,
      FilterAction.SHOW_LESS,
      -> "⚠️ AGuard warning"
    }
  }

  private fun explanationForAction(
    action: FilterAction,
    labels: List<String>,
    childDevice: Boolean,
  ): String {
    val matches = labels.joinToString(separator = "\n")
    return when (action) {
      FilterAction.BLOCK -> if (childDevice || labels.isEmpty()) {
        "This content isn't available under\nyour protection settings."
      } else {
        "This content matches:\n$matches\n\nThis content isn't available under\nyour protection settings."
      }
      FilterAction.WARN -> "This content may contain protected material."
      FilterAction.ALLOW -> ""
      FilterAction.BLUR,
      FilterAction.SHOW_LESS,
      -> "This content may contain protected material."
    }
  }

  private fun blockedByRevokedAssignment(
    payload: SharePayload,
    policy: ProtectionPolicy,
  ): ProtectionDecision {
    return ProtectionDecision(
      decisionId = "${payload.id}:${policy.policyVersion}:assignment-revoked",
      contentHash = payload.contentHash,
      action = FilterAction.BLOCK,
      title = "🛡️ AGuard blocked this",
      userExplanation = "This device is not authorized for protected sharing.",
      matchedLabels = emptyList(),
      matchedRuleIds = emptyList(),
      policyVersion = policy.policyVersion,
      policyState = policy.state,
      source = DecisionSource.LOCAL_RULE,
      locked = policy.locked,
      childDevice = policy.childDevice,
    )
  }

  private fun blockedByPolicyState(
    payload: SharePayload,
    policy: ProtectionPolicy,
  ): ProtectionDecision {
    return ProtectionDecision(
      decisionId = "${payload.id}:${policy.policyVersion}:policy-state",
      contentHash = payload.contentHash,
      action = FilterAction.BLOCK,
      title = "🛡️ AGuard blocked this",
      userExplanation = policy.state.userMessage,
      matchedLabels = emptyList(),
      matchedRuleIds = emptyList(),
      policyVersion = policy.policyVersion,
      policyState = policy.state,
      source = DecisionSource.LOCAL_RULE,
      locked = policy.locked,
      childDevice = policy.childDevice,
    )
  }

  private fun setupWarning(payload: SharePayload, policy: ProtectionPolicy): ProtectionDecision {
    return ProtectionDecision(
      decisionId = "${payload.id}:${policy.policyVersion}:policy-setup",
      contentHash = payload.contentHash,
      action = FilterAction.WARN,
      title = "⚠️ AGuard warning",
      userExplanation = policy.state.userMessage,
      matchedLabels = emptyList(),
      matchedRuleIds = emptyList(),
      policyVersion = policy.policyVersion,
      policyState = policy.state,
      source = DecisionSource.LOCAL_RULE,
      childDevice = policy.childDevice,
    )
  }

  private data class RuleMatch(
    val rule: FilterRule,
    val confidence: Double,
    val fromClassificationSignal: Boolean = false,
  )

  private val ruleMatchComparator = compareByDescending<RuleMatch> { authorityPrecedence(it.rule) }
    .thenByDescending { actionPrecedence(it.rule.action) }
    .thenByDescending { it.rule.priority }
    .thenByDescending { it.confidence }
    .thenBy { it.rule.id }

  private fun authorityPrecedence(rule: FilterRule): Int {
    return when {
      rule.lockState == RuleLockState.SYSTEM_LOCKED -> 600
      rule.lockState == RuleLockState.PARENT_LOCKED -> 500
      rule.authority == RuleAuthority.SYSTEM -> 450
      rule.authority == RuleAuthority.PARENT -> 400
      rule.authority == RuleAuthority.USER -> 300
      rule.authority == RuleAuthority.LOCAL_TEMPORARY -> 100
      else -> 0
    }
  }

  private fun actionPrecedence(action: FilterAction): Int {
    return when (action) {
      FilterAction.ALLOW -> 500
      FilterAction.BLOCK -> 400
      FilterAction.BLUR -> 300
      FilterAction.WARN -> 250
      FilterAction.SHOW_LESS -> 100
    }
  }
}

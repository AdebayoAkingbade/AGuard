package ai.aguard.android.share.core

import java.time.Instant

object SignedPolicySnapshotMapper {
  fun toProtectionPolicy(snapshot: SignedPolicySnapshot): ProtectionPolicy {
    val payload = snapshot.payload
    val snapshotRules = payload.rules.ifEmpty { categoryRules(payload.categories) }
    return ProtectionPolicy(
      id = payload.policyId,
      profileId = payload.childProfileId,
      policyVersion = payload.policyVersion,
      state = policyState(payload),
      rules = snapshotRules.mapNotNull { it.toFilterRule(payload.childProfileId) },
      familyId = payload.familyId,
      childProfileId = payload.childProfileId,
      deviceId = payload.deviceId,
      assignmentId = payload.assignmentId,
      versionNumber = payload.versionNumber,
      childDevice = true,
      cloudAiAllowed = false,
      staleAfterEpochMillis = payload.expiresAt?.let { Instant.parse(it).toEpochMilli() },
      assignmentStatus = runCatching { PolicyAssignmentStatus.valueOf(payload.assignmentStatus) }
        .getOrDefault(PolicyAssignmentStatus.CONFLICTED),
      revoked = payload.revoked,
      locked = payload.locked,
      signedSnapshot = snapshot,
    )
  }

  private fun policyState(payload: PolicySnapshotPayload): PolicyState {
    if (payload.revoked || payload.assignmentStatus == PolicyAssignmentStatus.REVOKED.name) {
      return PolicyState.REVOKED
    }
    return when (payload.policyStatus) {
      "ACTIVE" -> PolicyState.ACTIVE
      "STALE" -> PolicyState.STALE
      "REVOKED" -> PolicyState.REVOKED
      else -> PolicyState.DEVICE_NOT_AUTHORIZED
    }
  }

  private fun PolicySnapshotRule.toFilterRule(profileId: String): FilterRule? {
    val ruleType = runCatching { RuleType.valueOf(type) }.getOrNull() ?: return null
    val filterAction = runCatching { FilterAction.valueOf(action) }.getOrNull() ?: return null
    return FilterRule(
      id = id,
      profileId = profileId,
      type = ruleType,
      value = value,
      normalizedValue = normalizedValue,
      displayLabel = value.takeIf { ruleType == RuleType.CATEGORY },
      action = filterAction,
      threshold = threshold ?: defaultThreshold(ruleType),
      priority = priority ?: 100,
      enabled = enabled,
      authority = RuleAuthority.PARENT,
      lockState = RuleLockState.PARENT_LOCKED,
      platformScope = platformScope.toSet(),
    )
  }

  private fun categoryRules(categories: List<String>): List<PolicySnapshotRule> {
    return categories.map { category ->
      val label = categoryLabel(category)
      PolicySnapshotRule(
        id = "category-${category.lowercase().replace('_', '-')}",
        type = RuleType.CATEGORY.name,
        value = label,
        normalizedValue = TextNormalizer.normalize(label),
        action = FilterAction.BLOCK.name,
        threshold = DEFAULT_CLASSIFICATION_THRESHOLD,
        priority = 500,
        enabled = true,
        platformScope = emptyList(),
      )
    }
  }

  private fun categoryLabel(category: String): String {
    return when (category) {
      "ADULT_CONTENT" -> "Adult content"
      "SEXUAL_CONTENT" -> "Sexual content"
      "GAMBLING" -> "Gambling"
      "DRUGS" -> "Drugs"
      "VIOLENCE" -> "Violence"
      "HARASSMENT" -> "Harassment"
      "DANGEROUS_CHALLENGES" -> "Dangerous challenges"
      "OTHER_AGE_INAPPROPRIATE_CONTENT" -> "Other age-inappropriate content"
      else -> category.lowercase()
        .split('_')
        .filter(String::isNotBlank)
        .joinToString(separator = " ") { token ->
          token.replaceFirstChar { if (it.isLowerCase()) it.titlecase() else it.toString() }
        }
    }
  }

  private fun defaultThreshold(ruleType: RuleType): Double {
    return when (ruleType) {
      RuleType.CATEGORY,
      RuleType.TOPIC,
      RuleType.ENTITY,
      RuleType.SENTIMENT,
      -> DEFAULT_CLASSIFICATION_THRESHOLD
      else -> 1.0
    }
  }

  private const val DEFAULT_CLASSIFICATION_THRESHOLD = 0.8
}

class VerifiedSnapshotPolicyRepository(
  private val verifier: SignedPolicyVerifier,
  private val expectedContext: PolicySnapshotExpectedContext,
  private val clock: () -> Instant = { Instant.now() },
) : PolicyRepository {
  private val cache = VerifiedPolicySnapshotCache(verifier, expectedContext)

  fun accept(snapshot: SignedPolicySnapshot): PolicySnapshotVerificationResult {
    return cache.accept(snapshot, clock())
  }

  override fun loadActivePolicy(): PolicyLoadResult {
    val snapshot = cache.current()
      ?: return PolicyLoadResult(
        policy = null,
        state = PolicyState.NO_POLICY,
        signedIn = true,
        syncError = true,
      )
    val result = verifier.verify(
      snapshot,
      expectedContext.copy(minimumVersionNumber = snapshot.payload.versionNumber),
      clock(),
    )
    if (!result.valid) {
      return PolicyLoadResult(
        policy = null,
        state = PolicyState.DEVICE_NOT_AUTHORIZED,
        signedIn = true,
        syncError = true,
      )
    }
    val policy = SignedPolicySnapshotMapper.toProtectionPolicy(snapshot)
    return PolicyLoadResult(
      policy = policy,
      state = policy.state,
      signedIn = true,
      syncError = false,
    )
  }
}

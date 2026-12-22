package ai.aguard.android.share.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test

class ProtectionEngineTest {
  private val engine = ProtectionEngine()

  @Test
  fun blocksMatchingKeyword() {
    val decision = engine.evaluate(payload("porn spam"), policy(rule("r1", "porn", FilterAction.BLOCK)))

    assertEquals(FilterAction.BLOCK, decision.action)
    assertEquals(listOf("r1"), decision.matchedRuleIds)
  }

  @Test
  fun warnsForWarningRules() {
    val decision = engine.evaluate(payload("betting odds"), policy(rule("r1", "betting", FilterAction.WARN)))

    assertEquals(FilterAction.WARN, decision.action)
    assertEquals(true, decision.action.canContinue)
  }

  @Test
  fun allowsWhenNoRuleMatches() {
    val decision = engine.evaluate(payload("ordinary text"), policy(rule("r1", "porn", FilterAction.BLOCK)))

    assertEquals(FilterAction.ALLOW, decision.action)
  }

  @Test
  fun parentLockedPolicyOverridesChildAllow() {
    val allow = rule(
      id = "child-allow",
      value = "porn",
      action = FilterAction.ALLOW,
      priority = 1000,
      authority = RuleAuthority.USER,
    )
    val lockedBlock = rule(
      id = "parent-block",
      value = "porn",
      action = FilterAction.BLOCK,
      priority = 1,
      authority = RuleAuthority.PARENT,
      lockState = RuleLockState.PARENT_LOCKED,
    )

    val decision = engine.evaluate(payload("porn spam"), policy(allow, lockedBlock))

    assertEquals(FilterAction.BLOCK, decision.action)
    assertEquals("parent-block", decision.matchedRuleIds.first())
    assertEquals(true, decision.locked)
    assertEquals(
      "Protected by your family settings\n\nThis protection cannot be changed\nfrom this device.",
      decision.lockedPolicyMessage,
    )
  }

  @Test
  fun stalePolicyStillEvaluatesCachedRules() {
    val decision = engine.evaluate(
      payload("porn spam"),
      policy(
        rule("r1", "porn", FilterAction.BLOCK, lockState = RuleLockState.PARENT_LOCKED),
        state = PolicyState.STALE,
        childDevice = true,
      ),
    )

    assertEquals(FilterAction.BLOCK, decision.action)
    assertEquals(PolicyState.STALE, decision.policyState)
  }

  @Test
  fun noPolicyWarnsInsteadOfPretendingProtectionPassed() {
    val decision = engine.evaluate(
      payload("ordinary text"),
      ProtectionPolicy(
        id = "missing",
        profileId = "missing",
        policyVersion = "missing",
        state = PolicyState.NO_POLICY,
        rules = emptyList(),
        childDevice = true,
      ),
    )

    assertEquals(FilterAction.WARN, decision.action)
  }

  @Test
  fun revokedPolicyBlocksShare() {
    val decision = engine.evaluate(
      payload("ordinary text"),
      policy(rule("r1", "porn", FilterAction.BLOCK), state = PolicyState.REVOKED),
    )

    assertEquals(FilterAction.BLOCK, decision.action)
  }

  @Test
  fun revokedAssignmentBlocksShare() {
    val decision = engine.evaluate(
      payload("ordinary text"),
      policy(
        rule("r1", "porn", FilterAction.BLOCK),
        assignmentStatus = PolicyAssignmentStatus.REVOKED,
      ),
    )

    assertEquals(FilterAction.BLOCK, decision.action)
  }

  @Test
  fun classificationSignalsCanTriggerCategoryPolicy() {
    val decision = engine.evaluate(
      payload("vague text"),
      policy(categoryRule("adult-category", "Adult content", FilterAction.BLOCK, threshold = 0.8)),
      ClassificationSignals(
        categories = listOf(ClassificationSignal("Adult content", confidence = 0.91)),
        modelVersion = "classifier-test-v1",
      ),
    )

    assertEquals(FilterAction.BLOCK, decision.action)
    assertEquals(DecisionSource.LOCAL_MODEL, decision.source)
  }

  @Test
  fun expiredRulesAreIgnored() {
    val decision = engine.evaluate(
      payload("porn spam"),
      policy(
        rule(
          id = "expired",
          value = "porn",
          action = FilterAction.BLOCK,
          expiresAtEpochMillis = 100,
        ),
      ),
      nowEpochMillis = 200,
    )

    assertEquals(FilterAction.ALLOW, decision.action)
  }

  @Test
  fun blurAndShowLessMapToWarnOnShareSurface() {
    val decision = engine.evaluate(payload("topic"), policy(rule("r1", "topic", FilterAction.BLUR)))

    assertEquals(FilterAction.WARN, decision.action)
  }

  @Test
  fun decisionDoesNotExposeRawSharedText() {
    val decision = engine.evaluate(
      payload("porn private message"),
      policy(rule("r1", "porn", FilterAction.BLOCK, displayLabel = "Adult content")),
    )

    assertFalse(decision.userExplanation.contains("private message"))
    assertEquals(
      "This content matches:\nAdult content\n\nThis content isn't available under\nyour protection settings.",
      decision.userExplanation,
    )
  }

  @Test
  fun childBlockedDecisionDoesNotExposeCategoryDetailsOrContinue() {
    val decision = engine.evaluate(
      payload("porn private message"),
      policy(
        rule("r1", "porn", FilterAction.BLOCK, displayLabel = "Adult content"),
        childDevice = true,
      ),
    )

    assertEquals(FilterAction.BLOCK, decision.action)
    assertEquals(true, decision.childDevice)
    assertEquals(false, decision.action.canContinue)
    assertEquals("This content isn't available under\nyour protection settings.", decision.userExplanation)
  }

  private fun payload(text: String): SharePayload {
    val hash = TextNormalizer.stableContentFingerprint(TextNormalizer.normalize(text))
    return SharePayload(
      id = "test:$hash",
      text = text,
      mimeType = ShareIntentContract.MIME_TEXT_PLAIN,
      sourcePackage = "test",
      contentHash = hash,
    )
  }

  private fun policy(
    vararg rules: FilterRule,
    state: PolicyState = PolicyState.ACTIVE,
    childDevice: Boolean = false,
    assignmentStatus: PolicyAssignmentStatus = PolicyAssignmentStatus.ACTIVE,
  ): ProtectionPolicy {
    return ProtectionPolicy(
      id = "policy",
      profileId = "profile",
      policyVersion = "policy-v1",
      state = state,
      rules = rules.toList(),
      childDevice = childDevice,
      assignmentStatus = assignmentStatus,
    )
  }

  private fun rule(
    id: String,
    value: String,
    action: FilterAction,
    priority: Int = 100,
    authority: RuleAuthority = RuleAuthority.USER,
    lockState: RuleLockState = RuleLockState.UNLOCKED,
    expiresAtEpochMillis: Long? = null,
    displayLabel: String? = null,
  ): FilterRule {
    return FilterRule(
      id = id,
      profileId = "profile",
      type = RuleType.KEYWORD,
      value = value,
      displayLabel = displayLabel,
      action = action,
      priority = priority,
      authority = authority,
      lockState = lockState,
      expiresAtEpochMillis = expiresAtEpochMillis,
    )
  }

  private fun categoryRule(
    id: String,
    value: String,
    action: FilterAction,
    threshold: Double,
  ): FilterRule {
    return FilterRule(
      id = id,
      profileId = "profile",
      type = RuleType.CATEGORY,
      value = value,
      action = action,
      threshold = threshold,
    )
  }
}

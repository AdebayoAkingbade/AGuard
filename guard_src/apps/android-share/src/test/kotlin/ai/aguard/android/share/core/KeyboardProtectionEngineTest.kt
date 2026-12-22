package ai.aguard.android.share.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Test

class KeyboardProtectionEngineTest {
  @Test
  fun locallyWarnsForMatchingKeywordWithoutSendingRawText() {
    val telemetry = RecordingTelemetrySink()
    val engine = KeyboardProtectionEngine(
      policyRepository = StaticPolicyRepository(
        policy(rule("adult", "porn", FilterAction.BLOCK)),
      ),
      telemetrySink = telemetry,
      debounceMillis = 250,
    )

    val result = engine.evaluate(snapshot("porn search", now = 1_000))

    assertEquals(FilterAction.WARN, result.action)
    assertEquals(true, result.showContinue)
    assertEquals("This search may contain protected content.", result.message)
    assertFalse(telemetry.events.joinToString().contains("porn search"))
    assertNull(engine.debugRetainedRawTextForTests())
  }

  @Test
  fun locallyWarnsForCategoryRules() {
    val engine = KeyboardProtectionEngine(
      policyRepository = StaticPolicyRepository(
        policy(categoryRule("category", "Adult content", FilterAction.BLOCK)),
      ),
    )

    val result = engine.evaluate(snapshot("Adult content", now = 1_000))

    assertEquals(FilterAction.WARN, result.action)
  }

  @Test
  fun locallyWarnsForPhraseRules() {
    val engine = KeyboardProtectionEngine(
      policyRepository = StaticPolicyRepository(
        policy(rule("phrase", "blocked phrase", FilterAction.WARN, type = RuleType.PHRASE)),
      ),
    )

    val result = engine.evaluate(snapshot("search for blocked phrase", now = 1_000))

    assertEquals(FilterAction.WARN, result.action)
  }

  @Test
  fun parentControlledRulesRemainEnforceable() {
    val engine = KeyboardProtectionEngine(
      policyRepository = StaticPolicyRepository(
        policy(
          rule(
            id = "parent-rule",
            value = "porn",
            action = FilterAction.BLOCK,
            authority = RuleAuthority.PARENT,
          ),
        ),
      ),
    )

    val result = engine.evaluate(snapshot("porn search", now = 1_000))

    assertEquals(FilterAction.WARN, result.action)
    assertEquals(KeyboardDecisionReason.POLICY_MATCH, result.reason)
  }

  @Test
  fun lockedChildPolicyBlocksWithoutContinue() {
    val engine = KeyboardProtectionEngine(
      policyRepository = StaticPolicyRepository(
        policy(
          rule(
            id = "parent-locked",
            value = "porn",
            action = FilterAction.BLOCK,
            authority = RuleAuthority.PARENT,
            lockState = RuleLockState.PARENT_LOCKED,
          ),
          childDevice = true,
          locked = true,
        ),
      ),
    )

    val result = engine.evaluate(snapshot("porn search", now = 1_000))

    assertEquals(FilterAction.BLOCK, result.action)
    assertEquals(false, result.showContinue)
    assertEquals("This search isn't available\nunder your protection settings.", result.message)
  }

  @Test
  fun excludesPasswordOtpPaymentLoginAndAuthFieldsBeforeTelemetry() {
    val telemetry = RecordingTelemetrySink()
    val engine = KeyboardProtectionEngine(
      policyRepository = StaticPolicyRepository(policy(rule("adult", "porn", FilterAction.BLOCK))),
      telemetrySink = telemetry,
    )

    val password = engine.evaluate(
      snapshot(
        "porn",
        metadata = KeyboardFieldMetadata(
          inputType = AndroidInputTypeBits.TYPE_CLASS_TEXT or
            AndroidInputTypeBits.TYPE_TEXT_VARIATION_PASSWORD,
        ),
      ),
    )
    val otp = engine.evaluate(snapshot("123456", metadata = KeyboardFieldMetadata(hintText = "OTP code")))
    val payment = engine.evaluate(snapshot("4111111111111111", metadata = KeyboardFieldMetadata(fieldId = "card_number")))
    val login = engine.evaluate(snapshot("private username", metadata = KeyboardFieldMetadata(fieldId = "login_username")))
    val auth = engine.evaluate(snapshot("123456", metadata = KeyboardFieldMetadata(hintText = "Sign in authentication code")))

    assertEquals(KeyboardDecisionReason.SENSITIVE_FIELD_EXCLUDED, password.reason)
    assertEquals(KeyboardDecisionReason.SENSITIVE_FIELD_EXCLUDED, otp.reason)
    assertEquals(KeyboardDecisionReason.SENSITIVE_FIELD_EXCLUDED, payment.reason)
    assertEquals(KeyboardDecisionReason.SENSITIVE_FIELD_EXCLUDED, login.reason)
    assertEquals(KeyboardDecisionReason.SENSITIVE_FIELD_EXCLUDED, auth.reason)
    assertEquals(0, telemetry.events.size)
    assertNull(password.contentHash)
    assertNull(otp.contentHash)
    assertNull(payment.contentHash)
    assertNull(login.contentHash)
    assertNull(auth.contentHash)
    assertNull(engine.debugRetainedRawTextForTests())
  }

  @Test
  fun ordinaryTextIsNotRetainedOrRecordedInTelemetry() {
    val telemetry = RecordingTelemetrySink()
    val engine = KeyboardProtectionEngine(
      policyRepository = StaticPolicyRepository(policy(rule("adult", "porn", FilterAction.BLOCK))),
      telemetrySink = telemetry,
      debounceMillis = 250,
    )

    val result = engine.evaluate(snapshot("ordinary private conversation", now = 1_000))
    val debounced = engine.evaluate(snapshot("ordinary private conversation", now = 1_100))

    assertEquals(FilterAction.ALLOW, result.action)
    assertEquals(KeyboardDecisionReason.DEBOUNCED, debounced.reason)
    assertEquals(1, telemetry.events.size)
    assertFalse(telemetry.events.joinToString().contains("ordinary private conversation"))
    assertFalse(result.toString().contains("ordinary private conversation"))
    assertNull(engine.debugRetainedRawTextForTests())
  }

  @Test
  fun debouncesRepeatedEquivalentText() {
    val engine = KeyboardProtectionEngine(
      policyRepository = StaticPolicyRepository(policy(rule("adult", "porn", FilterAction.BLOCK))),
      debounceMillis = 250,
    )

    val first = engine.evaluate(snapshot("porn", now = 1_000))
    val second = engine.evaluate(snapshot("porn", now = 1_100))

    assertEquals(true, first.evaluated)
    assertEquals(false, second.evaluated)
    assertEquals(KeyboardDecisionReason.DEBOUNCED, second.reason)
  }

  @Test
  fun offlinePolicyRemainsEnforceable() {
    val engine = KeyboardProtectionEngine(
      policyRepository = StaticPolicyRepository(
        policy(rule("adult", "porn", FilterAction.BLOCK)).copy(
          state = PolicyState.STALE,
          lastSynchronizedAtEpochMillis = 100,
        ),
      ),
    )

    val result = engine.evaluate(snapshot("porn", now = 1_000))

    assertEquals(FilterAction.WARN, result.action)
  }

  @Test
  fun honorsPlatformScope() {
    val engine = KeyboardProtectionEngine(
      policyRepository = StaticPolicyRepository(
        policy(
          rule(
            id = "youtube-only",
            value = "porn",
            action = FilterAction.BLOCK,
            platformScope = setOf("YOUTUBE_MOBILE"),
          ),
        ),
      ),
    )

    val result = engine.evaluate(snapshot("porn", now = 1_000))

    assertEquals(FilterAction.ALLOW, result.action)
  }

  @Test
  fun appliesRulesScopedToKeyboardSurface() {
    val engine = KeyboardProtectionEngine(
      policyRepository = StaticPolicyRepository(
        policy(
          rule(
            id = "keyboard-only",
            value = "porn",
            action = FilterAction.BLOCK,
            platformScope = setOf("ANDROID_KEYBOARD"),
          ),
        ),
      ),
    )

    val result = engine.evaluate(snapshot("porn", now = 1_000))

    assertEquals(FilterAction.WARN, result.action)
  }

  @Test
  fun failsSafelyWhenFieldMetadataIsUnavailable() {
    val engine = KeyboardProtectionEngine(
      policyRepository = StaticPolicyRepository(policy(rule("adult", "porn", FilterAction.BLOCK))),
    )

    val result = engine.evaluate(snapshot("porn", metadata = KeyboardFieldMetadata()))

    assertEquals(KeyboardDecisionReason.SENSITIVE_FIELD_EXCLUDED, result.reason)
  }

  @Test
  fun policyUnavailableWarnsWithoutRecordingTypedText() {
    val telemetry = RecordingTelemetrySink()
    val engine = KeyboardProtectionEngine(
      policyRepository = StaticPolicyRepository(null),
      telemetrySink = telemetry,
    )

    val result = engine.evaluate(snapshot("ordinary private text", now = 1_000))

    assertEquals(KeyboardDecisionReason.POLICY_UNAVAILABLE, result.reason)
    assertEquals(FilterAction.WARN, result.action)
    assertEquals(0, telemetry.events.size)
    assertFalse(result.toString().contains("ordinary private text"))
    assertNull(engine.debugRetainedRawTextForTests())
  }

  private fun snapshot(
    text: String,
    now: Long = 1_000,
    metadata: KeyboardFieldMetadata = KeyboardFieldMetadata(
      packageName = "com.android.chrome",
      inputType = AndroidInputTypeBits.TYPE_CLASS_TEXT,
    ),
  ): KeyboardInputSnapshot {
    return KeyboardInputSnapshot(text = text, metadata = metadata, nowEpochMillis = now)
  }
}

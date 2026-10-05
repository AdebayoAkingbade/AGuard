package ai.aguard.android.share.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ProtectionDecisionCoordinatorTest {
  @Test
  fun fallsBackToLocalDecisionWhenAiUnavailable() {
    val coordinator = ProtectionDecisionCoordinator(
      policyRepository = StaticPolicyRepository(
        DefaultSharePolicy.activePolicy().copy(cloudAiAllowed = true),
      ),
      aiClassifier = AiUnavailableClassifier,
      feedbackStore = RecordingFeedbackStore(),
      clock = { 1000 },
    )

    val decision = coordinator.evaluate(payload("ordinary text"))

    assertEquals(FilterAction.ALLOW, decision.action)
    assertEquals(DecisionSource.LOCAL_RULE, decision.source)
  }

  @Test
  fun doesNotCallAiWhenLocalPolicyBlocks() {
    val ai = RecordingAiClassifier()
    val coordinator = ProtectionDecisionCoordinator(
      policyRepository = StaticPolicyRepository(
        DefaultSharePolicy.activePolicy().copy(cloudAiAllowed = true),
      ),
      aiClassifier = ai,
      feedbackStore = RecordingFeedbackStore(),
      clock = { 1000 },
    )

    val decision = coordinator.evaluate(payload("porn content"))

    assertEquals(FilterAction.BLOCK, decision.action)
    assertEquals(0, ai.calls)
  }

  @Test
  fun offlinePolicyStatusUsesCachedPolicyWithoutFailingOpen() {
    val coordinator = ProtectionDecisionCoordinator(
      policyRepository = object : PolicyRepository {
        override fun loadActivePolicy(): PolicyLoadResult {
          val policy = DefaultSharePolicy.activePolicy(PolicyState.STALE)
          return PolicyLoadResult(
            policy = policy,
            state = PolicyState.STALE,
            signedIn = true,
            syncError = true,
          )
        }
      },
      aiClassifier = AiUnavailableClassifier,
      feedbackStore = RecordingFeedbackStore(),
      clock = { 1000 },
    )

    val decision = coordinator.evaluate(payload("porn content"))

    assertEquals(FilterAction.BLOCK, decision.action)
    assertEquals(true, decision.offline)
    assertEquals("Protection is working offline.", decision.policyStateMessage)
  }

  @Test
  fun cachedPolicyRepositoryAvoidsRepeatedPolicyLoads() {
    var loads = 0
    val repository = CachedPolicyRepository(
      delegate = object : PolicyRepository {
        override fun loadActivePolicy(): PolicyLoadResult {
          loads += 1
          val policy = DefaultSharePolicy.activePolicy()
          return PolicyLoadResult(policy = policy, state = policy.state, signedIn = true)
        }
      },
      clock = { 1000 },
      ttlMillis = 30_000,
    )

    repository.loadActivePolicy()
    repository.loadActivePolicy()

    assertEquals(1, loads)
  }

  @Test
  fun recordsPrivacySafeFeedbackWithoutRawText() {
    val feedbackStore = RecordingFeedbackStore()
    val coordinator = ProtectionDecisionCoordinator(
      policyRepository = StaticPolicyRepository(DefaultSharePolicy.activePolicy()),
      aiClassifier = AiUnavailableClassifier,
      feedbackStore = feedbackStore,
      clock = { 1000 },
    )

    val decision = coordinator.evaluate(payload("porn private message"))
    coordinator.recordFeedback(decision, FeedbackVote.INCORRECT, FeedbackReason.SHOULD_HAVE_ALLOWED)

    val feedback = feedbackStore.lastFeedback
    assertEquals(decision.contentHash, feedback?.contentHash)
    assertEquals(FeedbackReason.SHOULD_HAVE_ALLOWED, feedback?.reason)
    assertNull(feedbackStore.rawText)
  }

  @Test
  fun noPolicyCreatesWarningDecisionForChildDevice() {
    val coordinator = ProtectionDecisionCoordinator(
      policyRepository = object : PolicyRepository {
        override fun loadActivePolicy(): PolicyLoadResult {
          return PolicyLoadResult(
            policy = null,
            state = PolicyState.NO_POLICY,
            signedIn = false,
          )
        }
      },
      aiClassifier = AiUnavailableClassifier,
      feedbackStore = RecordingFeedbackStore(),
      clock = { 1000 },
    )

    val decision = coordinator.evaluate(payload("ordinary text"))

    assertEquals(FilterAction.WARN, decision.action)
    assertEquals("missing-policy", decision.policyVersion)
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

  private class StaticPolicyRepository(
    private val policy: ProtectionPolicy,
  ) : PolicyRepository {
    override fun loadActivePolicy(): PolicyLoadResult {
      return PolicyLoadResult(policy = policy, state = policy.state, signedIn = true)
    }
  }

  private class RecordingFeedbackStore : FeedbackStore {
    var lastFeedback: ProtectionFeedback? = null
    val rawText: String? = null

    override fun record(feedback: ProtectionFeedback) {
      lastFeedback = feedback
    }
  }

  private class RecordingAiClassifier : AiClassifier {
    var calls = 0

    override fun classify(payload: SharePayload, policy: ProtectionPolicy): AiClassificationResult {
      calls += 1
      return AiClassificationResult(available = false)
    }
  }
}

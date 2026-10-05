package ai.aguard.android.share.core

import java.security.KeyPair
import java.security.KeyPairGenerator
import java.security.Signature
import java.security.spec.ECGenParameterSpec
import java.time.Instant
import java.util.Base64
import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Test

class SignedPolicyVerifierTest {
  private val now = Instant.parse("2026-10-01T00:00:00Z")
  private val keyPair = keyPair()
  private val verificationKey = PolicyVerificationKey(
    keyId = "prod-2026-q4",
    algorithm = SignedPolicyVerifier.SIGNATURE_ALGORITHM,
    publicKey = Base64.getEncoder().encodeToString(keyPair.public.encoded),
  )
  private val expectedContext = PolicySnapshotExpectedContext(
    familyId = "family-1",
    childProfileId = "child-1",
    deviceId = "device-1",
    minimumVersionNumber = 10,
  )

  @Test
  fun verifiesValidSignedPolicySnapshot() {
    val snapshot = signedSnapshot(payload(versionNumber = 10), keyPair)

    val result = SignedPolicyVerifier(listOf(verificationKey)).verify(snapshot, expectedContext, now)

    assertEquals(PolicySnapshotVerificationStatus.VALID, result.status)
  }

  @Test
  fun rejectsModifiedPolicyPayload() {
    val snapshot = signedSnapshot(payload(versionNumber = 10), keyPair)
    val tampered = snapshot.copy(payload = snapshot.payload.copy(locked = false))

    val result = SignedPolicyVerifier(listOf(verificationKey)).verify(tampered, expectedContext, now)

    assertEquals(PolicySnapshotVerificationStatus.INVALID_SIGNATURE, result.status)
  }

  @Test
  fun rejectsPolicyForAnotherDevice() {
    val snapshot = signedSnapshot(payload(deviceId = "other-device", versionNumber = 10), keyPair)

    val result = SignedPolicyVerifier(listOf(verificationKey)).verify(snapshot, expectedContext, now)

    assertEquals(PolicySnapshotVerificationStatus.WRONG_CONTEXT, result.status)
  }

  @Test
  fun rejectsRollbackBelowLastTrustedVersion() {
    val snapshot = signedSnapshot(payload(versionNumber = 10), keyPair)
    val contextAfterVersionEleven = expectedContext.copy(minimumVersionNumber = 11)

    val result = SignedPolicyVerifier(listOf(verificationKey)).verify(snapshot, contextAfterVersionEleven, now)

    assertEquals(PolicySnapshotVerificationStatus.ROLLBACK, result.status)
  }

  @Test
  fun rejectsExpiredSnapshot() {
    val snapshot = signedSnapshot(
      payload(versionNumber = 10, expiresAt = "2026-09-30T23:59:59Z"),
      keyPair,
    )

    val result = SignedPolicyVerifier(listOf(verificationKey)).verify(snapshot, expectedContext, now)

    assertEquals(PolicySnapshotVerificationStatus.EXPIRED, result.status)
  }

  @Test
  fun rejectsUnknownSigningKey() {
    val snapshot = signedSnapshot(payload(versionNumber = 10), keyPair).copy(keyId = "unknown")

    val result = SignedPolicyVerifier(listOf(verificationKey)).verify(snapshot, expectedContext, now)

    assertEquals(PolicySnapshotVerificationStatus.UNKNOWN_KEY, result.status)
  }

  @Test
  fun acceptsRotatedPreviousVerificationKey() {
    val previousKeyPair = keyPair()
    val previousKey = PolicyVerificationKey(
      keyId = "prod-2026-q3",
      algorithm = SignedPolicyVerifier.SIGNATURE_ALGORITHM,
      publicKey = Base64.getEncoder().encodeToString(previousKeyPair.public.encoded),
    )
    val snapshot = signedSnapshot(payload(versionNumber = 10), previousKeyPair, keyId = previousKey.keyId)

    val result = SignedPolicyVerifier(listOf(verificationKey, previousKey)).verify(snapshot, expectedContext, now)

    assertEquals(PolicySnapshotVerificationStatus.VALID, result.status)
  }

  @Test
  fun cacheKeepsLastValidPolicyWhenRollbackArrives() {
    val cache = VerifiedPolicySnapshotCache(SignedPolicyVerifier(listOf(verificationKey)), expectedContext)
    val versionTen = signedSnapshot(payload(versionNumber = 10), keyPair)
    val versionEleven = signedSnapshot(payload(versionNumber = 11), keyPair)
    val rollback = signedSnapshot(payload(versionNumber = 10), keyPair)

    assertEquals(PolicySnapshotVerificationStatus.VALID, cache.accept(versionTen, now).status)
    assertEquals(PolicySnapshotVerificationStatus.VALID, cache.accept(versionEleven, now).status)
    assertEquals(PolicySnapshotVerificationStatus.ROLLBACK, cache.accept(rollback, now).status)
    assertSame(versionEleven, cache.current())
  }

  @Test
  fun verifiedSnapshotRepositoryLoadsPolicyForExistingEngine() {
    val snapshot = signedSnapshot(
      payload(
        versionNumber = 10,
        rules = listOf(
          PolicySnapshotRule(
            id = "adult-category",
            type = RuleType.CATEGORY.name,
            value = "Adult content",
            normalizedValue = TextNormalizer.normalize("Adult content"),
            action = FilterAction.BLOCK.name,
            threshold = 0.8,
            priority = 200,
            enabled = true,
            platformScope = listOf("ANDROID_SHARE"),
          ),
        ),
      ),
      keyPair,
    )
    val repository = VerifiedSnapshotPolicyRepository(
      verifier = SignedPolicyVerifier(listOf(verificationKey)),
      expectedContext = expectedContext,
      clock = { now },
    )

    assertEquals(PolicySnapshotVerificationStatus.VALID, repository.accept(snapshot).status)
    val loadResult = repository.loadActivePolicy()
    val policy = requireNotNull(loadResult.policy)
    val decision = ProtectionEngine().evaluate(
      payload = SharePayload(
        id = "share:test",
        text = "ordinary text",
        mimeType = ShareIntentContract.MIME_TEXT_PLAIN,
        sourcePackage = "test",
        contentHash = "hash",
      ),
      policy = policy,
      signals = ClassificationSignals(
        categories = listOf(ClassificationSignal("Adult content", confidence = 0.95)),
      ),
      platform = "ANDROID_SHARE",
    )

    assertEquals(FilterAction.BLOCK, decision.action)
    assertEquals(true, decision.locked)
  }

  @Test
  fun verifiedSnapshotRepositoryDerivesCategoryRulesWhenSnapshotHasNoRules() {
    val snapshot = signedSnapshot(
      payload(versionNumber = 10, rules = emptyList()),
      keyPair,
    )
    val repository = VerifiedSnapshotPolicyRepository(
      verifier = SignedPolicyVerifier(listOf(verificationKey)),
      expectedContext = expectedContext,
      clock = { now },
    )

    assertEquals(PolicySnapshotVerificationStatus.VALID, repository.accept(snapshot).status)
    val policy = requireNotNull(repository.loadActivePolicy().policy)
    val decision = ProtectionEngine().evaluate(
      payload = SharePayload(
        id = "share:test",
        text = "ordinary text",
        mimeType = ShareIntentContract.MIME_TEXT_PLAIN,
        sourcePackage = "test",
        contentHash = "hash",
      ),
      policy = policy,
      signals = ClassificationSignals(
        categories = listOf(ClassificationSignal("Adult content", confidence = 0.95)),
      ),
    )

    assertEquals(FilterAction.BLOCK, decision.action)
    assertEquals(listOf("category-adult-content"), decision.matchedRuleIds)
  }

  @Test
  fun verifiedSnapshotRepositoryStopsTrustingExpiredSnapshot() {
    val snapshot = signedSnapshot(
      payload(versionNumber = 10, expiresAt = "2026-10-01T00:00:01Z"),
      keyPair,
    )
    var currentTime = now
    val repository = VerifiedSnapshotPolicyRepository(
      verifier = SignedPolicyVerifier(listOf(verificationKey)),
      expectedContext = expectedContext,
      clock = { currentTime },
    )

    assertEquals(PolicySnapshotVerificationStatus.VALID, repository.accept(snapshot).status)
    currentTime = Instant.parse("2026-10-01T00:00:02Z")

    val loadResult = repository.loadActivePolicy()

    assertEquals(PolicyState.DEVICE_NOT_AUTHORIZED, loadResult.state)
    assertEquals(true, loadResult.syncError)
  }

  private fun payload(
    deviceId: String = "device-1",
    versionNumber: Long,
    expiresAt: String = "2026-10-08T00:00:00Z",
    rules: List<PolicySnapshotRule> = emptyList(),
  ) = PolicySnapshotPayload(
    policyId = "policy-1",
    familyId = "family-1",
    childProfileId = "child-1",
    deviceId = deviceId,
    assignmentId = "assignment-1",
    policyVersion = "family-policy-v$versionNumber",
    versionNumber = versionNumber,
    issuedAt = "2026-10-01T00:00:00Z",
    effectiveAt = "2026-10-01T00:00:00Z",
    expiresAt = expiresAt,
    policyStatus = "ACTIVE",
    assignmentStatus = "ACTIVE",
    revoked = false,
    controlLevel = "PARENT_CONTROLLED",
    locked = true,
    categories = listOf("ADULT_CONTENT", "GAMBLING"),
    rules = rules,
  )

  private fun signedSnapshot(
    payload: PolicySnapshotPayload,
    keyPair: KeyPair,
    keyId: String = verificationKey.keyId,
  ): SignedPolicySnapshot {
    val signer = Signature.getInstance(SignedPolicyVerifier.SIGNATURE_ALGORITHM)
    signer.initSign(keyPair.private)
    signer.update(PolicySnapshotCanonicalizer.canonicalBytes(payload))
    return SignedPolicySnapshot(
      keyId = keyId,
      algorithm = SignedPolicyVerifier.SIGNATURE_ALGORITHM,
      payload = payload,
      signature = Base64.getEncoder().encodeToString(signer.sign()),
    )
  }

  private fun keyPair(): KeyPair {
    val generator = KeyPairGenerator.getInstance(SignedPolicyVerifier.KEY_ALGORITHM)
    generator.initialize(ECGenParameterSpec("secp256r1"))
    return generator.generateKeyPair()
  }
}

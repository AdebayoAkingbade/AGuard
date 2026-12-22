package ai.aguard.android.share.sync

import ai.aguard.android.share.core.FilterAction
import ai.aguard.android.share.core.PolicySnapshotCanonicalizer
import ai.aguard.android.share.core.PolicySnapshotExpectedContext
import ai.aguard.android.share.core.PolicySnapshotJsonCodec
import ai.aguard.android.share.core.PolicySnapshotPayload
import ai.aguard.android.share.core.PolicySnapshotRule
import ai.aguard.android.share.core.PolicySnapshotVerificationStatus
import ai.aguard.android.share.core.RuleType
import ai.aguard.android.share.core.SignedPolicySnapshot
import ai.aguard.android.share.core.SignedPolicyVerifier
import ai.aguard.android.share.storage.DeviceCredentialLoadResult
import ai.aguard.android.share.storage.DeviceCredentialLoadStatus
import ai.aguard.android.share.storage.DeviceCredentialStore
import ai.aguard.android.share.storage.StoredDeviceCredential
import java.security.KeyPair
import java.security.KeyPairGenerator
import java.security.Signature
import java.security.spec.ECGenParameterSpec
import java.time.Instant
import java.util.Base64
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class DeviceProtectionSyncManagerTest {
  private val now = Instant.parse("2026-10-01T00:00:00Z")
  private val keyPair = keyPair()

  private val keysJson: String
    get() = """
      {
        "activeKeyId": "prod-2026-q4",
        "verificationKeys": [
          {
            "keyId": "prod-2026-q4",
            "algorithm": "${SignedPolicyVerifier.SIGNATURE_ALGORITHM}",
            "publicKey": "${Base64.getEncoder().encodeToString(keyPair.public.encoded)}"
          }
        ]
      }
    """.trimIndent()

  @Test
  fun redeemEnrollmentStoresCredentialAndCachesVerifiedPolicy() {
    val credentialStore = RecordingCredentialStore()
    val policyCache = RecordingPolicyCache()
    val api = RecordingDeviceProtectionApi(
      enrollment = enrollment(),
      keysJson = keysJson,
      policyJson = signedPolicyJson(payload()),
    )
    val manager = manager(api, credentialStore, policyCache)

    val result = manager.redeemEnrollmentAndSync(
      RedeemEnrollmentInput(
        enrollmentId = "enrollment-1",
        oneTimeCode = "age_code",
        deviceName = "Child phone",
      ),
    )

    assertEquals(
      "status=${result.status}, verificationStatus=${result.verificationStatus}",
      DevicePolicySyncStatus.SYNCED,
      result.status,
    )
    assertEquals(
      "device-token-secret",
      credentialStore.savedCredential?.credentialToken,
    )
    assertEquals(
      "device-token-secret",
      api.requestedCredential,
    )
    assertTrue(policyCache.saved)
    assertEquals(10L, policyCache.lastTrustedVersionNumber())
  }

  @Test
  fun invalidDeviceCredentialDeletesCredentialAndClearsPolicyCache() {
    val credentialStore = RecordingCredentialStore(credential())
    val policyCache = RecordingPolicyCache()
    val api = RecordingDeviceProtectionApi(
      keysJson = keysJson,
      policyException = DeviceProtectionApiException(403, "forbidden"),
    )
    val manager = manager(api, credentialStore, policyCache)

    val result = manager.syncPolicy()

    assertEquals(
      DevicePolicySyncStatus.INVALID_CREDENTIAL,
      result.status,
    )
    assertTrue(credentialStore.deleted)
    assertTrue(policyCache.cleared)
  }

  @Test
  fun wrongDevicePolicyIsRejected() {
    val credentialStore = RecordingCredentialStore(credential())
    val policyCache = RecordingPolicyCache()
    val api = RecordingDeviceProtectionApi(
      keysJson = keysJson,
      policyJson = signedPolicyJson(
        payload(deviceId = "other-device"),
      ),
    )
    val manager = manager(api, credentialStore, policyCache)

    val result = manager.syncPolicy()

    assertEquals(
      DevicePolicySyncStatus.POLICY_REJECTED,
      result.status,
    )
    assertEquals(
      PolicySnapshotVerificationStatus.WRONG_CONTEXT,
      result.verificationStatus,
    )
    assertFalse(policyCache.saved)
    assertTrue(policyCache.syncError)
  }

  @Test
  fun networkFailureKeepsCredentialAndMarksSyncError() {
    val credentialStore = RecordingCredentialStore(credential())
    val policyCache = RecordingPolicyCache()
    val api = RecordingDeviceProtectionApi(
      keysException = RuntimeException("offline"),
    )
    val manager = manager(api, credentialStore, policyCache)

    val result = manager.syncPolicy()

    assertEquals(
      DevicePolicySyncStatus.NETWORK_UNAVAILABLE,
      result.status,
    )
    assertFalse(credentialStore.deleted)
    assertTrue(policyCache.syncError)
  }

  @Test
  fun expiredCredentialFailsClosedAndClearsPolicyCache() {
    val credentialStore = RecordingCredentialStore(
      credential(expiresAt = "2026-09-30T00:00:00Z"),
    )
    val policyCache = RecordingPolicyCache()
    val manager = manager(
      RecordingDeviceProtectionApi(),
      credentialStore,
      policyCache,
    )

    val result = manager.syncPolicy()

    assertEquals(
      DevicePolicySyncStatus.EXPIRED_CREDENTIAL,
      result.status,
    )
    assertTrue(credentialStore.deleted)
    assertTrue(policyCache.cleared)
  }

  private fun manager(
    api: DeviceProtectionApi,
    credentialStore: DeviceCredentialStore,
    policyCache: RecordingPolicyCache,
  ): DeviceProtectionSyncManager {
    return DeviceProtectionSyncManager(
      api = api,
      credentialStore = credentialStore,
      policyCache = policyCache,
      clock = { now },
    )
  }

  private fun enrollment() = DeviceEnrollmentResult(
    deviceId = "device-1",
    familyId = "family-1",
    childProfileId = "child-1",
    credentialToken = "device-token-secret",
    credentialExpiresAt = "2026-10-08T00:00:00Z",
  )

  private fun credential(
    expiresAt: String = "2026-10-08T00:00:00Z",
  ) = StoredDeviceCredential(
    deviceId = "device-1",
    familyId = "family-1",
    childProfileId = "child-1",
    credentialToken = "device-token-secret",
    credentialExpiresAt = expiresAt,
  )

  private fun payload(
    deviceId: String = "device-1",
  ) = PolicySnapshotPayload(
    policyId = "policy-1",
    familyId = "family-1",
    childProfileId = "child-1",
    deviceId = deviceId,
    assignmentId = "assignment-1",
    policyVersion = "family-policy-v10",
    versionNumber = 10,
    issuedAt = "2026-10-01T00:00:00Z",
    effectiveAt = "2026-10-01T00:00:00Z",
    expiresAt = "2026-10-08T00:00:00Z",
    policyStatus = "ACTIVE",
    assignmentStatus = "ACTIVE",
    revoked = false,
    controlLevel = "PARENT_CONTROLLED",
    locked = true,
    categories = listOf("ADULT_CONTENT"),
    rules = listOf(
      PolicySnapshotRule(
        id = "category-adult-content",
        type = RuleType.CATEGORY.name,
        value = "Adult content",
        normalizedValue = "adult content",
        action = FilterAction.BLOCK.name,
        threshold = 0.8,
        priority = 500,
      ),
    ),
  )

  private fun signedPolicyJson(
    payload: PolicySnapshotPayload,
  ): String {
    val signature = Signature.getInstance(
      SignedPolicyVerifier.SIGNATURE_ALGORITHM,
    )
    signature.initSign(keyPair.private)
    signature.update(
      PolicySnapshotCanonicalizer.canonicalBytes(payload),
    )

    val encodedSignature = Base64.getEncoder().encodeToString(
      signature.sign(),
    )

    return """
      {
        "signedSnapshot": {
          "keyId": "prod-2026-q4",
          "algorithm": "${SignedPolicyVerifier.SIGNATURE_ALGORITHM}",
          "payload": ${payload.toJson()},
          "signature": "$encodedSignature"
        }
      }
    """.trimIndent()
  }

  private fun PolicySnapshotPayload.toJson(): String {
    val categoriesJson = categories.joinToString(
      prefix = "[",
      postfix = "]",
    ) {
      "\"${escapeJson(it)}\""
    }

    val rulesJson = rules.joinToString(
      prefix = "[",
      postfix = "]",
    ) {
      it.toJson()
    }

    return """
      {
        "policyId": "${escapeJson(policyId)}",
        "familyId": "${escapeJson(familyId)}",
        "childProfileId": "${escapeJson(childProfileId)}",
        "deviceId": "${escapeJson(deviceId)}",
        "assignmentId": "${escapeJson(assignmentId)}",
        "policyVersion": "${escapeJson(policyVersion)}",
        "versionNumber": $versionNumber,
        "issuedAt": "${escapeJson(issuedAt)}",
        "effectiveAt": "${escapeJson(effectiveAt)}",
        "expiresAt": ${expiresAt?.let { "\"${escapeJson(it)}\"" } ?: "null"},
        "policyStatus": "${escapeJson(policyStatus)}",
        "assignmentStatus": "${escapeJson(assignmentStatus)}",
        "revoked": $revoked,
        "controlLevel": "${escapeJson(controlLevel)}",
        "locked": $locked,
        "categories": $categoriesJson,
        "rules": $rulesJson
      }
    """.trimIndent()
  }

  private fun PolicySnapshotRule.toJson(): String {
    val thresholdJson = threshold?.toString() ?: "null"
    val priorityJson = priority?.toString() ?: "null"

    val platformScopeJson = platformScope.joinToString(
      prefix = "[",
      postfix = "]",
    ) {
      "\"${escapeJson(it)}\""
    }

    return """
      {
        "id": "${escapeJson(id)}",
        "type": "${escapeJson(type)}",
        "value": "${escapeJson(value)}",
        "normalizedValue": "${escapeJson(normalizedValue)}",
        "action": "${escapeJson(action)}",
        "threshold": $thresholdJson,
        "priority": $priorityJson,
        "enabled": $enabled,
        "platformScope": $platformScopeJson
      }
    """.trimIndent()
  }

  private fun escapeJson(value: String): String {
    return value
      .replace("\\", "\\\\")
      .replace("\"", "\\\"")
      .replace("\b", "\\b")
      .replace("\u000C", "\\f")
      .replace("\n", "\\n")
      .replace("\r", "\\r")
      .replace("\t", "\\t")
  }

  private fun keyPair(): KeyPair {
    val generator = KeyPairGenerator.getInstance(
      SignedPolicyVerifier.KEY_ALGORITHM,
    )
    generator.initialize(
      ECGenParameterSpec("secp256r1"),
    )
    return generator.generateKeyPair()
  }

  private class RecordingCredentialStore(
    private var current: StoredDeviceCredential? = null,
  ) : DeviceCredentialStore {
    var savedCredential: StoredDeviceCredential? = null
    var deleted = false

    override fun save(credential: StoredDeviceCredential) {
      current = credential
      savedCredential = credential
    }

    override fun load(
      now: Instant,
    ): DeviceCredentialLoadResult {
      val credential = current
        ?: return DeviceCredentialLoadResult(
          DeviceCredentialLoadStatus.MISSING,
        )

      if (credential.expiredAt(now)) {
        return DeviceCredentialLoadResult(
          DeviceCredentialLoadStatus.EXPIRED,
        )
      }

      return DeviceCredentialLoadResult(
        DeviceCredentialLoadStatus.PRESENT,
        credential,
      )
    }

    override fun delete() {
      deleted = true
      current = null
    }
  }

  private class RecordingPolicyCache(
    private var trustedVersion: Long = 0,
  ) : VerifiedPolicyCache {
    var saved = false
    var syncError = false
    var cleared = false

    override fun lastTrustedVersionNumber(): Long = trustedVersion

    override fun saveVerifiedPolicy(
      credential: StoredDeviceCredential,
      verificationKeysJson: String,
      policySyncJson: String,
      snapshot: SignedPolicySnapshot,
    ) {
      saved = true
      syncError = false
      trustedVersion = snapshot.payload.versionNumber
    }

    override fun markSyncError() {
      syncError = true
    }

    override fun clear() {
      cleared = true
      syncError = true
    }
  }

  private class RecordingDeviceProtectionApi(
    private val enrollment: DeviceEnrollmentResult? = null,
    private val keysJson: String = "{}",
    private val policyJson: String = "{}",
    private val keysException: RuntimeException? = null,
    private val policyException: RuntimeException? = null,
  ) : DeviceProtectionApi {
    var requestedCredential = ""

    override fun redeemEnrollment(
      input: RedeemEnrollmentInput,
    ): DeviceEnrollmentResult {
      return enrollment
        ?: throw DeviceProtectionApiException(
          400,
          "invalid enrollment",
        )
    }

    override fun fetchPolicySigningKeysJson(): String {
      keysException?.let { throw it }
      return keysJson
    }

    override fun fetchDevicePolicyJson(
      deviceCredential: String,
    ): String {
      requestedCredential = deviceCredential
      policyException?.let { throw it }
      return policyJson
    }
  }
}
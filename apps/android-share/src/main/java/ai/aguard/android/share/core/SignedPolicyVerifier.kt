package ai.aguard.android.share.core

import java.nio.charset.StandardCharsets
import java.security.KeyFactory
import java.security.Signature
import java.security.spec.X509EncodedKeySpec
import java.time.Instant
import java.util.Base64

data class PolicySnapshotExpectedContext(
  val familyId: String,
  val childProfileId: String,
  val deviceId: String,
  val minimumVersionNumber: Long,
)

enum class PolicySnapshotVerificationStatus {
  VALID,
  UNKNOWN_KEY,
  INVALID_SIGNATURE,
  WRONG_CONTEXT,
  ROLLBACK,
  EXPIRED,
}

data class PolicySnapshotVerificationResult(
  val status: PolicySnapshotVerificationStatus,
  val message: String,
) {
  val valid: Boolean = status == PolicySnapshotVerificationStatus.VALID
}

class SignedPolicyVerifier(
  verificationKeys: List<PolicyVerificationKey>,
) {
  private val keysById = verificationKeys.associateBy { it.keyId }

  fun verify(
    snapshot: SignedPolicySnapshot,
    expectedContext: PolicySnapshotExpectedContext,
    now: Instant,
  ): PolicySnapshotVerificationResult {
    val key = keysById[snapshot.keyId]
      ?: return result(
        PolicySnapshotVerificationStatus.UNKNOWN_KEY,
        "Policy snapshot was signed by an unknown key.",
      )

    if (
      snapshot.payload.familyId != expectedContext.familyId ||
      snapshot.payload.childProfileId != expectedContext.childProfileId ||
      snapshot.payload.deviceId != expectedContext.deviceId
    ) {
      return result(
        PolicySnapshotVerificationStatus.WRONG_CONTEXT,
        "Policy snapshot does not belong to this device.",
      )
    }

    if (snapshot.payload.versionNumber < expectedContext.minimumVersionNumber) {
      return result(
        PolicySnapshotVerificationStatus.ROLLBACK,
        "Policy snapshot is older than the last trusted policy.",
      )
    }

    val expiresAt = snapshot.payload.expiresAt?.let { Instant.parse(it) }
    if (expiresAt != null && expiresAt.isBefore(now)) {
      return result(
        PolicySnapshotVerificationStatus.EXPIRED,
        "Policy snapshot has expired.",
      )
    }

    return try {
      val publicKey = KeyFactory.getInstance(KEY_ALGORITHM)
        .generatePublic(X509EncodedKeySpec(Base64.getDecoder().decode(key.publicKey)))
      val verifier = Signature.getInstance(snapshot.algorithm)
      verifier.initVerify(publicKey)
      verifier.update(PolicySnapshotCanonicalizer.canonicalBytes(snapshot.payload))
      if (verifier.verify(Base64.getDecoder().decode(snapshot.signature))) {
        result(PolicySnapshotVerificationStatus.VALID, "Policy snapshot is valid.")
      } else {
        result(PolicySnapshotVerificationStatus.INVALID_SIGNATURE, "Policy snapshot signature is invalid.")
      }
    } catch (_: Exception) {
      result(PolicySnapshotVerificationStatus.INVALID_SIGNATURE, "Policy snapshot signature could not be verified.")
    }
  }

  private fun result(status: PolicySnapshotVerificationStatus, message: String) =
    PolicySnapshotVerificationResult(status, message)

  companion object {
    const val KEY_ALGORITHM = "EC"
    const val SIGNATURE_ALGORITHM = "SHA256withECDSA"
  }
}

class VerifiedPolicySnapshotCache(
  private val verifier: SignedPolicyVerifier,
  private val expectedContext: PolicySnapshotExpectedContext,
) {
  private var lastTrustedSnapshot: SignedPolicySnapshot? = null

  fun accept(snapshot: SignedPolicySnapshot, now: Instant): PolicySnapshotVerificationResult {
    val minimumVersion = lastTrustedSnapshot?.payload?.versionNumber ?: expectedContext.minimumVersionNumber
    val result = verifier.verify(
      snapshot,
      expectedContext.copy(minimumVersionNumber = minimumVersion),
      now,
    )
    if (result.valid) {
      lastTrustedSnapshot = snapshot
    }
    return result
  }

  fun current(): SignedPolicySnapshot? = lastTrustedSnapshot
}

object PolicySnapshotCanonicalizer {
  private const val VERSION_HEADER = "AGUARD_POLICY_SNAPSHOT_V1"

  fun canonicalBytes(payload: PolicySnapshotPayload): ByteArray =
    canonicalString(payload).toByteArray(StandardCharsets.UTF_8)

  fun canonicalString(payload: PolicySnapshotPayload): String = buildString {
    append(VERSION_HEADER).append('\n')
    line("assignmentId", payload.assignmentId)
    line("assignmentStatus", payload.assignmentStatus)
    line("categories", payload.categories.sorted().joinToString(","))
    line("childProfileId", payload.childProfileId)
    line("controlLevel", payload.controlLevel)
    line("deviceId", payload.deviceId)
    line("effectiveAt", payload.effectiveAt)
    line("expiresAt", payload.expiresAt.orEmpty())
    line("familyId", payload.familyId)
    line("issuedAt", payload.issuedAt)
    line("locked", payload.locked.toString())
    line("policyId", payload.policyId)
    line("policyStatus", payload.policyStatus)
    line("policyVersion", payload.policyVersion)
    line("revoked", payload.revoked.toString())
    line("versionNumber", payload.versionNumber.toString())
    line("rules.count", payload.rules.size.toString())
    payload.rules.sortedBy { it.id }.forEach { rule ->
      val prefix = "rule.${encoded(rule.id)}."
      line("${prefix}action", rule.action)
      line("${prefix}enabled", rule.enabled.toString())
      line("${prefix}normalizedValue", rule.normalizedValue)
      line("${prefix}platformScope", rule.platformScope.sorted().joinToString(","))
      line("${prefix}priority", rule.priority?.toString().orEmpty())
      line("${prefix}threshold", rule.threshold?.toString().orEmpty())
      line("${prefix}type", rule.type)
      line("${prefix}value", rule.value)
    }
  }

  private fun StringBuilder.line(key: String, value: String) {
    append(key).append('=').append(encoded(value)).append('\n')
  }

  private fun encoded(value: String): String =
    Base64.getUrlEncoder()
      .withoutPadding()
      .encodeToString(value.toByteArray(StandardCharsets.UTF_8))
}

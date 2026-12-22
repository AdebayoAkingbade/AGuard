package ai.aguard.android.share.sync

import ai.aguard.android.share.core.PolicySnapshotExpectedContext
import ai.aguard.android.share.core.PolicySnapshotJsonCodec
import ai.aguard.android.share.core.PolicySnapshotVerificationStatus
import ai.aguard.android.share.core.SignedPolicyVerifier
import ai.aguard.android.share.storage.DeviceCredentialLoadStatus
import ai.aguard.android.share.storage.DeviceCredentialStore
import ai.aguard.android.share.storage.StoredDeviceCredential
import java.time.Instant

enum class DevicePolicySyncStatus {
  SYNCED,
  MISSING_CREDENTIAL,
  EXPIRED_CREDENTIAL,
  CORRUPTED_CREDENTIAL,
  INVALID_CREDENTIAL,
  NETWORK_UNAVAILABLE,
  POLICY_REJECTED,
}

data class DevicePolicySyncResult(
  val status: DevicePolicySyncStatus,
  val verificationStatus: PolicySnapshotVerificationStatus? = null,
) {
  val synced: Boolean = status == DevicePolicySyncStatus.SYNCED
}

class DeviceProtectionSyncManager(
  private val api: DeviceProtectionApi,
  private val credentialStore: DeviceCredentialStore,
  private val policyCache: VerifiedPolicyCache,
  private val clock: () -> Instant = { Instant.now() },
) {
  fun redeemEnrollmentAndSync(input: RedeemEnrollmentInput): DevicePolicySyncResult {
    val enrollment = try {
      api.redeemEnrollment(input)
    } catch (_: DeviceProtectionApiException) {
      return DevicePolicySyncResult(DevicePolicySyncStatus.INVALID_CREDENTIAL)
    } catch (_: Exception) {
      return DevicePolicySyncResult(DevicePolicySyncStatus.NETWORK_UNAVAILABLE)
    }

    credentialStore.save(
      StoredDeviceCredential(
        deviceId = enrollment.deviceId,
        familyId = enrollment.familyId,
        childProfileId = enrollment.childProfileId,
        credentialToken = enrollment.credentialToken,
        credentialExpiresAt = enrollment.credentialExpiresAt,
      ),
    )
    return syncPolicy()
  }

  fun syncPolicy(): DevicePolicySyncResult {
    val credentialResult = credentialStore.load(clock())
    val credential = credentialResult.credential
    when (credentialResult.status) {
      DeviceCredentialLoadStatus.MISSING -> return DevicePolicySyncResult(DevicePolicySyncStatus.MISSING_CREDENTIAL)
      DeviceCredentialLoadStatus.CORRUPTED -> {
        credentialStore.delete()
        policyCache.clear()
        return DevicePolicySyncResult(DevicePolicySyncStatus.CORRUPTED_CREDENTIAL)
      }
      DeviceCredentialLoadStatus.EXPIRED -> {
        credentialStore.delete()
        policyCache.clear()
        return DevicePolicySyncResult(DevicePolicySyncStatus.EXPIRED_CREDENTIAL)
      }
      DeviceCredentialLoadStatus.PRESENT -> Unit
    }
    requireNotNull(credential)

    val keysJson: String
    val policyJson: String
    try {
      keysJson = api.fetchPolicySigningKeysJson()
      policyJson = api.fetchDevicePolicyJson(credential.credentialToken)
    } catch (exception: DeviceProtectionApiException) {
      if (exception.statusCode == 401 || exception.statusCode == 403) {
        credentialStore.delete()
        policyCache.clear()
        return DevicePolicySyncResult(DevicePolicySyncStatus.INVALID_CREDENTIAL)
      }
      policyCache.markSyncError()
      return DevicePolicySyncResult(DevicePolicySyncStatus.NETWORK_UNAVAILABLE)
    } catch (_: Exception) {
      policyCache.markSyncError()
      return DevicePolicySyncResult(DevicePolicySyncStatus.NETWORK_UNAVAILABLE)
    }

    val verificationKeys = runCatching {
      PolicySnapshotJsonCodec.parseVerificationKeys(keysJson)
    }.getOrElse {
      policyCache.markSyncError()
      return DevicePolicySyncResult(DevicePolicySyncStatus.POLICY_REJECTED)
    }
    val snapshot = runCatching {
      PolicySnapshotJsonCodec.parseSignedPolicySnapshot(policyJson)
    }.getOrElse {
      policyCache.markSyncError()
      return DevicePolicySyncResult(DevicePolicySyncStatus.POLICY_REJECTED)
    }

    val result = SignedPolicyVerifier(verificationKeys).verify(
      snapshot = snapshot,
      expectedContext = PolicySnapshotExpectedContext(
        familyId = credential.familyId,
        childProfileId = credential.childProfileId,
        deviceId = credential.deviceId,
        minimumVersionNumber = policyCache.lastTrustedVersionNumber(),
      ),
      now = clock(),
    )
    if (!result.valid) {
      policyCache.markSyncError()
      return DevicePolicySyncResult(
        status = DevicePolicySyncStatus.POLICY_REJECTED,
        verificationStatus = result.status,
      )
    }

    policyCache.saveVerifiedPolicy(
      credential = credential,
      verificationKeysJson = keysJson,
      policySyncJson = policyJson,
      snapshot = snapshot,
    )
    return DevicePolicySyncResult(DevicePolicySyncStatus.SYNCED, result.status)
  }
}

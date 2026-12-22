package ai.aguard.android.share.storage

import ai.aguard.android.share.core.PolicyLoadResult
import ai.aguard.android.share.core.PolicyRepository
import ai.aguard.android.share.core.PolicySnapshotExpectedContext
import ai.aguard.android.share.core.PolicySnapshotJsonCodec
import ai.aguard.android.share.core.PolicyState
import ai.aguard.android.share.core.SignedPolicySnapshotMapper
import ai.aguard.android.share.core.SignedPolicyVerifier
import android.content.SharedPreferences
import java.time.Instant
import kotlin.math.max

class SharedPreferencesVerifiedPolicyRepository(
  private val preferences: SharedPreferences,
  private val clock: () -> Instant = { Instant.now() },
) : PolicyRepository {
  override fun loadActivePolicy(): PolicyLoadResult {
    val expectedContext = expectedContext()
      ?: return PolicyLoadResult(
        policy = null,
        state = PolicyState.NO_POLICY,
        signedIn = false,
        syncError = false,
      )

    val verificationKeysJson = preferences.getString(KEY_VERIFICATION_KEYS_JSON, null)
    val snapshotJson = preferences.getString(KEY_SIGNED_POLICY_SNAPSHOT_JSON, null)
    if (verificationKeysJson.isNullOrBlank() || snapshotJson.isNullOrBlank()) {
      return unavailableSignedPolicyResult()
    }

    val verificationKeys = runCatching {
      PolicySnapshotJsonCodec.parseVerificationKeys(verificationKeysJson)
    }.getOrElse {
      return unavailableSignedPolicyResult()
    }
    val snapshot = runCatching {
      PolicySnapshotJsonCodec.parseSignedPolicySnapshot(snapshotJson)
    }.getOrElse {
      return unavailableSignedPolicyResult()
    }

    val minimumVersion = max(
      expectedContext.minimumVersionNumber,
      preferences.getLong(KEY_LAST_TRUSTED_VERSION_NUMBER, expectedContext.minimumVersionNumber),
    )
    val result = SignedPolicyVerifier(verificationKeys).verify(
      snapshot = snapshot,
      expectedContext = expectedContext.copy(minimumVersionNumber = minimumVersion),
      now = clock(),
    )
    if (!result.valid) {
      return unavailableSignedPolicyResult()
    }

    preferences.edit()
      .putLong(KEY_LAST_TRUSTED_VERSION_NUMBER, snapshot.payload.versionNumber)
      .apply()
    val policy = SignedPolicySnapshotMapper.toProtectionPolicy(snapshot)
    return PolicyLoadResult(
      policy = policy,
      state = policy.state,
      signedIn = true,
      syncError = preferences.getBoolean(KEY_SYNC_ERROR, false),
    )
  }

  private fun expectedContext(): PolicySnapshotExpectedContext? {
    val familyId = preferences.getString(KEY_FAMILY_ID, null)?.takeIf(String::isNotBlank)
    val childProfileId = preferences.getString(KEY_CHILD_PROFILE_ID, null)?.takeIf(String::isNotBlank)
    val deviceId = preferences.getString(KEY_DEVICE_ID, null)?.takeIf(String::isNotBlank)
    if (familyId == null || childProfileId == null || deviceId == null) {
      return null
    }
    return PolicySnapshotExpectedContext(
      familyId = familyId,
      childProfileId = childProfileId,
      deviceId = deviceId,
      minimumVersionNumber = preferences.getLong(KEY_MINIMUM_VERSION_NUMBER, 0),
    )
  }

  private fun unavailableSignedPolicyResult(): PolicyLoadResult {
    return PolicyLoadResult(
      policy = null,
      state = PolicyState.DEVICE_NOT_AUTHORIZED,
      signedIn = true,
      syncError = true,
    )
  }

  companion object {
    const val KEY_FAMILY_ID = "signed_policy.family_id"
    const val KEY_CHILD_PROFILE_ID = "signed_policy.child_profile_id"
    const val KEY_DEVICE_ID = "signed_policy.device_id"
    const val KEY_MINIMUM_VERSION_NUMBER = "signed_policy.minimum_version_number"
    const val KEY_LAST_TRUSTED_VERSION_NUMBER = "signed_policy.last_trusted_version_number"
    const val KEY_VERIFICATION_KEYS_JSON = "signed_policy.verification_keys_json"
    const val KEY_SIGNED_POLICY_SNAPSHOT_JSON = "signed_policy.snapshot_json"
    const val KEY_SYNC_ERROR = "signed_policy.sync_error"
  }
}

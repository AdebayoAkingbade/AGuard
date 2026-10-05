package ai.aguard.android.share.storage

import ai.aguard.android.share.core.SignedPolicySnapshot
import ai.aguard.android.share.sync.VerifiedPolicyCache
import android.content.SharedPreferences

class SharedPreferencesVerifiedPolicyCache(
  private val preferences: SharedPreferences,
) : VerifiedPolicyCache {
  override fun lastTrustedVersionNumber(): Long {
    return preferences.getLong(
      SharedPreferencesVerifiedPolicyRepository.KEY_LAST_TRUSTED_VERSION_NUMBER,
      preferences.getLong(SharedPreferencesVerifiedPolicyRepository.KEY_MINIMUM_VERSION_NUMBER, 0),
    )
  }

  override fun saveVerifiedPolicy(
    credential: StoredDeviceCredential,
    verificationKeysJson: String,
    policySyncJson: String,
    snapshot: SignedPolicySnapshot,
  ) {
    preferences.edit()
      .putString(SharedPreferencesVerifiedPolicyRepository.KEY_FAMILY_ID, credential.familyId)
      .putString(SharedPreferencesVerifiedPolicyRepository.KEY_CHILD_PROFILE_ID, credential.childProfileId)
      .putString(SharedPreferencesVerifiedPolicyRepository.KEY_DEVICE_ID, credential.deviceId)
      .putString(SharedPreferencesVerifiedPolicyRepository.KEY_VERIFICATION_KEYS_JSON, verificationKeysJson)
      .putString(SharedPreferencesVerifiedPolicyRepository.KEY_SIGNED_POLICY_SNAPSHOT_JSON, policySyncJson)
      .putLong(SharedPreferencesVerifiedPolicyRepository.KEY_LAST_TRUSTED_VERSION_NUMBER, snapshot.payload.versionNumber)
      .putBoolean(SharedPreferencesVerifiedPolicyRepository.KEY_SYNC_ERROR, false)
      .apply()
  }

  override fun markSyncError() {
    preferences.edit()
      .putBoolean(SharedPreferencesVerifiedPolicyRepository.KEY_SYNC_ERROR, true)
      .apply()
  }

  override fun clear() {
    preferences.edit()
      .remove(SharedPreferencesVerifiedPolicyRepository.KEY_VERIFICATION_KEYS_JSON)
      .remove(SharedPreferencesVerifiedPolicyRepository.KEY_SIGNED_POLICY_SNAPSHOT_JSON)
      .putBoolean(SharedPreferencesVerifiedPolicyRepository.KEY_SYNC_ERROR, true)
      .apply()
  }
}

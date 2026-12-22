package ai.aguard.android.share.storage

import java.time.Instant

data class StoredDeviceCredential(
  val deviceId: String,
  val familyId: String,
  val childProfileId: String,
  val credentialToken: String,
  val credentialExpiresAt: String,
) {
  fun expiredAt(now: Instant): Boolean {
    return runCatching { !Instant.parse(credentialExpiresAt).isAfter(now) }.getOrDefault(true)
  }
}

enum class DeviceCredentialLoadStatus {
  PRESENT,
  MISSING,
  CORRUPTED,
  EXPIRED,
}

data class DeviceCredentialLoadResult(
  val status: DeviceCredentialLoadStatus,
  val credential: StoredDeviceCredential? = null,
) {
  val usable: Boolean = status == DeviceCredentialLoadStatus.PRESENT && credential != null
}

interface DeviceCredentialStore {
  fun save(credential: StoredDeviceCredential)
  fun load(now: Instant = Instant.now()): DeviceCredentialLoadResult
  fun delete()
}

interface KeyValueStore {
  fun getString(key: String): String?
  fun putString(key: String, value: String)
  fun remove(key: String)
}

interface CredentialCipher {
  fun encrypt(plainText: String): String
  fun decrypt(cipherText: String): String
}

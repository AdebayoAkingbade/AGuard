package ai.aguard.android.share.storage

import org.json.JSONObject
import java.time.Instant

class SecureDeviceCredentialStore(
  private val store: KeyValueStore,
  private val cipher: CredentialCipher,
) : DeviceCredentialStore {
  override fun save(credential: StoredDeviceCredential) {
    val plainText = JSONObject()
      .put("deviceId", credential.deviceId)
      .put("familyId", credential.familyId)
      .put("childProfileId", credential.childProfileId)
      .put("credentialToken", credential.credentialToken)
      .put("credentialExpiresAt", credential.credentialExpiresAt)
      .toString()
    store.putString(KEY_ENCRYPTED_CREDENTIAL, cipher.encrypt(plainText))
  }

  override fun load(now: Instant): DeviceCredentialLoadResult {
    val encrypted = store.getString(KEY_ENCRYPTED_CREDENTIAL)
      ?: return DeviceCredentialLoadResult(DeviceCredentialLoadStatus.MISSING)
    val credential = runCatching {
      val decoded = JSONObject(cipher.decrypt(encrypted))
      StoredDeviceCredential(
        deviceId = decoded.getString("deviceId"),
        familyId = decoded.getString("familyId"),
        childProfileId = decoded.getString("childProfileId"),
        credentialToken = decoded.getString("credentialToken"),
        credentialExpiresAt = decoded.getString("credentialExpiresAt"),
      )
    }.getOrElse {
      return DeviceCredentialLoadResult(DeviceCredentialLoadStatus.CORRUPTED)
    }

    if (credential.expiredAt(now)) {
      return DeviceCredentialLoadResult(DeviceCredentialLoadStatus.EXPIRED)
    }
    return DeviceCredentialLoadResult(DeviceCredentialLoadStatus.PRESENT, credential)
  }

  override fun delete() {
    store.remove(KEY_ENCRYPTED_CREDENTIAL)
  }

  companion object {
    const val KEY_ENCRYPTED_CREDENTIAL = "device_credential.encrypted.v1"
  }
}

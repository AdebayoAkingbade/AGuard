package ai.aguard.android.share.storage

import java.time.Instant
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SecureDeviceCredentialStoreTest {
  private val memory = MemoryKeyValueStore()
  private val cipher = ReversingCipher()
  private val store = SecureDeviceCredentialStore(memory, cipher)
  private val now = Instant.parse("2026-10-01T00:00:00Z")

  @Test
  fun storesAndRetrievesCredential() {
    store.save(credential())

    val result = store.load(now)

    assertEquals(DeviceCredentialLoadStatus.PRESENT, result.status)
    assertEquals("device-token-secret", result.credential?.credentialToken)
  }

  @Test
  fun deletesCredential() {
    store.save(credential())
    store.delete()

    val result = store.load(now)

    assertEquals(DeviceCredentialLoadStatus.MISSING, result.status)
  }

  @Test
  fun reportsMissingCredential() {
    val result = store.load(now)

    assertEquals(DeviceCredentialLoadStatus.MISSING, result.status)
  }

  @Test
  fun reportsCorruptedCredential() {
    memory.putString(SecureDeviceCredentialStore.KEY_ENCRYPTED_CREDENTIAL, "not-decryptable")

    val result = store.load(now)

    assertEquals(DeviceCredentialLoadStatus.CORRUPTED, result.status)
  }

  @Test
  fun reportsExpiredCredential() {
    store.save(credential(expiresAt = "2026-09-30T00:00:00Z"))

    val result = store.load(now)

    assertEquals(DeviceCredentialLoadStatus.EXPIRED, result.status)
  }

  @Test
  fun replacesCredential() {
    store.save(credential(token = "old-token"))
    store.save(credential(token = "replacement-token"))

    val result = store.load(now)

    assertEquals(DeviceCredentialLoadStatus.PRESENT, result.status)
    assertEquals("replacement-token", result.credential?.credentialToken)
  }

  @Test
  fun doesNotPersistPlaintextCredential() {
    store.save(credential())

    val persisted = memory.getString(SecureDeviceCredentialStore.KEY_ENCRYPTED_CREDENTIAL)

    assertFalse(persisted.orEmpty().contains("device-token-secret"))
    assertTrue(persisted.orEmpty().isNotBlank())
  }

  private fun credential(
    token: String = "device-token-secret",
    expiresAt: String = "2026-10-08T00:00:00Z",
  ): StoredDeviceCredential {
    return StoredDeviceCredential(
      deviceId = "device-1",
      familyId = "family-1",
      childProfileId = "child-1",
      credentialToken = token,
      credentialExpiresAt = expiresAt,
    )
  }

  private class MemoryKeyValueStore : KeyValueStore {
    private val values = mutableMapOf<String, String>()

    override fun getString(key: String): String? = values[key]

    override fun putString(key: String, value: String) {
      values[key] = value
    }

    override fun remove(key: String) {
      values.remove(key)
    }
  }

  private class ReversingCipher : CredentialCipher {
    override fun encrypt(plainText: String): String {
      return "encrypted:${plainText.reversed()}"
    }

    override fun decrypt(cipherText: String): String {
      if (!cipherText.startsWith("encrypted:")) {
        throw IllegalArgumentException("bad ciphertext")
      }
      return cipherText.removePrefix("encrypted:").reversed()
    }
  }
}

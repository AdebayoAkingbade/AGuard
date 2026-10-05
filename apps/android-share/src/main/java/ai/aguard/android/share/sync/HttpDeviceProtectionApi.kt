package ai.aguard.android.share.sync

import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

class HttpDeviceProtectionApi(
  private val baseUrl: String,
  private val connectTimeoutMillis: Int = 5_000,
  private val readTimeoutMillis: Int = 8_000,
) : DeviceProtectionApi {
  override fun redeemEnrollment(input: RedeemEnrollmentInput): DeviceEnrollmentResult {
    val body = JSONObject()
      .put("enrollmentId", input.enrollmentId)
      .put("oneTimeCode", input.oneTimeCode)
      .put("deviceName", input.deviceName)
      .put("platform", input.platform)
      .put("surface", input.surface)
      .apply {
        if (!input.devicePublicKey.isNullOrBlank()) {
          put("devicePublicKey", input.devicePublicKey)
        }
      }
      .toString()
    val response = request(
      path = "/api/v1/device/enrollments/redeem",
      method = "POST",
      body = body,
    )
    val json = JSONObject(response)
    return DeviceEnrollmentResult(
      deviceId = json.getString("deviceId"),
      familyId = json.getString("familyId"),
      childProfileId = json.getString("childProfileId"),
      credentialToken = json.getString("credentialToken"),
      credentialExpiresAt = json.getString("credentialExpiresAt"),
    )
  }

  override fun fetchPolicySigningKeysJson(): String {
    return request(
      path = "/api/v1/device/policy-signing-keys",
      method = "GET",
    )
  }

  override fun fetchDevicePolicyJson(deviceCredential: String): String {
    return request(
      path = "/api/v1/device/policy",
      method = "GET",
      headers = mapOf("x-aguard-device-token" to deviceCredential),
    )
  }

  private fun request(
    path: String,
    method: String,
    body: String? = null,
    headers: Map<String, String> = emptyMap(),
  ): String {
    val normalizedBase = baseUrl.trimEnd('/')
    val connection = (URL("$normalizedBase$path").openConnection() as HttpURLConnection).apply {
      requestMethod = method
      connectTimeout = connectTimeoutMillis
      readTimeout = readTimeoutMillis
      setRequestProperty("accept", "application/json")
      headers.forEach { (name, value) -> setRequestProperty(name, value) }
      if (body != null) {
        doOutput = true
        setRequestProperty("content-type", "application/json")
        outputStream.use { stream ->
          stream.write(body.toByteArray(Charsets.UTF_8))
        }
      }
    }

    val status = connection.responseCode
    if (status !in 200..299) {
      connection.disconnect()
      throw DeviceProtectionApiException(status, "Device protection request failed.")
    }

    return connection.inputStream.bufferedReader(Charsets.UTF_8).use { reader -> reader.readText() }
      .also { connection.disconnect() }
  }
}

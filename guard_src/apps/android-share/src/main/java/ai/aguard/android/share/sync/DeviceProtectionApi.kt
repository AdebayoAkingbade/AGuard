package ai.aguard.android.share.sync

data class RedeemEnrollmentInput(
  val enrollmentId: String,
  val oneTimeCode: String,
  val deviceName: String,
  val platform: String = "ANDROID",
  val surface: String = "ANDROID_SHARE",
  val devicePublicKey: String? = null,
)

data class DeviceEnrollmentResult(
  val deviceId: String,
  val familyId: String,
  val childProfileId: String,
  val credentialToken: String,
  val credentialExpiresAt: String,
)

class DeviceProtectionApiException(
  val statusCode: Int,
  message: String,
) : RuntimeException(message)

interface DeviceProtectionApi {
  fun redeemEnrollment(input: RedeemEnrollmentInput): DeviceEnrollmentResult
  fun fetchPolicySigningKeysJson(): String
  fun fetchDevicePolicyJson(deviceCredential: String): String
}

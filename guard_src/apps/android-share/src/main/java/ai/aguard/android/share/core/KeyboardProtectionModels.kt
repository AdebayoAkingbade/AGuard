package ai.aguard.android.share.core

enum class KeyboardDecisionReason {
  ALLOWED,
  EMPTY_TEXT,
  SENSITIVE_FIELD_EXCLUDED,
  DEBOUNCED,
  POLICY_UNAVAILABLE,
  POLICY_MATCH,
}

data class KeyboardFieldMetadata(
  val packageName: String? = null,
  val inputType: Int? = null,
  val hintText: String? = null,
  val fieldId: String? = null,
  val autofillHints: List<String> = emptyList(),
)

data class KeyboardInputSnapshot(
  val text: String,
  val metadata: KeyboardFieldMetadata = KeyboardFieldMetadata(),
  val nowEpochMillis: Long,
)

data class KeyboardProtectionResult(
  val action: FilterAction,
  val title: String?,
  val message: String?,
  val showContinue: Boolean,
  val evaluated: Boolean,
  val reason: KeyboardDecisionReason,
  val contentHash: String? = null,
)

object AndroidInputTypeBits {
  const val TYPE_MASK_CLASS = 0x0000000f
  const val TYPE_CLASS_TEXT = 0x00000001
  const val TYPE_CLASS_NUMBER = 0x00000002
  const val TYPE_TEXT_VARIATION_PASSWORD = 0x00000080
  const val TYPE_TEXT_VARIATION_VISIBLE_PASSWORD = 0x00000090
  const val TYPE_TEXT_VARIATION_WEB_PASSWORD = 0x000000e0
  const val TYPE_NUMBER_VARIATION_PASSWORD = 0x00000010
}

object SensitiveInputDetector {
  private val sensitiveTokens = listOf(
    "password",
    "passcode",
    "pin",
    "otp",
    "one time",
    "one-time",
    "verification",
    "auth code",
    "authentication",
    "login",
    "sign in",
    "signin",
    "username",
    "2fa",
    "mfa",
    "security code",
    "payment",
    "card number",
    "cardholder",
    "card holder",
    "credit card",
    "debit card",
    "cvv",
    "cvc",
    "expiry",
    "expiration",
  )

  fun isSensitive(metadata: KeyboardFieldMetadata): Boolean {
    val inputType = metadata.inputType
    if (inputType != null && isSensitiveInputType(inputType)) {
      return true
    }

    if (
      inputType == null &&
      metadata.hintText.isNullOrBlank() &&
      metadata.fieldId.isNullOrBlank() &&
      metadata.autofillHints.isEmpty()
    ) {
      return true
    }

    val metadataText = TextNormalizer.normalize(buildString {
      append(metadata.hintText.orEmpty())
      append(' ')
      append(metadata.fieldId.orEmpty())
      append(' ')
      append(metadata.autofillHints.joinToString(separator = " "))
    })

    return sensitiveTokens.any(metadataText::contains)
  }

  private fun isSensitiveInputType(inputType: Int): Boolean {
    val variation = inputType and 0x00000ff0
    val klass = inputType and AndroidInputTypeBits.TYPE_MASK_CLASS
    if (
      variation == AndroidInputTypeBits.TYPE_TEXT_VARIATION_PASSWORD ||
      variation == AndroidInputTypeBits.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD ||
      variation == AndroidInputTypeBits.TYPE_TEXT_VARIATION_WEB_PASSWORD
    ) {
      return true
    }

    return klass == AndroidInputTypeBits.TYPE_CLASS_NUMBER &&
      variation == AndroidInputTypeBits.TYPE_NUMBER_VARIATION_PASSWORD
  }
}

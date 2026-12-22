package ai.aguard.android.share.core

data class ShareInput(
  val action: String?,
  val mimeType: String?,
  val sharedText: String?,
  val subject: String? = null,
  val sourcePackage: String? = null,
)

data class SharePayload(
  val id: String,
  val text: String,
  val mimeType: String,
  val sourcePackage: String?,
  val contentHash: String,
)

data class SharePayloadParseResult(
  val payload: SharePayload? = null,
  val error: SharePayloadError? = null,
)

enum class SharePayloadError(val userMessage: String) {
  MALFORMED_INTENT("The shared item was not in a format AGuard can check."),
  UNSUPPORTED_MULTIPLE_SHARE("AGuard can check one shared text item at a time."),
  UNSUPPORTED_MIME_TYPE("AGuard Share Protection currently supports text only."),
  NO_SHARED_TEXT("No shared text was available."),
  EMPTY_TEXT("The shared text was empty."),
  TEXT_TOO_LONG("This shared text is too large to check safely."),
  MALFORMED_TEXT("The shared text contained characters AGuard could not check safely."),
  INVALID_SOURCE_METADATA("The source app metadata was not valid."),
}

class SharePayloadParser(
  private val maxTextLength: Int = MAX_SHARED_TEXT_CHARS,
) {
  fun parse(input: ShareInput): SharePayloadParseResult {
    if (input.action == null) {
      return SharePayloadParseResult(error = SharePayloadError.MALFORMED_INTENT)
    }

    if (input.action == ShareIntentContract.ACTION_SEND_MULTIPLE) {
      return SharePayloadParseResult(error = SharePayloadError.UNSUPPORTED_MULTIPLE_SHARE)
    }

    if (input.action != ShareIntentContract.ACTION_SEND) {
      return SharePayloadParseResult(error = SharePayloadError.MALFORMED_INTENT)
    }

    if (normalizedMimeType(input.mimeType) != ShareIntentContract.MIME_TEXT_PLAIN) {
      return SharePayloadParseResult(error = SharePayloadError.UNSUPPORTED_MIME_TYPE)
    }

    val rawText = input.sharedText ?: return SharePayloadParseResult(
      error = SharePayloadError.NO_SHARED_TEXT,
    )
    if (rawText.length > maxTextLength) {
      return SharePayloadParseResult(error = SharePayloadError.TEXT_TOO_LONG)
    }
    if (rawText.contains('\uFFFD')) {
      return SharePayloadParseResult(error = SharePayloadError.MALFORMED_TEXT)
    }

    val sanitized = rawText.replace("\u0000", "").trim()
    if (sanitized.isEmpty()) {
      return SharePayloadParseResult(error = SharePayloadError.EMPTY_TEXT)
    }

    val sourcePackage = input.sourcePackage?.trim()?.takeIf(String::isNotEmpty)
    if (sourcePackage != null && !isValidSourcePackageMetadata(sourcePackage)) {
      return SharePayloadParseResult(error = SharePayloadError.INVALID_SOURCE_METADATA)
    }

    val contentHash = TextNormalizer.stableContentFingerprint(TextNormalizer.normalize(sanitized))
    return SharePayloadParseResult(
      payload = SharePayload(
        id = "android-share:$contentHash",
        text = sanitized,
        mimeType = ShareIntentContract.MIME_TEXT_PLAIN,
        sourcePackage = sourcePackage,
        contentHash = contentHash,
      ),
    )
  }

  private fun normalizedMimeType(mimeType: String?): String? {
    return mimeType
      ?.substringBefore(";")
      ?.trim()
      ?.lowercase()
  }

  private fun isValidSourcePackageMetadata(value: String): Boolean {
    return value.length <= 256 && value.none { it == '\n' || it == '\r' || it == '\u0000' }
  }

  companion object {
    const val MAX_SHARED_TEXT_CHARS = 12_000
  }
}

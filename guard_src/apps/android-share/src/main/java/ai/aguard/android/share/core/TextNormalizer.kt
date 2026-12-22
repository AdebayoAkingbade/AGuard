package ai.aguard.android.share.core

import java.security.MessageDigest
import java.text.Normalizer
import java.util.Locale

object TextNormalizer {
  private val combiningMarks = Regex("\\p{M}+")
  private val separators = Regex("[\\p{Punct}\\p{S}]+")
  private val whitespace = Regex("\\s+")

  fun normalize(input: String): String {
    return Normalizer.normalize(input, Normalizer.Form.NFKD)
      .replace(combiningMarks, "")
      .replace("#", " ")
      .replace(separators, " ")
      .lowercase(Locale.US)
      .replace(whitespace, " ")
      .trim()
  }

  fun stableContentFingerprint(input: String): String {
    val digest = MessageDigest.getInstance("SHA-256")
      .digest(input.toByteArray(Charsets.UTF_8))
    return digest.joinToString(separator = "") { byte -> "%02x".format(byte) }
  }
}

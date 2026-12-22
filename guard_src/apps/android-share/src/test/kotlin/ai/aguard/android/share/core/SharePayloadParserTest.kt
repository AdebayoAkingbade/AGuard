package ai.aguard.android.share.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

class SharePayloadParserTest {
  private val parser = SharePayloadParser()

  @Test
  fun parsesActionSendTextPlain() {
    val result = parser.parse(
      ShareInput(
        action = ShareIntentContract.ACTION_SEND,
        mimeType = "text/plain",
        sharedText = "Please review this",
        sourcePackage = "com.example.source",
      ),
    )

    assertNull(result.error)
    assertNotNull(result.payload)
    assertEquals("Please review this", result.payload?.text)
    assertEquals("com.example.source", result.payload?.sourcePackage)
  }

  @Test
  fun rejectsEmptyText() {
    val result = parser.parse(
      ShareInput(
        action = ShareIntentContract.ACTION_SEND,
        mimeType = "text/plain",
        sharedText = "   ",
      ),
    )

    assertEquals(SharePayloadError.EMPTY_TEXT, result.error)
  }

  @Test
  fun rejectsUnsupportedMimeType() {
    val result = parser.parse(
      ShareInput(
        action = ShareIntentContract.ACTION_SEND,
        mimeType = "image/png",
        sharedText = "image",
      ),
    )

    assertEquals(SharePayloadError.UNSUPPORTED_MIME_TYPE, result.error)
  }

  @Test
  fun rejectsMultipleShares() {
    val result = parser.parse(
      ShareInput(
        action = ShareIntentContract.ACTION_SEND_MULTIPLE,
        mimeType = "text/plain",
        sharedText = "one two",
      ),
    )

    assertEquals(SharePayloadError.UNSUPPORTED_MULTIPLE_SHARE, result.error)
  }

  @Test
  fun rejectsVeryLongText() {
    val result = parser.parse(
      ShareInput(
        action = ShareIntentContract.ACTION_SEND,
        mimeType = "text/plain",
        sharedText = "a".repeat(SharePayloadParser.MAX_SHARED_TEXT_CHARS + 1),
      ),
    )

    assertEquals(SharePayloadError.TEXT_TOO_LONG, result.error)
  }

  @Test
  fun acceptsUnicodeAndRemovesNullCharacters() {
    val result = parser.parse(
      ShareInput(
        action = ShareIntentContract.ACTION_SEND,
        mimeType = "text/plain; charset=utf-8",
        sharedText = "hello\u0000 café",
      ),
    )

    assertNull(result.error)
    assertEquals("hello café", result.payload?.text)
  }

  @Test
  fun rejectsReplacementCharacterFromMalformedText() {
    val result = parser.parse(
      ShareInput(
        action = ShareIntentContract.ACTION_SEND,
        mimeType = "text/plain",
        sharedText = "bad \uFFFD text",
      ),
    )

    assertEquals(SharePayloadError.MALFORMED_TEXT, result.error)
  }

  @Test
  fun rejectsMalformedSourceMetadata() {
    val result = parser.parse(
      ShareInput(
        action = ShareIntentContract.ACTION_SEND,
        mimeType = "text/plain",
        sharedText = "hello",
        sourcePackage = "bad\nsource",
      ),
    )

    assertEquals(SharePayloadError.INVALID_SOURCE_METADATA, result.error)
  }
}

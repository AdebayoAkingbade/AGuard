package ai.aguard.android.share.core

import org.junit.Assert.assertEquals
import org.junit.Test

class TextNormalizerTest {
  @Test
  fun normalizesUnicodePunctuationAndHashtags() {
    assertEquals(
      "andrewtate cafe betting",
      TextNormalizer.normalize("#AndrewTate! Café betting"),
    )
  }

  @Test
  fun contentFingerprintUsesSha256Shape() {
    assertEquals(
      64,
      TextNormalizer.stableContentFingerprint("private normalized content").length,
    )
  }
}

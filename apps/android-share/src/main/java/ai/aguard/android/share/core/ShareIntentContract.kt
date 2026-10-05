package ai.aguard.android.share.core

import android.content.Intent
import android.net.Uri

object ShareIntentContract {
  const val ACTION_SEND = "android.intent.action.SEND"
  const val ACTION_SEND_MULTIPLE = "android.intent.action.SEND_MULTIPLE"
  const val MIME_TEXT_PLAIN = "text/plain"

  fun fromAndroidIntent(
    intent: Intent?,
    callingPackageName: String?,
    referrer: Uri?,
  ): ShareInput {
    return ShareInput(
      action = intent?.action,
      mimeType = intent?.type,
      sharedText = intent?.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString(),
      subject = intent?.getCharSequenceExtra(Intent.EXTRA_SUBJECT)?.toString(),
      sourcePackage = callingPackageName ?: referrer?.host,
    )
  }
}


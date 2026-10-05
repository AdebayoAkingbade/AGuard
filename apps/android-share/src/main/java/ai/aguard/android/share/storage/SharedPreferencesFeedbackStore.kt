package ai.aguard.android.share.storage

import ai.aguard.android.share.core.ProtectionFeedback
import ai.aguard.android.share.core.QueuedFeedbackStore
import android.content.SharedPreferences

class SharedPreferencesFeedbackStore(
  private val preferences: SharedPreferences,
) : QueuedFeedbackStore {
  override fun record(feedback: ProtectionFeedback) {
    val nextIndex = preferences.getInt(KEY_COUNT, 0) + 1
    preferences.edit()
      .putInt(KEY_COUNT, nextIndex)
      .putString("$KEY_PREFIX.$nextIndex.decision_id", feedback.decisionId)
      .putString("$KEY_PREFIX.$nextIndex.content_hash", feedback.contentHash)
      .putString("$KEY_PREFIX.$nextIndex.action", feedback.action.name)
      .putString("$KEY_PREFIX.$nextIndex.policy_version", feedback.policyVersion)
      .putString("$KEY_PREFIX.$nextIndex.vote", feedback.vote.name)
      .putString("$KEY_PREFIX.$nextIndex.reason", feedback.reason?.name)
      .putLong("$KEY_PREFIX.$nextIndex.created_at", feedback.createdAtEpochMillis)
      .apply()
  }

  override fun pendingCount(): Int {
    return preferences.getInt(KEY_COUNT, 0)
  }

  companion object {
    private const val KEY_COUNT = "feedback_count"
    private const val KEY_PREFIX = "feedback"
  }
}

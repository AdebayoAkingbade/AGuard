package ai.aguard.android.share.core

enum class FeedbackVote {
  CORRECT,
  INCORRECT,
}

enum class FeedbackReason {
  WRONG_CATEGORY,
  SHOULD_HAVE_ALLOWED,
  SHOULD_HAVE_BLOCKED,
  OTHER,
}

data class ProtectionFeedback(
  val decisionId: String,
  val contentHash: String,
  val action: FilterAction,
  val policyVersion: String,
  val vote: FeedbackVote,
  val reason: FeedbackReason?,
  val createdAtEpochMillis: Long,
)

interface FeedbackStore {
  fun record(feedback: ProtectionFeedback)
}

interface QueuedFeedbackStore : FeedbackStore {
  fun pendingCount(): Int
}

package ai.aguard.android.share.core

enum class DecisionSource {
  LOCAL_RULE,
  LOCAL_MODEL,
  REMOTE_MODEL,
  CACHE,
}

data class ProtectionDecision(
  val decisionId: String,
  val contentHash: String,
  val action: FilterAction,
  val title: String,
  val userExplanation: String,
  val matchedLabels: List<String>,
  val matchedRuleIds: List<String>,
  val policyVersion: String,
  val policyState: PolicyState,
  val source: DecisionSource,
  val modelVersion: String? = null,
  val locked: Boolean = false,
  val childDevice: Boolean = false,
  val offline: Boolean = false,
) {
  val policyStateMessage: String
    get() = if (offline) "Protection is working offline." else policyState.userMessage

  val lockedPolicyMessage: String?
    get() = if (locked) {
      "Protected by your family settings\n\nThis protection cannot be changed\nfrom this device."
    } else {
      null
    }
}

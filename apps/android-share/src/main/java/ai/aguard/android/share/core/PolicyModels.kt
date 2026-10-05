package ai.aguard.android.share.core

enum class FilterAction(val canContinue: Boolean) {
  BLOCK(false),
  BLUR(false),
  WARN(true),
  SHOW_LESS(true),
  ALLOW(true),
}

enum class RuleType {
  KEYWORD,
  PHRASE,
  HASHTAG,
  ENTITY,
  TOPIC,
  CATEGORY,
  SENTIMENT,
  ACCOUNT,
  DOMAIN,
  REGEX,
}

enum class RuleAuthority {
  SYSTEM,
  PARENT,
  USER,
  LOCAL_TEMPORARY,
}

enum class RuleLockState {
  UNLOCKED,
  PARENT_LOCKED,
  SYSTEM_LOCKED,
}

enum class PolicyState(val userMessage: String) {
  ACTIVE("Local protection is active on this device."),
  STALE("Using the last saved protection policy. Sync when you are back online."),
  NO_POLICY("Protection is not set up on this device yet."),
  SYNC_PENDING("Protection setup is still syncing."),
  REVOKED("Protection on this device needs to be reviewed by the account owner."),
  DEVICE_NOT_AUTHORIZED("This device is not authorized for protected sharing."),
}

enum class PolicyAssignmentStatus {
  ACTIVE,
  STALE,
  REVOKED,
  CONFLICTED,
}

data class FilterRule(
  val id: String,
  val profileId: String,
  val type: RuleType,
  val value: String,
  val normalizedValue: String = TextNormalizer.normalize(value),
  val displayLabel: String? = null,
  val action: FilterAction,
  val threshold: Double = 1.0,
  val priority: Int = 100,
  val enabled: Boolean = true,
  val authority: RuleAuthority = RuleAuthority.USER,
  val lockState: RuleLockState = RuleLockState.UNLOCKED,
  val expiresAtEpochMillis: Long? = null,
  val platformScope: Set<String> = emptySet(),
)

data class ClassificationSignal(
  val name: String,
  val confidence: Double,
  val severity: Double? = null,
)

data class ClassificationSignals(
  val categories: List<ClassificationSignal> = emptyList(),
  val topics: List<ClassificationSignal> = emptyList(),
  val entities: List<ClassificationSignal> = emptyList(),
  val sentiments: List<ClassificationSignal> = emptyList(),
  val modelVersion: String? = null,
)

data class ProtectionPolicy(
  val id: String,
  val profileId: String,
  val policyVersion: String,
  val state: PolicyState,
  val rules: List<FilterRule>,
  val familyId: String? = null,
  val childProfileId: String? = null,
  val deviceId: String? = null,
  val assignmentId: String? = null,
  val versionNumber: Long = 0,
  val childDevice: Boolean = false,
  val cloudAiAllowed: Boolean = false,
  val staleAfterEpochMillis: Long? = null,
  val assignmentStatus: PolicyAssignmentStatus = PolicyAssignmentStatus.ACTIVE,
  val revoked: Boolean = false,
  val lastSynchronizedAtEpochMillis: Long? = null,
  val locked: Boolean = false,
  val signedSnapshot: SignedPolicySnapshot? = null,
)

data class PolicyVerificationKey(
  val keyId: String,
  val algorithm: String,
  val publicKey: String,
)

data class PolicySnapshotRule(
  val id: String,
  val type: String,
  val value: String,
  val normalizedValue: String,
  val action: String,
  val threshold: Double? = null,
  val priority: Int? = null,
  val enabled: Boolean = true,
  val platformScope: List<String> = emptyList(),
)

data class PolicySnapshotPayload(
  val policyId: String,
  val familyId: String,
  val childProfileId: String,
  val deviceId: String,
  val assignmentId: String,
  val policyVersion: String,
  val versionNumber: Long,
  val issuedAt: String,
  val effectiveAt: String,
  val expiresAt: String? = null,
  val policyStatus: String,
  val assignmentStatus: String,
  val revoked: Boolean,
  val controlLevel: String,
  val locked: Boolean,
  val categories: List<String>,
  val rules: List<PolicySnapshotRule>,
)

data class SignedPolicySnapshot(
  val keyId: String,
  val algorithm: String,
  val payload: PolicySnapshotPayload,
  val signature: String,
)

data class PolicyLoadResult(
  val policy: ProtectionPolicy?,
  val state: PolicyState,
  val signedIn: Boolean,
  val syncError: Boolean = false,
)

interface PolicyRepository {
  fun loadActivePolicy(): PolicyLoadResult
}

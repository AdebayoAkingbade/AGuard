package ai.aguard.android.share.core

class StaticPolicyRepository(private val policy: ProtectionPolicy?) : PolicyRepository {
  override fun loadActivePolicy(): PolicyLoadResult {
    return PolicyLoadResult(
      policy = policy,
      state = policy?.state ?: PolicyState.NO_POLICY,
      signedIn = true,
      syncError = false,
    )
  }
}

class RecordingTelemetrySink : ProtectionTelemetrySink {
  val events = mutableListOf<ProtectionTelemetryEvent>()

  override fun record(event: ProtectionTelemetryEvent) {
    events += event
  }
}

fun policy(
  vararg rules: FilterRule,
  state: PolicyState = PolicyState.ACTIVE,
  childDevice: Boolean = false,
  locked: Boolean = false,
): ProtectionPolicy {
  return ProtectionPolicy(
    id = "policy",
    profileId = "profile",
    policyVersion = "policy-v1",
    state = state,
    rules = rules.toList(),
    childDevice = childDevice,
    locked = locked,
  )
}

fun rule(
  id: String,
  value: String,
  action: FilterAction,
  authority: RuleAuthority = RuleAuthority.USER,
  lockState: RuleLockState = RuleLockState.UNLOCKED,
  platformScope: Set<String> = emptySet(),
  type: RuleType = RuleType.KEYWORD,
): FilterRule {
  return FilterRule(
    id = id,
    profileId = "profile",
    type = type,
    value = value,
    action = action,
    authority = authority,
    lockState = lockState,
    platformScope = platformScope,
  )
}

fun categoryRule(id: String, value: String, action: FilterAction): FilterRule {
  return FilterRule(
    id = id,
    profileId = "profile",
    type = RuleType.CATEGORY,
    value = value,
    action = action,
  )
}

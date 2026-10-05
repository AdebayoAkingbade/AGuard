package ai.aguard.android.share.core

object DefaultSharePolicy {
  fun activePolicy(state: PolicyState = PolicyState.ACTIVE): ProtectionPolicy {
    return ProtectionPolicy(
      id = "local-share-policy",
      profileId = "local-share-profile",
      policyVersion = "android-share-local-v1",
      state = state,
      childDevice = false,
      cloudAiAllowed = false,
      rules = listOf(
        FilterRule(
          id = "local-adult-keyword-1",
          profileId = "local-share-profile",
          type = RuleType.KEYWORD,
          value = "porn",
          displayLabel = "Adult content",
          action = FilterAction.BLOCK,
          priority = 200,
        ),
        FilterRule(
          id = "local-adult-keyword-2",
          profileId = "local-share-profile",
          type = RuleType.KEYWORD,
          value = "nude",
          displayLabel = "Adult content",
          action = FilterAction.BLOCK,
          priority = 200,
        ),
        FilterRule(
          id = "local-gambling-keyword-1",
          profileId = "local-share-profile",
          type = RuleType.KEYWORD,
          value = "betting",
          displayLabel = "Gambling",
          action = FilterAction.WARN,
          priority = 100,
        ),
        FilterRule(
          id = "local-ai-category-adult-1",
          profileId = "local-share-profile",
          type = RuleType.CATEGORY,
          value = "Adult content",
          displayLabel = "Adult content",
          action = FilterAction.BLOCK,
          threshold = 0.8,
          priority = 200,
        ),
      ),
    )
  }
}

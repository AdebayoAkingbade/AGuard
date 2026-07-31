package ai.aguard.backend.filterrules;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ExtensionRuleSyncResponse(
    UUID profileId,
    long profileVersion,
    String policyVersion,
    Instant syncedAt,
    List<FilterRuleResponse> rules
) {
}

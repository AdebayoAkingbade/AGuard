package ai.aguard.backend.family;

import ai.aguard.backend.filterrules.FilterAction;
import ai.aguard.backend.filterrules.RuleType;
import ai.aguard.backend.filterrules.SupportedPlatform;
import java.util.List;

public record PolicySnapshotFilterRule(
    String id,
    RuleType type,
    String value,
    String normalizedValue,
    FilterAction action,
    Double threshold,
    Integer priority,
    boolean enabled,
    List<SupportedPlatform> platformScope
) {
}

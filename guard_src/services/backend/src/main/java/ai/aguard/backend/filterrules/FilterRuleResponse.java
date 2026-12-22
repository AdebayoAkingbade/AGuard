package ai.aguard.backend.filterrules;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record FilterRuleResponse(
    UUID id,
    UUID profileId,
    RuleType type,
    String value,
    String normalizedValue,
    FilterAction action,
    BigDecimal threshold,
    int priority,
    boolean enabled,
    List<SupportedPlatform> platformScope,
    List<String> languageScope,
    Instant createdAt,
    Instant updatedAt,
    long version
) {
}

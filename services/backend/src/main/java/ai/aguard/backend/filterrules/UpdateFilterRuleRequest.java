package ai.aguard.backend.filterrules;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public record UpdateFilterRuleRequest(
    @Size(min = 1, max = 512) String value,
    FilterAction action,
    @DecimalMin("0.0") @DecimalMax("1.0") BigDecimal threshold,
    Integer priority,
    Boolean enabled,
    List<SupportedPlatform> platformScope,
    List<@Size(min = 2, max = 16) String> languageScope
) {
}

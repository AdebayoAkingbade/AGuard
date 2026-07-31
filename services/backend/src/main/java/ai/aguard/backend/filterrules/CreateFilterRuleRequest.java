package ai.aguard.backend.filterrules;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public record CreateFilterRuleRequest(
    @NotNull RuleType type,
    @NotBlank @Size(max = 512) String value,
    @NotNull FilterAction action,
    @DecimalMin("0.0") @DecimalMax("1.0") BigDecimal threshold,
    Integer priority,
    Boolean enabled,
    List<SupportedPlatform> platformScope,
    List<@Size(min = 2, max = 16) String> languageScope
) {
}

package ai.aguard.backend.filterrules;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public record DecisionReceiptRequest(
    @NotBlank @Size(max = 128) String contentHash,
    @NotNull SupportedPlatform platform,
    @NotNull FilterAction action,
    @Size(max = 50) List<@Size(max = 128) String> matchedRuleIds,
    @NotBlank @Size(max = 128) String explanationCode,
    @NotNull DecisionSource source,
    @Min(0) int latencyMs,
    @NotNull Instant decidedAt
) {
}

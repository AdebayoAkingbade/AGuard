package ai.aguard.backend.filterrules;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record DecisionReceiptRequest(
    @Size(max = 128) String decisionId,
    @NotBlank @Size(max = 128) String contentHash,
    UUID familyId,
    UUID childProfileId,
    UUID deviceId,
    @NotNull SupportedPlatform platform,
    @NotNull FilterAction action,
    @Size(max = 50) List<@Size(max = 128) String> matchedRuleIds,
    @Size(max = 20) List<@Size(max = 80) String> matchedCategories,
    @NotBlank @Size(max = 128) String explanationCode,
    @NotNull DecisionSource source,
    @Min(0) int latencyMs,
    @NotNull Instant decidedAt
) {
}

package ai.aguard.backend.family;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record SubmitProtectionFeedbackRequest(
    UUID familyId,
    UUID childProfileId,
    UUID deviceId,
    @Size(max = 128) String decisionId,
    @Size(max = 128) String contentHash,
    @NotNull FeedbackCategory category,
    @Size(max = 2000) String reason
) {
}

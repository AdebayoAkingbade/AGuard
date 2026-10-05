package ai.aguard.backend.family;

import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;

public record AssignPolicyRequest(
    @NotNull UUID childProfileId,
    @NotNull UUID deviceId,
    @NotNull ProtectionPreset preset,
    List<ProtectionCategory> categories,
    PolicyControlLevel controlLevel,
    Boolean locked,
    String expectedPreviousPolicyVersion,
    String stepUpToken
) {
}

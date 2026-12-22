package ai.aguard.backend.family;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record CreateProtectionRequestRequest(
    UUID familyId,
    UUID childProfileId,
    @NotNull ProtectionRequestCategory category,
    @NotBlank @Size(max = 2000) String reason
) {
}

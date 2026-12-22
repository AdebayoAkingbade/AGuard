package ai.aguard.backend.family;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateChildProfileRequest(
    @NotBlank @Size(max = 80) String displayName,
    @NotNull ProtectionPreset preset
) {
}

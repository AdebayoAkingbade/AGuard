package ai.aguard.backend.family;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record RegisterDeviceRequest(
    @NotNull UUID childProfileId,
    @NotBlank @Size(max = 80) String name,
    @NotBlank @Size(max = 40) String platform,
    @NotBlank @Size(max = 60) String surface
) {
}

package ai.aguard.backend.family;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record CreateDeviceEnrollmentRequest(
    @NotNull UUID childProfileId
) {
}

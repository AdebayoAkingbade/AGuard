package ai.aguard.backend.family;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record RedeemDeviceEnrollmentRequest(
    @NotNull UUID enrollmentId,
    @NotBlank @Size(max = 64) String oneTimeCode,
    @NotBlank @Size(max = 120) String deviceName,
    @NotBlank @Size(max = 40) String platform,
    @NotBlank @Size(max = 80) String surface,
    @Size(max = 4096) String devicePublicKey
) {
}

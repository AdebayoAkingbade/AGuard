package ai.aguard.backend.family;

import java.time.Instant;
import java.util.UUID;

public record DeviceEnrollmentResponse(
    UUID deviceId,
    UUID familyId,
    UUID childProfileId,
    String credentialToken,
    Instant credentialExpiresAt
) {
}

package ai.aguard.backend.family;

import java.time.Instant;
import java.util.UUID;

public record DeviceEnrollmentChallengeResponse(
    UUID enrollmentId,
    UUID childProfileId,
    String oneTimeCode,
    Instant expiresAt
) {
}

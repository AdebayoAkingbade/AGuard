package ai.aguard.backend.family;

import java.time.Instant;
import java.util.UUID;

public record ProtectionRequestResponse(
    UUID id,
    ProtectionRequestCategory category,
    ProtectionRequestStatus status,
    Instant createdAt
) {
}

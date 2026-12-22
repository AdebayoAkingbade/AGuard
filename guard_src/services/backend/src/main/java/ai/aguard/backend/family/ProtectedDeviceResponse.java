package ai.aguard.backend.family;

import java.time.Instant;
import java.util.UUID;

public record ProtectedDeviceResponse(
    UUID id,
    UUID childProfileId,
    String name,
    String platform,
    String surface,
    ProtectedDeviceStatus status,
    boolean protectedByPolicy,
    Instant lastSyncedAt
) {
}

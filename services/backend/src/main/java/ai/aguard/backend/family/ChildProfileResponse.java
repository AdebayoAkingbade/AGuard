package ai.aguard.backend.family;

import java.util.UUID;

public record ChildProfileResponse(
    UUID id,
    String displayName,
    ProtectionPreset preset,
    boolean protectedByPolicy
) {
}

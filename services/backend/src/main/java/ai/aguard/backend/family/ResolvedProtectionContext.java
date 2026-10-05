package ai.aguard.backend.family;

import java.util.UUID;

public record ResolvedProtectionContext(
    UUID familyId,
    UUID childProfileId,
    UUID deviceId
) {
}

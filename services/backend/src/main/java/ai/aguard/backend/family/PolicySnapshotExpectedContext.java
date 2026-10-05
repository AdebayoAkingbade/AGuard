package ai.aguard.backend.family;

import java.util.UUID;

public record PolicySnapshotExpectedContext(
    UUID familyId,
    UUID childProfileId,
    UUID deviceId,
    long minimumVersionNumber
) {
}

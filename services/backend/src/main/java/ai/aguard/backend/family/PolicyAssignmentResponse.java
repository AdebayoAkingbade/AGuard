package ai.aguard.backend.family;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record PolicyAssignmentResponse(
    UUID id,
    UUID childProfileId,
    UUID deviceId,
    String policyVersion,
    ProtectionPolicyStatus policyStatus,
    PolicyAssignmentStatus assignmentStatus,
    PolicyControlLevel controlLevel,
    boolean locked,
    long assignmentRevision,
    List<ProtectionCategory> categories,
    Instant lastSyncedAt,
    Instant revokedAt
) {
}

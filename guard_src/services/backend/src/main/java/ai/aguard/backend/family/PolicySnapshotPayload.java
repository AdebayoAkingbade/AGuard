package ai.aguard.backend.family;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record PolicySnapshotPayload(
    UUID policyId,
    UUID familyId,
    UUID childProfileId,
    UUID deviceId,
    UUID assignmentId,
    String policyVersion,
    long versionNumber,
    Instant issuedAt,
    Instant effectiveAt,
    Instant expiresAt,
    ProtectionPolicyStatus policyStatus,
    PolicyAssignmentStatus assignmentStatus,
    boolean revoked,
    PolicyControlLevel controlLevel,
    boolean locked,
    List<ProtectionCategory> categories,
    List<PolicySnapshotFilterRule> rules
) {
}

package ai.aguard.backend.family;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record DevicePolicySyncResponse(
    UUID deviceId,
    UUID childProfileId,
    String policyVersion,
    long assignmentRevision,
    ProtectionPolicyStatus policyStatus,
    PolicyAssignmentStatus assignmentStatus,
    boolean revoked,
    Instant lastSyncedAt,
    PolicyControlLevel controlLevel,
    boolean locked,
    List<ProtectionCategory> categories,
    List<PolicySnapshotFilterRule> rules,
    SignedPolicySnapshot signedSnapshot
) {
}

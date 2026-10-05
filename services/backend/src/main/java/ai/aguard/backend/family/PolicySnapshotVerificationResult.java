package ai.aguard.backend.family;

public record PolicySnapshotVerificationResult(
    PolicySnapshotVerificationStatus status,
    String message
) {
    public static PolicySnapshotVerificationResult valid() {
        return new PolicySnapshotVerificationResult(PolicySnapshotVerificationStatus.VALID, "Policy snapshot is valid.");
    }

    public boolean validSnapshot() {
        return status == PolicySnapshotVerificationStatus.VALID;
    }
}

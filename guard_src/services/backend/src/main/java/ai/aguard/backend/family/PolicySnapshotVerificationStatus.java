package ai.aguard.backend.family;

public enum PolicySnapshotVerificationStatus {
    VALID,
    UNKNOWN_KEY,
    INVALID_SIGNATURE,
    WRONG_CONTEXT,
    ROLLBACK,
    EXPIRED
}

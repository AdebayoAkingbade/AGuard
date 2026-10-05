package ai.aguard.backend.family;

public record SignedPolicySnapshot(
    String keyId,
    String algorithm,
    PolicySnapshotPayload payload,
    String signature
) {
}

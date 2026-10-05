package ai.aguard.backend.family;

public record PolicyVerificationKeyResponse(
    String keyId,
    String algorithm,
    String publicKey
) {
}

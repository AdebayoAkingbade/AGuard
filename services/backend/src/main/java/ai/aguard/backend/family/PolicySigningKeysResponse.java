package ai.aguard.backend.family;

import java.util.List;

public record PolicySigningKeysResponse(
    String activeKeyId,
    List<PolicyVerificationKeyResponse> verificationKeys
) {
}

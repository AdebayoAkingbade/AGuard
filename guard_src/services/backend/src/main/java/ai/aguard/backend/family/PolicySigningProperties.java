package ai.aguard.backend.family;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "aguard.policy-signing")
public record PolicySigningProperties(
    String activeKeyId,
    String activePrivateKeyPkcs8Pem,
    String activePublicKeyX509Pem,
    List<VerificationKey> previousVerificationKeys
) {
    public record VerificationKey(String keyId, String publicKeyX509Pem) {
    }
}

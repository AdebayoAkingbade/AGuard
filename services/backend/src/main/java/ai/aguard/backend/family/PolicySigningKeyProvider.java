package ai.aguard.backend.family;

import ai.aguard.backend.config.SecurityProperties;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class PolicySigningKeyProvider {

    static final String ALGORITHM = "SHA256withECDSA";
    private static final String KEY_ALGORITHM = "EC";
    private static final String CURVE = "secp256r1";
    private static final String DEV_KEY_ID = "dev-ephemeral-p256";

    private final SigningKey activeSigningKey;
    private final List<VerificationKey> verificationKeys;
    private final boolean ephemeralDevelopmentKey;

    PolicySigningKeyProvider(PolicySigningProperties properties, SecurityProperties securityProperties) {
        if (hasConfiguredActiveKey(properties)) {
            activeSigningKey = configuredSigningKey(properties);
            ephemeralDevelopmentKey = false;
        } else if (securityProperties.devPrincipalEnabled()) {
            activeSigningKey = generatedDevelopmentSigningKey();
            ephemeralDevelopmentKey = true;
        } else {
            throw new IllegalStateException(
                "Production policy signing requires AGUARD_POLICY_SIGNING_ACTIVE_KEY_ID, AGUARD_POLICY_SIGNING_ACTIVE_PRIVATE_KEY_PKCS8_PEM, and AGUARD_POLICY_SIGNING_ACTIVE_PUBLIC_KEY_X509_PEM."
            );
        }

        List<VerificationKey> keys = new ArrayList<>();
        keys.add(new VerificationKey(
            activeSigningKey.keyId(),
            activeSigningKey.publicKey(),
            encodePublicKey(activeSigningKey.publicKey())
        ));
        if (properties.previousVerificationKeys() != null) {
            for (PolicySigningProperties.VerificationKey key : properties.previousVerificationKeys()) {
                if (key.keyId() != null && !key.keyId().isBlank() && key.publicKeyX509Pem() != null) {
                    PublicKey publicKey = parsePublicKey(key.publicKeyX509Pem());
                    keys.add(new VerificationKey(key.keyId(), publicKey, encodePublicKey(publicKey)));
                }
            }
        }
        verificationKeys = List.copyOf(keys);
    }

    SigningKey activeSigningKey() {
        return activeSigningKey;
    }

    List<VerificationKey> verificationKeys() {
        return verificationKeys;
    }

    public PolicySigningKeysResponse publicKeysResponse() {
        return new PolicySigningKeysResponse(
            activeSigningKey.keyId(),
            verificationKeys.stream()
                .map(key -> new PolicyVerificationKeyResponse(key.keyId(), ALGORITHM, key.encodedPublicKey()))
                .toList()
        );
    }

    public boolean ephemeralDevelopmentKey() {
        return ephemeralDevelopmentKey;
    }

    private static boolean hasConfiguredActiveKey(PolicySigningProperties properties) {
        return properties.activeKeyId() != null &&
            !properties.activeKeyId().isBlank() &&
            properties.activePrivateKeyPkcs8Pem() != null &&
            !properties.activePrivateKeyPkcs8Pem().isBlank() &&
            properties.activePublicKeyX509Pem() != null &&
            !properties.activePublicKeyX509Pem().isBlank();
    }

    private static SigningKey configuredSigningKey(PolicySigningProperties properties) {
        return new SigningKey(
            properties.activeKeyId(),
            parsePrivateKey(properties.activePrivateKeyPkcs8Pem()),
            parsePublicKey(properties.activePublicKeyX509Pem())
        );
    }

    private static SigningKey generatedDevelopmentSigningKey() {
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance(KEY_ALGORITHM);
            generator.initialize(new ECGenParameterSpec(CURVE));
            KeyPair keyPair = generator.generateKeyPair();
            return new SigningKey(DEV_KEY_ID, keyPair.getPrivate(), keyPair.getPublic());
        } catch (Exception exception) {
            throw new IllegalStateException("Could not generate development policy signing key.", exception);
        }
    }

    private static PrivateKey parsePrivateKey(String pem) {
        try {
            byte[] der = decodePem(pem);
            return KeyFactory.getInstance(KEY_ALGORITHM).generatePrivate(new PKCS8EncodedKeySpec(der));
        } catch (Exception exception) {
            throw new IllegalStateException("Invalid policy signing private key.", exception);
        }
    }

    private static PublicKey parsePublicKey(String pem) {
        try {
            byte[] der = decodePem(pem);
            return KeyFactory.getInstance(KEY_ALGORITHM).generatePublic(new X509EncodedKeySpec(der));
        } catch (Exception exception) {
            throw new IllegalStateException("Invalid policy verification public key.", exception);
        }
    }

    private static byte[] decodePem(String pem) {
        String normalized = pem
            .replace("-----BEGIN PRIVATE KEY-----", "")
            .replace("-----END PRIVATE KEY-----", "")
            .replace("-----BEGIN PUBLIC KEY-----", "")
            .replace("-----END PUBLIC KEY-----", "")
            .replaceAll("\\s", "");
        return Base64.getDecoder().decode(normalized);
    }

    private static String encodePublicKey(PublicKey publicKey) {
        return Base64.getEncoder().encodeToString(publicKey.getEncoded());
    }

    record SigningKey(String keyId, PrivateKey privateKey, PublicKey publicKey) {
    }

    record VerificationKey(String keyId, PublicKey publicKey, String encodedPublicKey) {
    }
}

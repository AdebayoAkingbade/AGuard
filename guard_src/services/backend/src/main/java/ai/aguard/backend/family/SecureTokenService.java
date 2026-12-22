package ai.aguard.backend.family;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import org.springframework.stereotype.Service;

@Service
class SecureTokenService {

    private final SecureRandom secureRandom = new SecureRandom();

    String randomToken(String prefix, int byteCount) {
        byte[] token = new byte[byteCount];
        secureRandom.nextBytes(token);
        return prefix + Base64.getUrlEncoder().withoutPadding().encodeToString(token);
    }

    String hashToken(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(token.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(hashed);
        } catch (Exception exception) {
            throw new IllegalStateException("Could not hash token.", exception);
        }
    }
}

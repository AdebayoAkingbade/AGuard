package ai.aguard.backend.common;

import java.util.Set;
import java.util.UUID;

public record AuthenticatedUser(UUID userId, String subject, Set<String> roles, String email, String displayName) {
    public AuthenticatedUser(UUID userId, String subject, Set<String> roles) {
        this(userId, subject, roles, "dev+" + userId + "@aguard.local", subject);
    }
}

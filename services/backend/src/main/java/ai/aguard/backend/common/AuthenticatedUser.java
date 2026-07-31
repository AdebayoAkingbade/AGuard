package ai.aguard.backend.common;

import java.util.Set;
import java.util.UUID;

public record AuthenticatedUser(UUID userId, String subject, Set<String> roles) {
}

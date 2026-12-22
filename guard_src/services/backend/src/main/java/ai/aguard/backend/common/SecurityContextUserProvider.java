package ai.aguard.backend.common;

import java.util.UUID;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class SecurityContextUserProvider implements CurrentUserProvider {

    @Override
    public AuthenticatedUser currentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof AuthenticatedUser user)) {
            throw new IllegalStateException("No authenticated AGuard user is available.");
        }

        if (user.userId().equals(new UUID(0L, 0L))) {
            throw new IllegalStateException("Authenticated user id must not be the nil UUID.");
        }

        return user;
    }
}

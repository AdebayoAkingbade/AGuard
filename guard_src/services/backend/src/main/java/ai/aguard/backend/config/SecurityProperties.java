package ai.aguard.backend.config;

import java.util.UUID;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "aguard.security")
public record SecurityProperties(
    boolean devPrincipalEnabled,
    UUID devUserId,
    String userIdClaim,
    String emailClaim,
    String displayNameClaim,
    String rolesClaim
) {
    public String resolvedUserIdClaim() {
        return userIdClaim == null || userIdClaim.isBlank() ? "aguard_user_id" : userIdClaim;
    }

    public String resolvedEmailClaim() {
        return emailClaim == null || emailClaim.isBlank() ? "email" : emailClaim;
    }

    public String resolvedDisplayNameClaim() {
        return displayNameClaim == null || displayNameClaim.isBlank() ? "name" : displayNameClaim;
    }

    public String resolvedRolesClaim() {
        return rolesClaim == null || rolesClaim.isBlank() ? "roles" : rolesClaim;
    }
}

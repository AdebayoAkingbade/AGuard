package ai.aguard.backend.config;

import java.util.UUID;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "aguard.security")
public record SecurityProperties(boolean devPrincipalEnabled, UUID devUserId) {
}

package ai.aguard.backend.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "aguard.cors")
public record CorsProperties(List<String> allowedOrigins) {
}

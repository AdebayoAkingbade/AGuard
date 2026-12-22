package ai.aguard.backend.config;

import ai.aguard.backend.family.PolicySigningKeyProvider;
import java.util.List;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.stereotype.Component;

@Component
public class ProductionSecurityReadinessCheck implements ApplicationRunner {

    private final SecurityProperties securityProperties;
    private final CorsProperties corsProperties;
    private final ObjectProvider<JwtDecoder> jwtDecoder;
    private final PolicySigningKeyProvider policySigningKeyProvider;

    public ProductionSecurityReadinessCheck(
        SecurityProperties securityProperties,
        CorsProperties corsProperties,
        ObjectProvider<JwtDecoder> jwtDecoder,
        PolicySigningKeyProvider policySigningKeyProvider
    ) {
        this.securityProperties = securityProperties;
        this.corsProperties = corsProperties;
        this.jwtDecoder = jwtDecoder;
        this.policySigningKeyProvider = policySigningKeyProvider;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (securityProperties.devPrincipalEnabled()) {
            return;
        }

        if (jwtDecoder.getIfAvailable() == null) {
            throw new IllegalStateException(
                "Production auth requires a JWT decoder. Set SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI or SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI."
            );
        }

        if (policySigningKeyProvider.ephemeralDevelopmentKey()) {
            throw new IllegalStateException(
                "Production policy signing requires configured backend private/public key material. Ephemeral development signing keys are not allowed."
            );
        }

        List<String> allowedOrigins = corsProperties.allowedOrigins();
        if (
            allowedOrigins.stream()
                .anyMatch(origin ->
                    origin.equals("*") ||
                    origin.contains("localhost") ||
                    origin.contains("127.0.0.1") ||
                    origin.equals("chrome-extension://local-development")
                )
        ) {
            throw new IllegalStateException("Production CORS origins must be explicit public web and extension origins.");
        }
    }
}

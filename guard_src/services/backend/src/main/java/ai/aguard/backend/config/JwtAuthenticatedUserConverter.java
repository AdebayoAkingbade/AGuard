package ai.aguard.backend.config;

import ai.aguard.backend.common.AuthenticatedUser;
import java.nio.charset.StandardCharsets;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

@Component
public class JwtAuthenticatedUserConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final SecurityProperties properties;

    public JwtAuthenticatedUserConverter(SecurityProperties properties) {
        this.properties = properties;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        Set<String> roles = resolveRoles(jwt);
        AuthenticatedUser user = new AuthenticatedUser(
            resolveUserId(jwt),
            resolveSubject(jwt),
            roles,
            claimAsString(jwt, properties.resolvedEmailClaim(), "unknown+" + resolveUserId(jwt) + "@aguard.local"),
            claimAsString(jwt, properties.resolvedDisplayNameClaim(), resolveSubject(jwt))
        );

        List<SimpleGrantedAuthority> authorities = roles.stream()
            .map(role -> role.startsWith("ROLE_") ? role : "ROLE_" + role)
            .map(SimpleGrantedAuthority::new)
            .toList();
        return new UsernamePasswordAuthenticationToken(user, jwt.getTokenValue(), authorities);
    }

    private UUID resolveUserId(Jwt jwt) {
        String userId = claimAsString(jwt, properties.resolvedUserIdClaim(), "");
        if (!userId.isBlank()) {
            try {
                return UUID.fromString(userId);
            } catch (IllegalArgumentException exception) {
                throw new BadCredentialsException("JWT user id claim must be a UUID.", exception);
            }
        }

        String issuer = jwt.getIssuer() == null ? "unknown-issuer" : jwt.getIssuer().toString();
        return UUID.nameUUIDFromBytes((issuer + ":" + resolveSubject(jwt)).getBytes(StandardCharsets.UTF_8));
    }

    private String resolveSubject(Jwt jwt) {
        String subject = jwt.getSubject();
        if (subject == null || subject.isBlank()) {
            throw new BadCredentialsException("JWT subject is required.");
        }
        return subject;
    }

    private Set<String> resolveRoles(Jwt jwt) {
        Object claim = jwt.getClaims().get(properties.resolvedRolesClaim());
        Set<String> roles = new LinkedHashSet<>();
        if (claim instanceof Collection<?> values) {
            values.stream()
                .map(String::valueOf)
                .map(String::trim)
                .filter(value -> !value.isBlank())
                .forEach(roles::add);
        } else if (claim instanceof String value) {
            for (String part : value.split("[,\\s]+")) {
                if (!part.isBlank()) {
                    roles.add(part.trim());
                }
            }
        }

        if (roles.isEmpty()) {
            roles.add("USER");
        }
        return roles;
    }

    private String claimAsString(Jwt jwt, String claimName, String fallback) {
        Object value = jwt.getClaims().get(claimName);
        if (value == null) {
            return fallback;
        }

        String text = String.valueOf(value).trim();
        return text.isBlank() ? fallback : text;
    }
}

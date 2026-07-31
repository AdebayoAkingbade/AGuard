package ai.aguard.backend.config;

import ai.aguard.backend.common.AuthenticatedUser;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class DevPrincipalFilter extends OncePerRequestFilter {

    private final SecurityProperties properties;

    public DevPrincipalFilter(SecurityProperties properties) {
        this.properties = properties;
    }

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain filterChain
    ) throws ServletException, IOException {
        if (properties.devPrincipalEnabled() && SecurityContextHolder.getContext().getAuthentication() == null) {
            UUID userId = resolveUserId(request);
            AuthenticatedUser principal = new AuthenticatedUser(userId, "dev-user", Set.of("USER"));
            UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                principal,
                "N/A",
                List.of(new SimpleGrantedAuthority("ROLE_USER"))
            );
            SecurityContextHolder.getContext().setAuthentication(authentication);
        }

        filterChain.doFilter(request, response);
    }

    private UUID resolveUserId(HttpServletRequest request) {
        String requestedUserId = request.getHeader("x-aguard-user-id");
        if (requestedUserId == null || requestedUserId.isBlank()) {
            return properties.devUserId();
        }

        return UUID.fromString(requestedUserId);
    }
}

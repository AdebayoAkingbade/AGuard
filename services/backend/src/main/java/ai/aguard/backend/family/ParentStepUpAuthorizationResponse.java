package ai.aguard.backend.family;

import java.time.Instant;

public record ParentStepUpAuthorizationResponse(
    String token,
    StepUpAuthorizationContext context,
    Instant expiresAt
) {
}

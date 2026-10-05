package ai.aguard.backend.family;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record CreateParentStepUpAuthorizationRequest(
    UUID familyId,
    @NotNull StepUpAuthorizationContext context,
    @NotBlank @Size(max = 8192) String providerAssertion
) {
}

package ai.aguard.backend.family;

import java.util.List;

public record UpdatePolicyAssignmentRequest(
    ProtectionPreset preset,
    List<ProtectionCategory> categories,
    PolicyControlLevel controlLevel,
    Boolean locked,
    String expectedPolicyVersion,
    PolicyMutationActor actor,
    Boolean parentAuthorizationConfirmed,
    String stepUpToken
) {
}

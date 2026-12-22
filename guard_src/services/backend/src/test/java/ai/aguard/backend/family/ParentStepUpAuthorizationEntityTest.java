package ai.aguard.backend.family;

import static org.assertj.core.api.Assertions.assertThat;

import ai.aguard.backend.filterrules.AppUserEntity;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ParentStepUpAuthorizationEntityTest {

    private final AppUserEntity parent = new AppUserEntity(UUID.randomUUID(), "parent@aguard.local", "Parent");
    private final FamilyEntity family = new FamilyEntity(UUID.randomUUID(), parent, "Family");
    private final Instant now = Instant.parse("2026-10-01T00:00:00Z");

    @Test
    void validStepUpMustMatchParentFamilyContextAndPurpose() {
        ParentStepUpAuthorizationEntity authorization = authorization(now.plusSeconds(600));

        assertThat(authorization.validFor(
            parent.getId(),
            family.getId(),
            StepUpAuthorizationContext.LOCKED_POLICY_CHANGE,
            now
        )).isTrue();
        assertThat(authorization.validFor(
            UUID.randomUUID(),
            family.getId(),
            StepUpAuthorizationContext.LOCKED_POLICY_CHANGE,
            now
        )).isFalse();
        assertThat(authorization.validFor(
            parent.getId(),
            family.getId(),
            StepUpAuthorizationContext.DEVICE_REMOVE,
            now
        )).isFalse();
    }

    @Test
    void expiredOrConsumedStepUpIsRejected() {
        ParentStepUpAuthorizationEntity expired = authorization(now.minusSeconds(1));
        ParentStepUpAuthorizationEntity consumed = authorization(now.plusSeconds(600));
        consumed.consume(now);

        assertThat(expired.validFor(
            parent.getId(),
            family.getId(),
            StepUpAuthorizationContext.LOCKED_POLICY_CHANGE,
            now
        )).isFalse();
        assertThat(consumed.validFor(
            parent.getId(),
            family.getId(),
            StepUpAuthorizationContext.LOCKED_POLICY_CHANGE,
            now
        )).isFalse();
    }

    private ParentStepUpAuthorizationEntity authorization(Instant expiresAt) {
        return new ParentStepUpAuthorizationEntity(
            UUID.randomUUID(),
            parent,
            family,
            StepUpAuthorizationContext.LOCKED_POLICY_CHANGE,
            "token-hash",
            expiresAt
        );
    }
}

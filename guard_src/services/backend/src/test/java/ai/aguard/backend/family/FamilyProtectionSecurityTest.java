package ai.aguard.backend.family;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import ai.aguard.backend.filterrules.AppUserEntity;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

class FamilyProtectionSecurityTest {

    private final AppUserEntity parent = user("11111111-1111-1111-1111-111111111111");
    private final AppUserEntity otherParent = user("22222222-2222-2222-2222-222222222222");
    private final FamilyEntity family = new FamilyEntity(UUID.randomUUID(), parent, "Family");
    private final ChildProfileEntity child = new ChildProfileEntity(
        UUID.randomUUID(),
        family,
        "Child 1",
        ProtectionPreset.CHILD
    );
    private final ProtectedDeviceEntity device = new ProtectedDeviceEntity(
        UUID.randomUUID(),
        family,
        child,
        "Phone",
        "ANDROID",
        "ANDROID_SHARE"
    );
    private final ProtectionPolicyEntity policy = new ProtectionPolicyEntity(
        UUID.randomUUID(),
        family,
        child,
        "family-policy-v1",
        ProtectionPreset.CHILD,
        DefaultProtectionCatalog.categoriesFor(ProtectionPreset.CHILD, List.of())
    );

    @Test
    void parentCanOwnFamilyContext() {
        assertThatCode(() -> FamilyProtectionSecurity.requireParentOwnsFamily(family, parent.getId()))
            .doesNotThrowAnyException();
    }

    @Test
    void crossFamilyParentIdSubstitutionIsDenied() {
        assertThatThrownBy(() -> FamilyProtectionSecurity.requireParentOwnsFamily(family, otherParent.getId()))
            .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void deviceMustBelongToTheRequestedChildProfile() {
        ChildProfileEntity otherChild = new ChildProfileEntity(
            UUID.randomUUID(),
            family,
            "Child 2",
            ProtectionPreset.TEEN
        );

        assertThatThrownBy(() -> FamilyProtectionSecurity.requireDeviceBelongsToChild(device, otherChild))
            .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void revokedDevicesCannotReceiveNewPolicy() {
        device.revoke(java.time.Instant.now());

        assertThatThrownBy(() -> FamilyProtectionSecurity.requireDeviceCanReceivePolicy(device))
            .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void childDeviceCannotMutateAnyAssignedPolicy() {
        DevicePolicyAssignmentEntity assignment = lockedAssignment();

        assertThatThrownBy(() ->
            FamilyProtectionSecurity.requireMutationAllowed(assignment, PolicyMutationActor.CHILD_DEVICE, true)
        ).isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void lockedPolicyRequiresParentAuthorization() {
        DevicePolicyAssignmentEntity assignment = lockedAssignment();

        assertThatThrownBy(() ->
            FamilyProtectionSecurity.requireMutationAllowed(assignment, PolicyMutationActor.PARENT, false)
        ).isInstanceOf(AccessDeniedException.class);

        assertThatCode(() ->
            FamilyProtectionSecurity.requireMutationAllowed(assignment, PolicyMutationActor.PARENT, true)
        ).doesNotThrowAnyException();
    }

    @Test
    void stalePolicyReplayIsRejectedByExpectedVersion() {
        DevicePolicyAssignmentEntity assignment = lockedAssignment();

        assertThatThrownBy(() ->
            FamilyProtectionSecurity.requireExpectedPolicyVersion(assignment, "family-policy-old")
        ).isInstanceOf(PolicyVersionConflictException.class);
    }

    @Test
    void childPresetIncludesAllRequiredCategories() {
        assertThat(DefaultProtectionCatalog.categoriesFor(ProtectionPreset.CHILD, List.of()))
            .contains(
                ProtectionCategory.ADULT_CONTENT,
                ProtectionCategory.SEXUAL_CONTENT,
                ProtectionCategory.GAMBLING,
                ProtectionCategory.DRUGS,
                ProtectionCategory.VIOLENCE,
                ProtectionCategory.HARASSMENT,
                ProtectionCategory.DANGEROUS_CHALLENGES,
                ProtectionCategory.OTHER_AGE_INAPPROPRIATE_CONTENT
            );
    }

    private DevicePolicyAssignmentEntity lockedAssignment() {
        return new DevicePolicyAssignmentEntity(
            UUID.randomUUID(),
            family,
            child,
            device,
            policy,
            PolicyControlLevel.PARENT_CONTROLLED,
            PolicyLockState.LOCKED
        );
    }

    private static AppUserEntity user(String value) {
        UUID id = UUID.fromString(value);
        return new AppUserEntity(id, "parent+" + id + "@aguard.local", "Parent");
    }
}

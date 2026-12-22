package ai.aguard.backend.family;

import java.util.Objects;
import java.time.Instant;
import java.util.UUID;
import org.springframework.security.access.AccessDeniedException;

final class FamilyProtectionSecurity {

    private FamilyProtectionSecurity() {
    }

    static void requireParentOwnsFamily(FamilyEntity family, UUID parentUserId) {
        if (!family.getOwnerUser().getId().equals(parentUserId)) {
            throw new AccessDeniedException("Family was not found for this parent.");
        }
    }

    static void requireChildBelongsToFamily(ChildProfileEntity child, FamilyEntity family) {
        if (!child.getFamily().getId().equals(family.getId())) {
            throw new AccessDeniedException("Child profile does not belong to this family.");
        }
    }

    static void requireDeviceBelongsToChild(ProtectedDeviceEntity device, ChildProfileEntity child) {
        if (
            !device.getFamily().getId().equals(child.getFamily().getId()) ||
            !device.getChildProfile().getId().equals(child.getId())
        ) {
            throw new AccessDeniedException("Device does not belong to this child profile.");
        }
    }

    static void requireDeviceCanReceivePolicy(ProtectedDeviceEntity device) {
        if (device.getStatus() == ProtectedDeviceStatus.REVOKED) {
            throw new AccessDeniedException("Revoked devices cannot receive policy updates.");
        }
    }

    static void requireDeviceCredentialActive(ProtectedDeviceEntity device, Instant now) {
        requireDeviceCanReceivePolicy(device);
        if (device.getCredentialHash() == null || device.getCredentialHash().isBlank()) {
            throw new AccessDeniedException("Device is not enrolled for authenticated synchronization.");
        }
        if (device.getCredentialRevokedAt() != null) {
            throw new AccessDeniedException("Device credential has been revoked.");
        }
        if (device.getCredentialExpiresAt() == null || !device.getCredentialExpiresAt().isAfter(now)) {
            throw new AccessDeniedException("Device credential has expired.");
        }
    }

    static void requireAssignmentCanSync(DevicePolicyAssignmentEntity assignment) {
        requireDeviceCanReceivePolicy(assignment.getDevice());
        if (assignment.getAssignmentStatus() == PolicyAssignmentStatus.REVOKED) {
            throw new AccessDeniedException("Revoked policy assignments cannot be synchronized.");
        }
    }

    static void requireExpectedPolicyVersion(
        DevicePolicyAssignmentEntity assignment,
        String expectedPolicyVersion
    ) {
        if (expectedPolicyVersion != null && !Objects.equals(expectedPolicyVersion, assignment.getPolicyVersion())) {
            throw new PolicyVersionConflictException("Policy has changed. Refresh before applying this update.");
        }
    }

    static void requireMutationAllowed(
        DevicePolicyAssignmentEntity assignment,
        PolicyMutationActor actor,
        boolean parentAuthorizationConfirmed
    ) {
        PolicyMutationActor effectiveActor = actor == null ? PolicyMutationActor.PARENT : actor;
        if (effectiveActor == PolicyMutationActor.CHILD_DEVICE) {
            throw new AccessDeniedException("Child devices cannot modify assigned protection policies.");
        }

        if (
            assignment.getLockState() == PolicyLockState.LOCKED &&
            !parentAuthorizationConfirmed
        ) {
            throw new AccessDeniedException("Locked protection requires parent authorization.");
        }
    }
}

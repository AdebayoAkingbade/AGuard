package ai.aguard.backend.family;

import java.util.Comparator;
import java.util.List;

final class FamilyProtectionMapper {

    private FamilyProtectionMapper() {
    }

    static ChildProfileResponse childResponse(
        ChildProfileEntity child,
        List<DevicePolicyAssignmentEntity> assignments
    ) {
        boolean protectedByPolicy = assignments
            .stream()
            .anyMatch(assignment ->
                assignment.getChildProfile().getId().equals(child.getId()) &&
                    assignment.getAssignmentStatus() == PolicyAssignmentStatus.ACTIVE
            );
        return new ChildProfileResponse(
            child.getId(),
            child.getDisplayName(),
            child.getProtectionPreset(),
            protectedByPolicy
        );
    }

    static ProtectedDeviceResponse deviceResponse(
        ProtectedDeviceEntity device,
        List<DevicePolicyAssignmentEntity> assignments
    ) {
        boolean protectedByPolicy = assignments
            .stream()
            .anyMatch(assignment ->
                assignment.getDevice().getId().equals(device.getId()) &&
                    assignment.getAssignmentStatus() == PolicyAssignmentStatus.ACTIVE &&
                    device.getStatus() == ProtectedDeviceStatus.ACTIVE
            );
        return new ProtectedDeviceResponse(
            device.getId(),
            device.getChildProfile().getId(),
            device.getName(),
            device.getPlatform(),
            device.getSurface(),
            device.getStatus(),
            protectedByPolicy,
            device.getLastSyncedAt()
        );
    }

    static PolicyAssignmentResponse assignmentResponse(DevicePolicyAssignmentEntity assignment) {
        return new PolicyAssignmentResponse(
            assignment.getId(),
            assignment.getChildProfile().getId(),
            assignment.getDevice().getId(),
            assignment.getPolicyVersion(),
            assignment.getPolicy().getPolicyStatus(),
            assignment.getAssignmentStatus(),
            assignment.getControlLevel(),
            assignment.getLockState() == PolicyLockState.LOCKED,
            assignment.getAssignmentRevision(),
            sortedCategories(assignment.getPolicy()),
            assignment.getLastSyncedAt(),
            assignment.getRevokedAt()
        );
    }

    static DevicePolicySyncResponse syncResponse(
        DevicePolicyAssignmentEntity assignment,
        SignedPolicySnapshot signedSnapshot
    ) {
        return new DevicePolicySyncResponse(
            assignment.getDevice().getId(),
            assignment.getChildProfile().getId(),
            assignment.getPolicyVersion(),
            assignment.getAssignmentRevision(),
            assignment.getPolicy().getPolicyStatus(),
            assignment.getAssignmentStatus(),
            assignment.getDevice().getStatus() == ProtectedDeviceStatus.REVOKED ||
                assignment.getAssignmentStatus() == PolicyAssignmentStatus.REVOKED,
            assignment.getLastSyncedAt(),
            assignment.getControlLevel(),
            assignment.getLockState() == PolicyLockState.LOCKED,
            sortedCategories(assignment.getPolicy()),
            signedSnapshot.payload().rules(),
            signedSnapshot
        );
    }

    private static List<ProtectionCategory> sortedCategories(ProtectionPolicyEntity policy) {
        return policy.getCategories()
            .stream()
            .sorted(Comparator.comparing(Enum::name))
            .toList();
    }
}

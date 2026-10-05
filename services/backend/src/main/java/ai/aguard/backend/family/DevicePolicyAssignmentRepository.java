package ai.aguard.backend.family;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface DevicePolicyAssignmentRepository extends JpaRepository<DevicePolicyAssignmentEntity, UUID> {
    List<DevicePolicyAssignmentEntity> findByFamilyOwnerUserId(UUID ownerUserId);

    Optional<DevicePolicyAssignmentEntity> findByIdAndFamilyOwnerUserId(UUID id, UUID ownerUserId);

    Optional<DevicePolicyAssignmentEntity> findFirstByDeviceIdOrderByCreatedAtDesc(UUID deviceId);
}

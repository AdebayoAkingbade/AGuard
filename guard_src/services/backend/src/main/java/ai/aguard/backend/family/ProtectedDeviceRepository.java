package ai.aguard.backend.family;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface ProtectedDeviceRepository extends JpaRepository<ProtectedDeviceEntity, UUID> {
    List<ProtectedDeviceEntity> findByFamilyOwnerUserIdOrderByCreatedAtAsc(UUID ownerUserId);

    Optional<ProtectedDeviceEntity> findByIdAndFamilyOwnerUserId(UUID id, UUID ownerUserId);

    Optional<ProtectedDeviceEntity> findByCredentialHash(String credentialHash);
}

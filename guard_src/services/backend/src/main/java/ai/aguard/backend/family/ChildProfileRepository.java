package ai.aguard.backend.family;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface ChildProfileRepository extends JpaRepository<ChildProfileEntity, UUID> {
    List<ChildProfileEntity> findByFamilyOwnerUserIdOrderByCreatedAtAsc(UUID ownerUserId);

    Optional<ChildProfileEntity> findByIdAndFamilyOwnerUserId(UUID id, UUID ownerUserId);
}

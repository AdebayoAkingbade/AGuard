package ai.aguard.backend.family;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface FamilyRepository extends JpaRepository<FamilyEntity, UUID> {
    Optional<FamilyEntity> findFirstByOwnerUserIdOrderByCreatedAtAsc(UUID ownerUserId);
}

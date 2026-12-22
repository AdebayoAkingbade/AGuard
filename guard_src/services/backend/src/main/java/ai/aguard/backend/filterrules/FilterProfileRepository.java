package ai.aguard.backend.filterrules;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface FilterProfileRepository extends JpaRepository<FilterProfileEntity, UUID> {
    Optional<FilterProfileEntity> findFirstByUserIdAndActiveTrueOrderByCreatedAtAsc(UUID userId);
}

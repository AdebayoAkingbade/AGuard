package ai.aguard.backend.family;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

interface ParentStepUpAuthorizationRepository extends JpaRepository<ParentStepUpAuthorizationEntity, UUID> {
    Optional<ParentStepUpAuthorizationEntity> findByTokenHash(String tokenHash);
}

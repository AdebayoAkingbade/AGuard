package ai.aguard.backend.family;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface ProtectionRequestRepository extends JpaRepository<ProtectionRequestEntity, UUID> {
}

package ai.aguard.backend.family;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface FamilyAuditEventRepository extends JpaRepository<FamilyAuditEventEntity, UUID> {
}

package ai.aguard.backend.family;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface ProtectionPolicyRepository extends JpaRepository<ProtectionPolicyEntity, UUID> {
}

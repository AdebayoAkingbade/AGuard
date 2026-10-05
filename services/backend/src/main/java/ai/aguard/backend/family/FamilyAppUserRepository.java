package ai.aguard.backend.family;

import ai.aguard.backend.filterrules.AppUserEntity;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface FamilyAppUserRepository extends JpaRepository<AppUserEntity, UUID> {
}

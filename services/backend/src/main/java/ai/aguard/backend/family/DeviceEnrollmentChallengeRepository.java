package ai.aguard.backend.family;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface DeviceEnrollmentChallengeRepository extends JpaRepository<DeviceEnrollmentChallengeEntity, UUID> {
    Optional<DeviceEnrollmentChallengeEntity> findByIdAndStatus(UUID id, DeviceEnrollmentStatus status);
}

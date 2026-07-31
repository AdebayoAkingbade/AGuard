package ai.aguard.backend.filterrules;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface FilterRuleRepository extends JpaRepository<FilterRuleEntity, UUID> {
    boolean existsByProfileIdAndTypeAndNormalizedValueAndActionAndEnabledTrue(
        UUID profileId,
        RuleType type,
        String normalizedValue,
        FilterAction action
    );

    List<FilterRuleEntity> findByProfileIdOrderByPriorityDescUpdatedAtDesc(UUID profileId);

    List<FilterRuleEntity> findByProfileIdAndEnabledTrueOrderByPriorityDescUpdatedAtDesc(UUID profileId);

    Optional<FilterRuleEntity> findByIdAndProfileUserId(UUID id, UUID userId);
}

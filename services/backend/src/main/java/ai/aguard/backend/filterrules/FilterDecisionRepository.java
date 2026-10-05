package ai.aguard.backend.filterrules;

import ai.aguard.backend.family.ProtectionCategory;
import ai.aguard.backend.family.ResolvedProtectionContext;
import java.sql.Array;
import java.sql.PreparedStatement;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
class FilterDecisionRepository {

    private static final String INSERT_SQL = """
        INSERT INTO filter_decisions (
            id,
            user_id,
            profile_id,
            family_id,
            child_profile_id,
            device_id,
            decision_id,
            content_hash,
            platform,
            action,
            matched_rule_ids,
            matched_categories,
            explanation_code,
            source,
            latency_ms,
            decided_at,
            received_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """;

    private final JdbcTemplate jdbcTemplate;

    FilterDecisionRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    void save(
        UUID userId,
        UUID profileId,
        ResolvedProtectionContext context,
        DecisionReceiptRequest request,
        Instant receivedAt
    ) {
        List<String> matchedRuleIds = request.matchedRuleIds() == null ? List.of() : request.matchedRuleIds();
        List<String> matchedCategories = request.matchedCategories() == null
            ? List.of()
            : request.matchedCategories().stream()
                .map(FilterDecisionRepository::canonicalCategoryName)
                .flatMap(List::stream)
                .toList();

        jdbcTemplate.execute((ConnectionCallback<Void>) connection -> {
            Array matchedRuleArray = connection.createArrayOf("text", matchedRuleIds.toArray(String[]::new));
            Array matchedCategoryArray = connection.createArrayOf("text", matchedCategories.toArray(String[]::new));
            try (PreparedStatement statement = connection.prepareStatement(INSERT_SQL)) {
                statement.setObject(1, UUID.randomUUID());
                statement.setObject(2, userId);
                statement.setObject(3, profileId);
                statement.setObject(4, context == null ? null : context.familyId());
                statement.setObject(5, context == null ? null : context.childProfileId());
                statement.setObject(6, context == null ? null : context.deviceId());
                statement.setString(7, request.decisionId());
                statement.setString(8, request.contentHash());
                statement.setString(9, request.platform().name());
                statement.setString(10, request.action().name());
                statement.setArray(11, matchedRuleArray);
                statement.setArray(12, matchedCategoryArray);
                statement.setString(13, request.explanationCode());
                statement.setString(14, request.source().name());
                statement.setInt(15, request.latencyMs());
                statement.setTimestamp(16, Timestamp.from(request.decidedAt()));
                statement.setTimestamp(17, Timestamp.from(receivedAt));
                statement.executeUpdate();
                return null;
            } finally {
                matchedRuleArray.free();
                matchedCategoryArray.free();
            }
        });
    }

    private static List<String> canonicalCategoryName(String value) {
        if (value == null || value.isBlank()) {
            return List.of();
        }
        for (ProtectionCategory category : ProtectionCategory.values()) {
            if (category.name().equalsIgnoreCase(value) || category.label().equalsIgnoreCase(value)) {
                return List.of(category.name());
            }
        }
        return List.of();
    }
}

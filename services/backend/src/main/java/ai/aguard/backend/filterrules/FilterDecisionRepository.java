package ai.aguard.backend.filterrules;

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
            content_hash,
            platform,
            action,
            matched_rule_ids,
            explanation_code,
            source,
            latency_ms,
            decided_at,
            received_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """;

    private final JdbcTemplate jdbcTemplate;

    FilterDecisionRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    void save(UUID userId, UUID profileId, DecisionReceiptRequest request, Instant receivedAt) {
        List<String> matchedRuleIds = request.matchedRuleIds() == null ? List.of() : request.matchedRuleIds();

        jdbcTemplate.execute((ConnectionCallback<Void>) connection -> {
            Array matchedRuleArray = connection.createArrayOf("text", matchedRuleIds.toArray(String[]::new));
            try (PreparedStatement statement = connection.prepareStatement(INSERT_SQL)) {
                statement.setObject(1, UUID.randomUUID());
                statement.setObject(2, userId);
                statement.setObject(3, profileId);
                statement.setString(4, request.contentHash());
                statement.setString(5, request.platform().name());
                statement.setString(6, request.action().name());
                statement.setArray(7, matchedRuleArray);
                statement.setString(8, request.explanationCode());
                statement.setString(9, request.source().name());
                statement.setInt(10, request.latencyMs());
                statement.setTimestamp(11, Timestamp.from(request.decidedAt()));
                statement.setTimestamp(12, Timestamp.from(receivedAt));
                statement.executeUpdate();
                return null;
            } finally {
                matchedRuleArray.free();
            }
        });
    }
}


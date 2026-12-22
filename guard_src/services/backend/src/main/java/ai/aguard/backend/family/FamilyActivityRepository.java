package ai.aguard.backend.family;

import ai.aguard.backend.filterrules.FilterAction;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
class FamilyActivityRepository {

    private static final String ACTION_COUNTS_SQL = """
        SELECT action, COUNT(*) AS count
        FROM filter_decisions
        WHERE family_id = ?
          AND decided_at >= ?
          AND decided_at < ?
        GROUP BY action
        """;

    private static final String CATEGORY_COUNTS_SQL = """
        SELECT category, COUNT(*) AS count
        FROM filter_decisions
        CROSS JOIN LATERAL unnest(matched_categories) AS category
        WHERE family_id = ?
          AND decided_at >= ?
          AND decided_at < ?
        GROUP BY category
        """;

    private final JdbcTemplate jdbcTemplate;

    FamilyActivityRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    PrivacySafeActivityResponse today(UUID familyId, Instant startInclusive, Instant endExclusive) {
        Map<FilterAction, Long> actionCounts = actionCounts(familyId, startInclusive, endExclusive);
        Map<ProtectionCategory, Long> categoryCounts = categoryCounts(familyId, startInclusive, endExclusive);
        return new PrivacySafeActivityResponse(
            safeCount(count(actionCounts, FilterAction.BLOCK) + count(actionCounts, FilterAction.BLUR)),
            safeCount(count(actionCounts, FilterAction.WARN) + count(actionCounts, FilterAction.SHOW_LESS)),
            List.of(
                category(ProtectionCategory.ADULT_CONTENT, categoryCounts),
                category(ProtectionCategory.GAMBLING, categoryCounts),
                category(ProtectionCategory.VIOLENCE, categoryCounts)
            )
        );
    }

    private Map<FilterAction, Long> actionCounts(UUID familyId, Instant startInclusive, Instant endExclusive) {
        Map<FilterAction, Long> counts = new EnumMap<>(FilterAction.class);
        jdbcTemplate.query(
            ACTION_COUNTS_SQL,
            resultSet -> {
                counts.put(FilterAction.valueOf(resultSet.getString("action")), resultSet.getLong("count"));
            },
            familyId,
            Timestamp.from(startInclusive),
            Timestamp.from(endExclusive)
        );
        return counts;
    }

    private Map<ProtectionCategory, Long> categoryCounts(UUID familyId, Instant startInclusive, Instant endExclusive) {
        Map<ProtectionCategory, Long> counts = new EnumMap<>(ProtectionCategory.class);
        jdbcTemplate.query(
            CATEGORY_COUNTS_SQL,
            resultSet -> {
                counts.put(ProtectionCategory.valueOf(resultSet.getString("category")), resultSet.getLong("count"));
            },
            familyId,
            Timestamp.from(startInclusive),
            Timestamp.from(endExclusive)
        );
        return counts;
    }

    private CategoryActivityResponse category(ProtectionCategory category, Map<ProtectionCategory, Long> counts) {
        return new CategoryActivityResponse(category, category.label(), safeCount(count(counts, category)));
    }

    private static <T> long count(Map<T, Long> counts, T key) {
        return counts.getOrDefault(key, 0L);
    }

    private static int safeCount(long count) {
        return count > Integer.MAX_VALUE ? Integer.MAX_VALUE : (int) count;
    }
}

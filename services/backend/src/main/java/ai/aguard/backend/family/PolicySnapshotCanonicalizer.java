package ai.aguard.backend.family;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

final class PolicySnapshotCanonicalizer {

    private static final String VERSION_HEADER = "AGUARD_POLICY_SNAPSHOT_V1";

    private PolicySnapshotCanonicalizer() {
    }

    static byte[] canonicalBytes(PolicySnapshotPayload payload) {
        return canonicalString(payload).getBytes(StandardCharsets.UTF_8);
    }

    static String canonicalString(PolicySnapshotPayload payload) {
        StringBuilder builder = new StringBuilder(VERSION_HEADER).append('\n');
        line(builder, "assignmentId", payload.assignmentId());
        line(builder, "assignmentStatus", payload.assignmentStatus().name());
        line(builder, "categories", enumList(payload.categories()));
        line(builder, "childProfileId", payload.childProfileId());
        line(builder, "controlLevel", payload.controlLevel().name());
        line(builder, "deviceId", payload.deviceId());
        line(builder, "effectiveAt", payload.effectiveAt());
        line(builder, "expiresAt", payload.expiresAt());
        line(builder, "familyId", payload.familyId());
        line(builder, "issuedAt", payload.issuedAt());
        line(builder, "locked", Boolean.toString(payload.locked()));
        line(builder, "policyId", payload.policyId());
        line(builder, "policyStatus", payload.policyStatus().name());
        line(builder, "policyVersion", payload.policyVersion());
        line(builder, "revoked", Boolean.toString(payload.revoked()));
        line(builder, "versionNumber", Long.toString(payload.versionNumber()));
        List<PolicySnapshotFilterRule> rules = payload.rules() == null ? List.of() : payload.rules();
        line(builder, "rules.count", Integer.toString(rules.size()));
        rules.stream()
            .sorted(Comparator.comparing(PolicySnapshotFilterRule::id))
            .forEach(rule -> appendRule(builder, rule));
        return builder.toString();
    }

    private static void appendRule(StringBuilder builder, PolicySnapshotFilterRule rule) {
        String prefix = "rule." + encoded(rule.id()) + ".";
        line(builder, prefix + "action", rule.action().name());
        line(builder, prefix + "enabled", Boolean.toString(rule.enabled()));
        line(builder, prefix + "normalizedValue", rule.normalizedValue());
        line(builder, prefix + "platformScope", enumList(rule.platformScope()));
        line(builder, prefix + "priority", rule.priority() == null ? "" : rule.priority().toString());
        line(builder, prefix + "threshold", rule.threshold() == null ? "" : rule.threshold().toString());
        line(builder, prefix + "type", rule.type().name());
        line(builder, prefix + "value", rule.value());
    }

    private static String enumList(List<? extends Enum<?>> values) {
        if (values == null || values.isEmpty()) {
            return "";
        }
        return values.stream()
            .map(Enum::name)
            .sorted()
            .collect(Collectors.joining(","));
    }

    private static void line(StringBuilder builder, String key, UUID value) {
        line(builder, key, value.toString());
    }

    private static void line(StringBuilder builder, String key, Instant value) {
        line(builder, key, value == null ? "" : value.toString());
    }

    private static void line(StringBuilder builder, String key, String value) {
        builder.append(key).append('=').append(encoded(value)).append('\n');
    }

    private static String encoded(String value) {
        return Base64.getUrlEncoder()
            .withoutPadding()
            .encodeToString((value == null ? "" : value).getBytes(StandardCharsets.UTF_8));
    }
}

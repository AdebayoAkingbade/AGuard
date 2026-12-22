package ai.aguard.backend.filterrules;

import java.util.Comparator;
import java.util.List;

final class FilterRuleMapper {

    private FilterRuleMapper() {
    }

    static FilterRuleResponse toResponse(FilterRuleEntity entity) {
        return new FilterRuleResponse(
            entity.getId(),
            entity.getProfile().getId(),
            entity.getType(),
            entity.getValue(),
            entity.getNormalizedValue(),
            entity.getAction(),
            entity.getThreshold(),
            entity.getPriority(),
            entity.isEnabled(),
            sortedPlatforms(entity),
            sortedLanguages(entity),
            entity.getCreatedAt(),
            entity.getUpdatedAt(),
            entity.getVersion()
        );
    }

    private static List<SupportedPlatform> sortedPlatforms(FilterRuleEntity entity) {
        return entity.getPlatformScope()
            .stream()
            .sorted(Comparator.comparing(Enum::name))
            .toList();
    }

    private static List<String> sortedLanguages(FilterRuleEntity entity) {
        return entity.getLanguageScope()
            .stream()
            .sorted()
            .toList();
    }
}

package ai.aguard.backend.family;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

final class DefaultProtectionCatalog {

    private DefaultProtectionCatalog() {
    }

    static Set<ProtectionCategory> categoriesFor(
        ProtectionPreset preset,
        List<ProtectionCategory> requestedCategories
    ) {
        if (preset == ProtectionPreset.CUSTOM && requestedCategories != null && !requestedCategories.isEmpty()) {
            return new LinkedHashSet<>(requestedCategories);
        }

        return switch (preset) {
            case CHILD -> new LinkedHashSet<>(List.of(
                ProtectionCategory.ADULT_CONTENT,
                ProtectionCategory.SEXUAL_CONTENT,
                ProtectionCategory.GAMBLING,
                ProtectionCategory.DRUGS,
                ProtectionCategory.VIOLENCE,
                ProtectionCategory.HARASSMENT,
                ProtectionCategory.DANGEROUS_CHALLENGES,
                ProtectionCategory.OTHER_AGE_INAPPROPRIATE_CONTENT
            ));
            case TEEN -> new LinkedHashSet<>(List.of(
                ProtectionCategory.ADULT_CONTENT,
                ProtectionCategory.SEXUAL_CONTENT,
                ProtectionCategory.GAMBLING,
                ProtectionCategory.DRUGS,
                ProtectionCategory.DANGEROUS_CHALLENGES
            ));
            case CUSTOM -> new LinkedHashSet<>(List.of(
                ProtectionCategory.ADULT_CONTENT,
                ProtectionCategory.GAMBLING,
                ProtectionCategory.DANGEROUS_CHALLENGES
            ));
        };
    }
}

package ai.aguard.backend.family;

import java.util.List;

public record PrivacySafeActivityResponse(
    int blockedToday,
    int warningsToday,
    List<CategoryActivityResponse> categories
) {
}

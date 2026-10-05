package ai.aguard.backend.family;

import java.util.UUID;

public record FamilySummaryResponse(UUID id, String name, boolean protectionOn) {
}

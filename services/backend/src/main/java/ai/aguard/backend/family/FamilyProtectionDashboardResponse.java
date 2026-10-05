package ai.aguard.backend.family;

import java.util.List;

public record FamilyProtectionDashboardResponse(
    FamilySummaryResponse family,
    List<ChildProfileResponse> children,
    List<ProtectedDeviceResponse> devices,
    PrivacySafeActivityResponse activity
) {
}

package ai.aguard.backend.family;

import java.util.UUID;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

@Service
public class FamilyDecisionContextService {

    private final FamilyRepository familyRepository;
    private final ChildProfileRepository childRepository;
    private final ProtectedDeviceRepository deviceRepository;

    FamilyDecisionContextService(
        FamilyRepository familyRepository,
        ChildProfileRepository childRepository,
        ProtectedDeviceRepository deviceRepository
    ) {
        this.familyRepository = familyRepository;
        this.childRepository = childRepository;
        this.deviceRepository = deviceRepository;
    }

    public ResolvedProtectionContext resolveForParentReceipt(
        UUID parentUserId,
        UUID requestedFamilyId,
        UUID requestedChildProfileId,
        UUID requestedDeviceId
    ) {
        if (requestedFamilyId == null && requestedChildProfileId == null && requestedDeviceId == null) {
            return null;
        }

        FamilyEntity family = requestedFamilyId == null
            ? null
            : familyRepository.findById(requestedFamilyId)
                .orElseThrow(() -> new AccessDeniedException("Family was not found for this parent."));
        if (family != null) {
            FamilyProtectionSecurity.requireParentOwnsFamily(family, parentUserId);
        }

        ChildProfileEntity child = requestedChildProfileId == null
            ? null
            : childRepository.findByIdAndFamilyOwnerUserId(requestedChildProfileId, parentUserId)
                .orElseThrow(() -> new AccessDeniedException("Child profile was not found for this parent."));
        if (family != null && child != null) {
            FamilyProtectionSecurity.requireChildBelongsToFamily(child, family);
        }

        ProtectedDeviceEntity device = requestedDeviceId == null
            ? null
            : deviceRepository.findByIdAndFamilyOwnerUserId(requestedDeviceId, parentUserId)
                .orElseThrow(() -> new AccessDeniedException("Device was not found for this parent."));
        if (device != null && child != null) {
            FamilyProtectionSecurity.requireDeviceBelongsToChild(device, child);
        }
        if (family == null && child != null) {
            family = child.getFamily();
        }
        if (family == null && device != null) {
            family = device.getFamily();
        }
        if (child == null && device != null) {
            child = device.getChildProfile();
        }

        return family == null
            ? null
            : new ResolvedProtectionContext(
                family.getId(),
                child == null ? null : child.getId(),
                device == null ? null : device.getId()
            );
    }
}

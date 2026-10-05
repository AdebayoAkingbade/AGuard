package ai.aguard.backend.family;

import ai.aguard.backend.common.AuthenticatedUser;
import ai.aguard.backend.common.CurrentUserProvider;
import ai.aguard.backend.filterrules.AppUserEntity;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FamilyProtectionService {

    private final FamilyAppUserRepository userRepository;
    private final FamilyRepository familyRepository;
    private final ChildProfileRepository childRepository;
    private final ProtectedDeviceRepository deviceRepository;
    private final ProtectionPolicyRepository policyRepository;
    private final DevicePolicyAssignmentRepository assignmentRepository;
    private final ProtectionRequestRepository requestRepository;
    private final ProtectionFeedbackRepository feedbackRepository;
    private final FamilyAuditEventRepository auditRepository;
    private final CurrentUserProvider currentUserProvider;
    private final PolicySnapshotSigner policySnapshotSigner;
    private final ParentStepUpAuthorizationService stepUpAuthorizationService;
    private final DeviceCredentialService deviceCredentialService;
    private final FamilyActivityRepository activityRepository;

    public FamilyProtectionService(
        FamilyAppUserRepository userRepository,
        FamilyRepository familyRepository,
        ChildProfileRepository childRepository,
        ProtectedDeviceRepository deviceRepository,
        ProtectionPolicyRepository policyRepository,
        DevicePolicyAssignmentRepository assignmentRepository,
        ProtectionRequestRepository requestRepository,
        ProtectionFeedbackRepository feedbackRepository,
        FamilyAuditEventRepository auditRepository,
        CurrentUserProvider currentUserProvider,
        PolicySnapshotSigner policySnapshotSigner,
        ParentStepUpAuthorizationService stepUpAuthorizationService,
        DeviceCredentialService deviceCredentialService,
        FamilyActivityRepository activityRepository
    ) {
        this.userRepository = userRepository;
        this.familyRepository = familyRepository;
        this.childRepository = childRepository;
        this.deviceRepository = deviceRepository;
        this.policyRepository = policyRepository;
        this.assignmentRepository = assignmentRepository;
        this.requestRepository = requestRepository;
        this.feedbackRepository = feedbackRepository;
        this.auditRepository = auditRepository;
        this.currentUserProvider = currentUserProvider;
        this.policySnapshotSigner = policySnapshotSigner;
        this.stepUpAuthorizationService = stepUpAuthorizationService;
        this.deviceCredentialService = deviceCredentialService;
        this.activityRepository = activityRepository;
    }

    @Transactional
    public FamilyProtectionDashboardResponse dashboard() {
        AuthenticatedUser authenticatedUser = currentUserProvider.currentUser();
        FamilyEntity family = ensureFamily(authenticatedUser);
        List<DevicePolicyAssignmentEntity> assignments =
            assignmentRepository.findByFamilyOwnerUserId(authenticatedUser.userId());
        List<ChildProfileResponse> children = childRepository
            .findByFamilyOwnerUserIdOrderByCreatedAtAsc(authenticatedUser.userId())
            .stream()
            .map(child -> FamilyProtectionMapper.childResponse(child, assignments))
            .toList();
        List<ProtectedDeviceResponse> devices = deviceRepository
            .findByFamilyOwnerUserIdOrderByCreatedAtAsc(authenticatedUser.userId())
            .stream()
            .map(device -> FamilyProtectionMapper.deviceResponse(device, assignments))
            .toList();

        boolean protectionOn = assignments
            .stream()
            .anyMatch(assignment -> assignment.getAssignmentStatus() == PolicyAssignmentStatus.ACTIVE);

        return new FamilyProtectionDashboardResponse(
            new FamilySummaryResponse(family.getId(), family.getName(), protectionOn),
            children,
            devices,
            privacySafeActivity(family.getId())
        );
    }

    @Transactional
    public ChildProfileResponse createChild(CreateChildProfileRequest request) {
        AuthenticatedUser authenticatedUser = currentUserProvider.currentUser();
        AppUserEntity parent = ensureUser(authenticatedUser);
        FamilyEntity family = ensureFamily(authenticatedUser, parent);
        ChildProfileEntity child = childRepository.save(new ChildProfileEntity(
            UUID.randomUUID(),
            family,
            request.displayName().trim(),
            request.preset()
        ));
        audit(family, parent, "CHILD_PROFILE_CREATED", child.getId(), "Parent added a child profile.");
        return FamilyProtectionMapper.childResponse(child, List.of());
    }

    @Transactional
    public ProtectedDeviceResponse registerDevice(RegisterDeviceRequest request) {
        AuthenticatedUser authenticatedUser = currentUserProvider.currentUser();
        AppUserEntity parent = ensureUser(authenticatedUser);
        FamilyEntity family = ensureFamily(authenticatedUser, parent);
        ChildProfileEntity child = childRepository
            .findByIdAndFamilyOwnerUserId(request.childProfileId(), authenticatedUser.userId())
            .orElseThrow(() -> new AccessDeniedException("Child profile was not found for this parent."));
        FamilyProtectionSecurity.requireChildBelongsToFamily(child, family);

        ProtectedDeviceEntity device = deviceRepository.save(new ProtectedDeviceEntity(
            UUID.randomUUID(),
            family,
            child,
            request.name().trim(),
            request.platform().trim(),
            request.surface().trim()
        ));
        audit(family, parent, "DEVICE_REGISTERED", device.getId(), "Parent registered a protected device.");
        return FamilyProtectionMapper.deviceResponse(device, List.of());
    }

    @Transactional
    public PolicyAssignmentResponse assignPolicy(AssignPolicyRequest request) {
        AuthenticatedUser authenticatedUser = currentUserProvider.currentUser();
        AppUserEntity parent = ensureUser(authenticatedUser);
        FamilyEntity family = ensureFamily(authenticatedUser, parent);
        ChildProfileEntity child = childRepository
            .findByIdAndFamilyOwnerUserId(request.childProfileId(), authenticatedUser.userId())
            .orElseThrow(() -> new AccessDeniedException("Child profile was not found for this parent."));
        ProtectedDeviceEntity device = deviceRepository
            .findByIdAndFamilyOwnerUserId(request.deviceId(), authenticatedUser.userId())
            .orElseThrow(() -> new AccessDeniedException("Device was not found for this parent."));
        FamilyProtectionSecurity.requireChildBelongsToFamily(child, family);
        FamilyProtectionSecurity.requireDeviceBelongsToChild(device, child);
        FamilyProtectionSecurity.requireDeviceCanReceivePolicy(device);

        DevicePolicyAssignmentEntity currentAssignment = assignmentRepository
            .findFirstByDeviceIdOrderByCreatedAtDesc(device.getId())
            .orElse(null);
        if (currentAssignment != null) {
            FamilyProtectionSecurity.requireExpectedPolicyVersion(
                currentAssignment,
                request.expectedPreviousPolicyVersion()
            );
            if (currentAssignment.getLockState() == PolicyLockState.LOCKED) {
                stepUpAuthorizationService.consume(
                    authenticatedUser.userId(),
                    currentAssignment.getFamily().getId(),
                    StepUpAuthorizationContext.LOCKED_POLICY_CHANGE,
                    request.stepUpToken()
                );
            }
        }

        ProtectionPolicyEntity policy = createPolicy(family, child, request.preset(), request.categories());
        DevicePolicyAssignmentEntity assignment = assignmentRepository.save(new DevicePolicyAssignmentEntity(
            UUID.randomUUID(),
            family,
            child,
            device,
            policy,
            request.controlLevel() == null ? PolicyControlLevel.PARENT_CONTROLLED : request.controlLevel(),
            Boolean.FALSE.equals(request.locked()) ? PolicyLockState.UNLOCKED : PolicyLockState.LOCKED
        ));
        audit(family, parent, "POLICY_ASSIGNED", assignment.getId(), "Parent assigned protection to a device.");
        return FamilyProtectionMapper.assignmentResponse(assignment);
    }

    @Transactional
    public PolicyAssignmentResponse updateAssignment(UUID assignmentId, UpdatePolicyAssignmentRequest request) {
        AuthenticatedUser authenticatedUser = currentUserProvider.currentUser();
        AppUserEntity parent = ensureUser(authenticatedUser);
        DevicePolicyAssignmentEntity assignment = assignmentRepository
            .findByIdAndFamilyOwnerUserId(assignmentId, authenticatedUser.userId())
            .orElseThrow(() -> new AccessDeniedException("Policy assignment was not found for this parent."));
        FamilyProtectionSecurity.requireAssignmentCanSync(assignment);
        FamilyProtectionSecurity.requireExpectedPolicyVersion(assignment, request.expectedPolicyVersion());
        if (request.actor() == PolicyMutationActor.CHILD_DEVICE) {
            FamilyProtectionSecurity.requireMutationAllowed(assignment, request.actor(), false);
        }
        boolean lockedMutation = assignment.getLockState() == PolicyLockState.LOCKED;
        if (lockedMutation) {
            stepUpAuthorizationService.consume(
                authenticatedUser.userId(),
                assignment.getFamily().getId(),
                StepUpAuthorizationContext.LOCKED_POLICY_CHANGE,
                request.stepUpToken()
            );
        }
        FamilyProtectionSecurity.requireMutationAllowed(
            assignment,
            request.actor(),
            lockedMutation
        );

        ProtectionPreset preset = request.preset() == null
            ? assignment.getPolicy().getProtectionPreset()
            : request.preset();
        PolicyControlLevel controlLevel = request.controlLevel() == null
            ? assignment.getControlLevel()
            : request.controlLevel();
        PolicyLockState lockState = request.locked() == null
            ? assignment.getLockState()
            : (request.locked() ? PolicyLockState.LOCKED : PolicyLockState.UNLOCKED);
        ProtectionPolicyEntity policy = createPolicy(
            assignment.getFamily(),
            assignment.getChildProfile(),
            preset,
            request.categories()
        );
        assignment.updatePolicy(policy, controlLevel, lockState);
        audit(
            assignment.getFamily(),
            parent,
            "POLICY_UPDATED",
            assignment.getId(),
            "Parent updated a device protection assignment."
        );
        return FamilyProtectionMapper.assignmentResponse(assignment);
    }

    @Transactional
    public void revokeDevice(UUID deviceId, String stepUpToken) {
        AuthenticatedUser authenticatedUser = currentUserProvider.currentUser();
        AppUserEntity parent = ensureUser(authenticatedUser);
        ProtectedDeviceEntity device = deviceRepository
            .findByIdAndFamilyOwnerUserId(deviceId, authenticatedUser.userId())
            .orElseThrow(() -> new AccessDeniedException("Device was not found for this parent."));
        stepUpAuthorizationService.consume(
            authenticatedUser.userId(),
            device.getFamily().getId(),
            StepUpAuthorizationContext.DEVICE_REMOVE,
            stepUpToken
        );
        Instant revokedAt = Instant.now();
        device.revoke(revokedAt);
        assignmentRepository
            .findFirstByDeviceIdOrderByCreatedAtDesc(device.getId())
            .ifPresent(assignment -> assignment.revoke(revokedAt));
        audit(device.getFamily(), parent, "DEVICE_REVOKED", device.getId(), "Parent revoked a protected device.");
    }

    @Transactional
    public DevicePolicySyncResponse devicePolicy(UUID deviceId) {
        AuthenticatedUser authenticatedUser = currentUserProvider.currentUser();
        ProtectedDeviceEntity device = deviceRepository
            .findByIdAndFamilyOwnerUserId(deviceId, authenticatedUser.userId())
            .orElseThrow(() -> new AccessDeniedException("Device was not found for this parent."));
        DevicePolicyAssignmentEntity assignment = assignmentRepository
            .findFirstByDeviceIdOrderByCreatedAtDesc(device.getId())
            .orElseThrow(() -> new IllegalArgumentException("Device does not have an assigned protection policy."));
        FamilyProtectionSecurity.requireAssignmentCanSync(assignment);
        Instant syncedAt = Instant.now();
        device.markSynced(syncedAt);
        assignment.markSynced(syncedAt);
        return FamilyProtectionMapper.syncResponse(assignment, policySnapshotSigner.sign(assignment, syncedAt));
    }

    @Transactional
    public DevicePolicySyncResponse devicePolicyForCredential(String credentialToken) {
        ProtectedDeviceEntity device = deviceCredentialService.requireActiveDevice(credentialToken);
        DevicePolicyAssignmentEntity assignment = assignmentRepository
            .findFirstByDeviceIdOrderByCreatedAtDesc(device.getId())
            .orElseThrow(() -> new IllegalArgumentException("Device does not have an assigned protection policy."));
        FamilyProtectionSecurity.requireAssignmentCanSync(assignment);
        Instant syncedAt = Instant.now();
        device.markSynced(syncedAt);
        assignment.markSynced(syncedAt);
        return FamilyProtectionMapper.syncResponse(assignment, policySnapshotSigner.sign(assignment, syncedAt));
    }

    @Transactional
    public ProtectionRequestResponse createProtectionRequest(CreateProtectionRequestRequest request) {
        AuthenticatedUser authenticatedUser = currentUserProvider.currentUser();
        AppUserEntity requester = ensureUser(authenticatedUser);
        FamilyEntity family = familyForOptionalContext(authenticatedUser.userId(), request.familyId());
        ChildProfileEntity child = childForOptionalContext(authenticatedUser.userId(), request.childProfileId());
        if (family != null && child != null) {
            FamilyProtectionSecurity.requireChildBelongsToFamily(child, family);
        }
        ProtectionRequestEntity saved = requestRepository.save(new ProtectionRequestEntity(
            UUID.randomUUID(),
            requester,
            family,
            child,
            request.category(),
            request.reason().trim()
        ));
        if (family != null) {
            audit(family, requester, "PROTECTION_REQUEST_CREATED", saved.getId(), "Protection request created.");
        }
        return new ProtectionRequestResponse(saved.getId(), saved.getCategory(), saved.getStatus(), saved.getCreatedAt());
    }

    @Transactional
    public ProtectionFeedbackResponse submitFeedback(SubmitProtectionFeedbackRequest request) {
        AuthenticatedUser authenticatedUser = currentUserProvider.currentUser();
        AppUserEntity reporter = ensureUser(authenticatedUser);
        FamilyEntity family = familyForOptionalContext(authenticatedUser.userId(), request.familyId());
        ChildProfileEntity child = childForOptionalContext(authenticatedUser.userId(), request.childProfileId());
        ProtectedDeviceEntity device = deviceForOptionalContext(authenticatedUser.userId(), request.deviceId());
        if (family != null && child != null) {
            FamilyProtectionSecurity.requireChildBelongsToFamily(child, family);
        }
        if (device != null && child != null) {
            FamilyProtectionSecurity.requireDeviceBelongsToChild(device, child);
        }
        if (family != null && device != null && !device.getFamily().getId().equals(family.getId())) {
            throw new AccessDeniedException("Device does not belong to this family.");
        }
        if (family == null && device != null) {
            family = device.getFamily();
        }
        if (child == null && device != null) {
            child = device.getChildProfile();
        }
        ProtectionFeedbackEntity saved = feedbackRepository.save(new ProtectionFeedbackEntity(
            UUID.randomUUID(),
            reporter,
            family,
            child,
            device,
            request.decisionId() == null ? null : request.decisionId().trim(),
            request.contentHash() == null ? null : request.contentHash().trim(),
            request.category(),
            request.reason() == null ? null : request.reason().trim()
        ));
        if (family != null) {
            audit(family, reporter, "FEEDBACK_SUBMITTED", saved.getId(), "Privacy-safe feedback submitted.");
        }
        return new ProtectionFeedbackResponse(saved.getId());
    }

    private FamilyEntity familyForOptionalContext(UUID parentUserId, UUID familyId) {
        if (familyId == null) {
            return null;
        }
        FamilyEntity family = familyRepository.findById(familyId)
            .orElseThrow(() -> new AccessDeniedException("Family was not found for this parent."));
        FamilyProtectionSecurity.requireParentOwnsFamily(family, parentUserId);
        return family;
    }

    private ChildProfileEntity childForOptionalContext(UUID parentUserId, UUID childProfileId) {
        if (childProfileId == null) {
            return null;
        }
        return childRepository.findByIdAndFamilyOwnerUserId(childProfileId, parentUserId)
            .orElseThrow(() -> new AccessDeniedException("Child profile was not found for this parent."));
    }

    private ProtectedDeviceEntity deviceForOptionalContext(UUID parentUserId, UUID deviceId) {
        if (deviceId == null) {
            return null;
        }
        return deviceRepository.findByIdAndFamilyOwnerUserId(deviceId, parentUserId)
            .orElseThrow(() -> new AccessDeniedException("Device was not found for this parent."));
    }

    private ProtectionPolicyEntity createPolicy(
        FamilyEntity family,
        ChildProfileEntity child,
        ProtectionPreset preset,
        List<ProtectionCategory> categories
    ) {
        String policyVersion = "family-policy-" + UUID.randomUUID();
        return policyRepository.save(new ProtectionPolicyEntity(
            UUID.randomUUID(),
            family,
            child,
            policyVersion,
            preset,
            DefaultProtectionCatalog.categoriesFor(preset, categories)
        ));
    }

    private FamilyEntity ensureFamily(AuthenticatedUser authenticatedUser) {
        AppUserEntity user = ensureUser(authenticatedUser);
        return ensureFamily(authenticatedUser, user);
    }

    private FamilyEntity ensureFamily(AuthenticatedUser authenticatedUser, AppUserEntity user) {
        return familyRepository.findFirstByOwnerUserIdOrderByCreatedAtAsc(authenticatedUser.userId())
            .orElseGet(() -> {
                FamilyEntity family = familyRepository.save(new FamilyEntity(
                    UUID.randomUUID(),
                    user,
                    "Family"
                ));
                audit(family, user, "FAMILY_CREATED", family.getId(), "Parent family created.");
                return family;
            });
    }

    private AppUserEntity ensureUser(AuthenticatedUser authenticatedUser) {
        return userRepository.findById(authenticatedUser.userId())
            .orElseGet(() -> userRepository.save(new AppUserEntity(
                authenticatedUser.userId(),
                authenticatedUser.email(),
                authenticatedUser.displayName()
            )));
    }

    private PrivacySafeActivityResponse privacySafeActivity(UUID familyId) {
        Instant startOfToday = LocalDate.now(ZoneOffset.UTC).atStartOfDay().toInstant(ZoneOffset.UTC);
        return activityRepository.today(familyId, startOfToday, startOfToday.plusSeconds(86_400));
    }

    private void audit(
        FamilyEntity family,
        AppUserEntity actor,
        String eventType,
        UUID targetId,
        String detail
    ) {
        auditRepository.save(new FamilyAuditEventEntity(
            UUID.randomUUID(),
            family,
            actor,
            eventType,
            targetId,
            detail
        ));
    }
}

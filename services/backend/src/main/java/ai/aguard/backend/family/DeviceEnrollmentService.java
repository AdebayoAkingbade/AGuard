package ai.aguard.backend.family;

import ai.aguard.backend.common.AuthenticatedUser;
import ai.aguard.backend.common.CurrentUserProvider;
import ai.aguard.backend.filterrules.AppUserEntity;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class DeviceEnrollmentService {

    static final Duration ENROLLMENT_CODE_TTL = Duration.ofMinutes(15);

    private static final String ENROLLMENT_CODE_PREFIX = "age_";

    private final FamilyAppUserRepository userRepository;
    private final FamilyRepository familyRepository;
    private final ChildProfileRepository childRepository;
    private final ProtectedDeviceRepository deviceRepository;
    private final DeviceEnrollmentChallengeRepository enrollmentRepository;
    private final SecureTokenService tokenService;
    private final DeviceCredentialService credentialService;
    private final CurrentUserProvider currentUserProvider;

    DeviceEnrollmentService(
        FamilyAppUserRepository userRepository,
        FamilyRepository familyRepository,
        ChildProfileRepository childRepository,
        ProtectedDeviceRepository deviceRepository,
        DeviceEnrollmentChallengeRepository enrollmentRepository,
        SecureTokenService tokenService,
        DeviceCredentialService credentialService,
        CurrentUserProvider currentUserProvider
    ) {
        this.userRepository = userRepository;
        this.familyRepository = familyRepository;
        this.childRepository = childRepository;
        this.deviceRepository = deviceRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.tokenService = tokenService;
        this.credentialService = credentialService;
        this.currentUserProvider = currentUserProvider;
    }

    @Transactional
    public DeviceEnrollmentChallengeResponse createChallenge(CreateDeviceEnrollmentRequest request) {
        AuthenticatedUser authenticatedUser = currentUserProvider.currentUser();
        AppUserEntity parent = ensureUser(authenticatedUser);
        FamilyEntity family = ensureFamily(authenticatedUser, parent);
        ChildProfileEntity child = childRepository
            .findByIdAndFamilyOwnerUserId(request.childProfileId(), authenticatedUser.userId())
            .orElseThrow(() -> new AccessDeniedException("Child profile was not found for this parent."));
        FamilyProtectionSecurity.requireChildBelongsToFamily(child, family);

        String oneTimeCode = tokenService.randomToken(ENROLLMENT_CODE_PREFIX, 20);
        Instant expiresAt = Instant.now().plus(ENROLLMENT_CODE_TTL);
        DeviceEnrollmentChallengeEntity saved = enrollmentRepository.save(new DeviceEnrollmentChallengeEntity(
            UUID.randomUUID(),
            family,
            child,
            parent,
            tokenService.hashToken(oneTimeCode),
            expiresAt
        ));
        return new DeviceEnrollmentChallengeResponse(
            saved.getId(),
            child.getId(),
            oneTimeCode,
            expiresAt
        );
    }

    @Transactional
    public DeviceEnrollmentResponse redeem(RedeemDeviceEnrollmentRequest request) {
        Instant now = Instant.now();
        DeviceEnrollmentChallengeEntity challenge = enrollmentRepository
            .findByIdAndStatus(request.enrollmentId(), DeviceEnrollmentStatus.ACTIVE)
            .orElseThrow(() -> new AccessDeniedException("Device enrollment is invalid or expired."));
        if (!challenge.activeAt(now)) {
            challenge.markExpired();
            throw new AccessDeniedException("Device enrollment is invalid or expired.");
        }
        if (!challenge.getCodeHash().equals(tokenService.hashToken(request.oneTimeCode()))) {
            throw new AccessDeniedException("Device enrollment is invalid or expired.");
        }

        ProtectedDeviceEntity device = deviceRepository.save(new ProtectedDeviceEntity(
            UUID.randomUUID(),
            challenge.getFamily(),
            challenge.getChildProfile(),
            request.deviceName().trim(),
            request.platform().trim(),
            request.surface().trim()
        ));
        if (request.devicePublicKey() != null && !request.devicePublicKey().isBlank()) {
            device.setDevicePublicKey(request.devicePublicKey().trim());
        }
        DeviceCredentialService.DeviceCredential credential = credentialService.issueCredential(device, now);
        challenge.markRedeemed(device.getId(), now);
        return new DeviceEnrollmentResponse(
            device.getId(),
            device.getFamily().getId(),
            device.getChildProfile().getId(),
            credential.token(),
            credential.expiresAt()
        );
    }

    private FamilyEntity ensureFamily(AuthenticatedUser authenticatedUser, AppUserEntity user) {
        return familyRepository.findFirstByOwnerUserIdOrderByCreatedAtAsc(authenticatedUser.userId())
            .orElseGet(() -> familyRepository.save(new FamilyEntity(
                UUID.randomUUID(),
                user,
                "Family"
            )));
    }

    private AppUserEntity ensureUser(AuthenticatedUser authenticatedUser) {
        return userRepository.findById(authenticatedUser.userId())
            .orElseGet(() -> userRepository.save(new AppUserEntity(
                authenticatedUser.userId(),
                authenticatedUser.email(),
                authenticatedUser.displayName()
            )));
    }
}

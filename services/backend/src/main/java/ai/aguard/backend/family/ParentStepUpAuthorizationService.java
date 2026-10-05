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
class ParentStepUpAuthorizationService {

    static final Duration STEP_UP_TTL = Duration.ofMinutes(10);

    private static final String STEP_UP_TOKEN_PREFIX = "asu_";

    private final FamilyAppUserRepository userRepository;
    private final FamilyRepository familyRepository;
    private final ParentStepUpAuthorizationRepository authorizationRepository;
    private final SecureTokenService tokenService;
    private final CurrentUserProvider currentUserProvider;

    ParentStepUpAuthorizationService(
        FamilyAppUserRepository userRepository,
        FamilyRepository familyRepository,
        ParentStepUpAuthorizationRepository authorizationRepository,
        SecureTokenService tokenService,
        CurrentUserProvider currentUserProvider
    ) {
        this.userRepository = userRepository;
        this.familyRepository = familyRepository;
        this.authorizationRepository = authorizationRepository;
        this.tokenService = tokenService;
        this.currentUserProvider = currentUserProvider;
    }

    @Transactional
    public ParentStepUpAuthorizationResponse authorize(CreateParentStepUpAuthorizationRequest request) {
        AuthenticatedUser authenticatedUser = currentUserProvider.currentUser();
        AppUserEntity parent = ensureUser(authenticatedUser);
        FamilyEntity family = request.familyId() == null
            ? ensureFamily(authenticatedUser, parent)
            : familyRepository.findById(request.familyId())
                .orElseThrow(() -> new AccessDeniedException("Family was not found for this parent."));
        FamilyProtectionSecurity.requireParentOwnsFamily(family, authenticatedUser.userId());

        // The backend contract expects the configured identity provider to validate reauth/MFA upstream.
        if (request.providerAssertion().isBlank()) {
            throw new AccessDeniedException("Step-up authorization requires a provider assertion.");
        }

        String token = tokenService.randomToken(STEP_UP_TOKEN_PREFIX, 32);
        Instant expiresAt = Instant.now().plus(STEP_UP_TTL);
        authorizationRepository.save(new ParentStepUpAuthorizationEntity(
            UUID.randomUUID(),
            parent,
            family,
            request.context(),
            tokenService.hashToken(token),
            expiresAt
        ));
        return new ParentStepUpAuthorizationResponse(token, request.context(), expiresAt);
    }

    @Transactional
    public void consume(
        UUID parentUserId,
        UUID familyId,
        StepUpAuthorizationContext context,
        String token
    ) {
        if (token == null || token.isBlank()) {
            throw new AccessDeniedException("Sensitive parent action requires step-up authorization.");
        }
        ParentStepUpAuthorizationEntity authorization = authorizationRepository
            .findByTokenHash(tokenService.hashToken(token))
            .orElseThrow(() -> new AccessDeniedException("Step-up authorization is invalid or expired."));
        Instant now = Instant.now();
        if (!authorization.validFor(parentUserId, familyId, context, now)) {
            throw new AccessDeniedException("Step-up authorization is invalid or expired.");
        }
        authorization.consume(now);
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

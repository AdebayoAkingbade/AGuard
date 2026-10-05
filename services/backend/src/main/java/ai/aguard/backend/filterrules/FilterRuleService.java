package ai.aguard.backend.filterrules;

import ai.aguard.backend.common.AuthenticatedUser;
import ai.aguard.backend.common.CurrentUserProvider;
import ai.aguard.backend.family.FamilyDecisionContextService;
import ai.aguard.backend.family.ResolvedProtectionContext;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FilterRuleService {

    static final String POLICY_VERSION = "filter-policy-2026-07-30";
    private static final int DEFAULT_PRIORITY = 100;
    private static final Logger LOGGER = LoggerFactory.getLogger(FilterRuleService.class);

    private final AppUserRepository userRepository;
    private final FilterProfileRepository profileRepository;
    private final FilterRuleRepository ruleRepository;
    private final FilterDecisionRepository decisionRepository;
    private final CurrentUserProvider currentUserProvider;
    private final FamilyDecisionContextService familyDecisionContextService;

    public FilterRuleService(
        AppUserRepository userRepository,
        FilterProfileRepository profileRepository,
        FilterRuleRepository ruleRepository,
        FilterDecisionRepository decisionRepository,
        CurrentUserProvider currentUserProvider,
        FamilyDecisionContextService familyDecisionContextService
    ) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.ruleRepository = ruleRepository;
        this.decisionRepository = decisionRepository;
        this.currentUserProvider = currentUserProvider;
        this.familyDecisionContextService = familyDecisionContextService;
    }

    @Transactional
    public List<FilterRuleResponse> listRules() {
        AuthenticatedUser user = currentUserProvider.currentUser();
        FilterProfileEntity profile = ensureActiveProfile(user);
        return ruleRepository.findByProfileIdOrderByPriorityDescUpdatedAtDesc(profile.getId())
            .stream()
            .map(FilterRuleMapper::toResponse)
            .toList();
    }

    @Transactional
    public FilterRuleResponse createRule(CreateFilterRuleRequest request) {
        AuthenticatedUser user = currentUserProvider.currentUser();
        UUID userId = user.userId();
        FilterProfileEntity profile = ensureActiveProfile(user);
        String normalizedValue = TextNormalizer.normalizeRuleValue(request.value());
        if (normalizedValue.isBlank()) {
            throw new IllegalArgumentException("Rule value must contain searchable text.");
        }

        boolean enabled = request.enabled() == null || request.enabled();
        if (
            enabled &&
            ruleRepository.existsByProfileIdAndTypeAndNormalizedValueAndActionAndEnabledTrue(
                profile.getId(),
                request.type(),
                normalizedValue,
                request.action()
            )
        ) {
            throw new IllegalArgumentException("An enabled rule already exists for this type, value, and action.");
        }

        FilterRuleEntity entity = new FilterRuleEntity(
            UUID.randomUUID(),
            profile,
            request.type(),
            request.value().trim(),
            normalizedValue,
            request.action(),
            request.threshold(),
            request.priority() == null ? DEFAULT_PRIORITY : request.priority(),
            enabled
        );
        entity.setPlatformScope(new LinkedHashSet<>(request.platformScope() == null ? List.of() : request.platformScope()));
        entity.setLanguageScope(new LinkedHashSet<>(request.languageScope() == null ? List.of() : request.languageScope()));

        FilterRuleEntity saved = ruleRepository.save(entity);
        LOGGER.info(
            "filter_rule_created userId={} profileId={} ruleId={} type={} action={}",
            userId,
            profile.getId(),
            saved.getId(),
            saved.getType(),
            saved.getAction()
        );
        return FilterRuleMapper.toResponse(saved);
    }

    @Transactional
    public FilterRuleResponse updateRule(UUID ruleId, UpdateFilterRuleRequest request) {
        UUID userId = currentUserProvider.currentUser().userId();
        FilterRuleEntity entity = ruleRepository.findByIdAndProfileUserId(ruleId, userId)
            .orElseThrow(() -> new AccessDeniedException("Filter rule was not found for this user."));
        String normalizedValue = request.value() == null
            ? entity.getNormalizedValue()
            : TextNormalizer.normalizeRuleValue(request.value());
        if (normalizedValue.isBlank()) {
            throw new IllegalArgumentException("Rule value must contain searchable text.");
        }

        entity.update(request, normalizedValue);
        LOGGER.info("filter_rule_updated userId={} ruleId={}", userId, entity.getId());
        return FilterRuleMapper.toResponse(entity);
    }

    @Transactional
    public void deleteRule(UUID ruleId) {
        UUID userId = currentUserProvider.currentUser().userId();
        FilterRuleEntity entity = ruleRepository.findByIdAndProfileUserId(ruleId, userId)
            .orElseThrow(() -> new AccessDeniedException("Filter rule was not found for this user."));
        ruleRepository.delete(entity);
        LOGGER.info("filter_rule_deleted userId={} ruleId={}", userId, ruleId);
    }

    @Transactional
    public ExtensionRuleSyncResponse extensionRules() {
        AuthenticatedUser user = currentUserProvider.currentUser();
        FilterProfileEntity profile = ensureActiveProfile(user);
        List<FilterRuleResponse> rules = ruleRepository.findByProfileIdAndEnabledTrueOrderByPriorityDescUpdatedAtDesc(
                profile.getId()
            )
            .stream()
            .map(FilterRuleMapper::toResponse)
            .toList();

        return new ExtensionRuleSyncResponse(profile.getId(), profile.getVersion(), POLICY_VERSION, Instant.now(), rules);
    }

    @Transactional
    public void recordDecision(DecisionReceiptRequest request) {
        AuthenticatedUser user = currentUserProvider.currentUser();
        UUID userId = user.userId();
        FilterProfileEntity profile = ensureActiveProfile(user);
        ResolvedProtectionContext context = familyDecisionContextService.resolveForParentReceipt(
            userId,
            request.familyId(),
            request.childProfileId(),
            request.deviceId()
        );
        decisionRepository.save(userId, profile.getId(), context, request, Instant.now());
        LOGGER.info(
            "filter_decision_received userId={} familyId={} deviceId={} platform={} action={} matchedRuleCount={} matchedCategoryCount={} explanationCode={} latencyMs={}",
            userId,
            context == null ? null : context.familyId(),
            context == null ? null : context.deviceId(),
            request.platform(),
            request.action(),
            request.matchedRuleIds() == null ? 0 : request.matchedRuleIds().size(),
            request.matchedCategories() == null ? 0 : request.matchedCategories().size(),
            request.explanationCode(),
            request.latencyMs()
        );
    }

    private FilterProfileEntity ensureActiveProfile(AuthenticatedUser authenticatedUser) {
        UUID userId = authenticatedUser.userId();
        return profileRepository.findFirstByUserIdAndActiveTrueOrderByCreatedAtAsc(userId)
            .orElseGet(() -> {
                AppUserEntity user = userRepository.findById(userId)
                    .orElseGet(() -> userRepository.save(new AppUserEntity(
                        userId,
                        authenticatedUser.email(),
                        authenticatedUser.displayName()
                    )));
                return profileRepository.save(new FilterProfileEntity(UUID.randomUUID(), user, "Default"));
            });
    }
}

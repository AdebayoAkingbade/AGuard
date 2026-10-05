package ai.aguard.backend.family;

import ai.aguard.backend.filterrules.FilterAction;
import ai.aguard.backend.filterrules.RuleType;
import java.security.Signature;
import java.text.Normalizer;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;

@Service
class PolicySnapshotSigner {

    static final Duration SNAPSHOT_TTL = Duration.ofDays(7);

    private final PolicySigningKeyProvider keyProvider;

    PolicySnapshotSigner(PolicySigningKeyProvider keyProvider) {
        this.keyProvider = keyProvider;
    }

    SignedPolicySnapshot sign(DevicePolicyAssignmentEntity assignment, Instant issuedAt) {
        Instant effectiveAt = assignment.getCreatedAt() == null ? issuedAt : assignment.getCreatedAt();
        ProtectionPolicyEntity policy = assignment.getPolicy();
        PolicySnapshotPayload payload = new PolicySnapshotPayload(
            policy.getId(),
            assignment.getFamily().getId(),
            assignment.getChildProfile().getId(),
            assignment.getDevice().getId(),
            assignment.getId(),
            assignment.getPolicyVersion(),
            assignment.getAssignmentRevision(),
            issuedAt,
            effectiveAt,
            issuedAt.plus(SNAPSHOT_TTL),
            policy.getPolicyStatus(),
            assignment.getAssignmentStatus(),
            assignment.getDevice().getStatus() == ProtectedDeviceStatus.REVOKED ||
                assignment.getAssignmentStatus() == PolicyAssignmentStatus.REVOKED,
            assignment.getControlLevel(),
            assignment.getLockState() == PolicyLockState.LOCKED,
            policy.getCategories().stream().sorted(Comparator.comparing(Enum::name)).toList(),
            rulesForCategories(policy.getCategories().stream().sorted(Comparator.comparing(Enum::name)).toList())
        );
        return sign(payload);
    }

    private List<PolicySnapshotFilterRule> rulesForCategories(List<ProtectionCategory> categories) {
        return categories.stream()
            .map(this::categoryRule)
            .toList();
    }

    private PolicySnapshotFilterRule categoryRule(ProtectionCategory category) {
        String label = category.label();
        return new PolicySnapshotFilterRule(
            "category-" + category.name().toLowerCase(Locale.ROOT).replace('_', '-'),
            RuleType.CATEGORY,
            label,
            normalizeRuleValue(label),
            FilterAction.BLOCK,
            0.8,
            500,
            true,
            List.of()
        );
    }

    private String normalizeRuleValue(String input) {
        return Normalizer.normalize(input, Normalizer.Form.NFKD)
            .replaceAll("\\p{M}+", "")
            .replace('#', ' ')
            .replaceAll("[\\p{Punct}\\p{S}]+", " ")
            .toLowerCase(Locale.ROOT)
            .replaceAll("\\s+", " ")
            .trim();
    }

    SignedPolicySnapshot sign(PolicySnapshotPayload payload) {
        try {
            PolicySigningKeyProvider.SigningKey key = keyProvider.activeSigningKey();
            Signature signature = Signature.getInstance(PolicySigningKeyProvider.ALGORITHM);
            signature.initSign(key.privateKey());
            signature.update(PolicySnapshotCanonicalizer.canonicalBytes(payload));
            return new SignedPolicySnapshot(
                key.keyId(),
                PolicySigningKeyProvider.ALGORITHM,
                payload,
                Base64.getEncoder().encodeToString(signature.sign())
            );
        } catch (Exception exception) {
            throw new IllegalStateException("Could not sign policy snapshot.", exception);
        }
    }

    PolicySnapshotVerificationResult verify(
        SignedPolicySnapshot snapshot,
        PolicySnapshotExpectedContext expectedContext,
        Instant now
    ) {
        PolicySigningKeyProvider.VerificationKey key = keyProvider.verificationKeys()
            .stream()
            .filter(candidate -> candidate.keyId().equals(snapshot.keyId()))
            .findFirst()
            .orElse(null);
        if (key == null) {
            return new PolicySnapshotVerificationResult(
                PolicySnapshotVerificationStatus.UNKNOWN_KEY,
                "Policy snapshot was signed by an unknown key."
            );
        }

        if (!expectedContext.familyId().equals(snapshot.payload().familyId()) ||
            !expectedContext.childProfileId().equals(snapshot.payload().childProfileId()) ||
            !expectedContext.deviceId().equals(snapshot.payload().deviceId())) {
            return new PolicySnapshotVerificationResult(
                PolicySnapshotVerificationStatus.WRONG_CONTEXT,
                "Policy snapshot does not belong to the expected family, child, and device."
            );
        }

        if (snapshot.payload().versionNumber() < expectedContext.minimumVersionNumber()) {
            return new PolicySnapshotVerificationResult(
                PolicySnapshotVerificationStatus.ROLLBACK,
                "Policy snapshot version is older than the last trusted policy."
            );
        }

        if (snapshot.payload().expiresAt() != null && snapshot.payload().expiresAt().isBefore(now)) {
            return new PolicySnapshotVerificationResult(
                PolicySnapshotVerificationStatus.EXPIRED,
                "Policy snapshot has expired and must be refreshed."
            );
        }

        try {
            Signature signature = Signature.getInstance(PolicySigningKeyProvider.ALGORITHM);
            signature.initVerify(key.publicKey());
            signature.update(PolicySnapshotCanonicalizer.canonicalBytes(snapshot.payload()));
            if (!signature.verify(Base64.getDecoder().decode(snapshot.signature()))) {
                return new PolicySnapshotVerificationResult(
                    PolicySnapshotVerificationStatus.INVALID_SIGNATURE,
                    "Policy snapshot signature is invalid."
                );
            }
            return PolicySnapshotVerificationResult.valid();
        } catch (Exception exception) {
            return new PolicySnapshotVerificationResult(
                PolicySnapshotVerificationStatus.INVALID_SIGNATURE,
                "Policy snapshot signature could not be verified."
            );
        }
    }
}

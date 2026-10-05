package ai.aguard.backend.family;

import static org.assertj.core.api.Assertions.assertThat;

import ai.aguard.backend.config.SecurityProperties;
import ai.aguard.backend.filterrules.AppUserEntity;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.security.spec.ECGenParameterSpec;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class PolicySnapshotSignerTest {

    private final PolicySnapshotSigner signer = new PolicySnapshotSigner(new PolicySigningKeyProvider(
        new PolicySigningProperties(null, null, null, List.of()),
        new SecurityProperties(true, UUID.randomUUID(), null, null, null, null)
    ));
    private final DevicePolicyAssignmentEntity assignment = assignment();
    private final Instant now = Instant.parse("2026-10-01T00:00:00Z");

    @Test
    void signsAndVerifiesPolicySnapshotForExpectedContext() {
        SignedPolicySnapshot snapshot = signer.sign(assignment, now);

        PolicySnapshotVerificationResult result = signer.verify(
            snapshot,
            expectedContext(assignment, 1),
            now
        );

        assertThat(result.status()).isEqualTo(PolicySnapshotVerificationStatus.VALID);
        assertThat(snapshot.payload().versionNumber()).isEqualTo(1);
        assertThat(snapshot.payload().locked()).isTrue();
        assertThat(snapshot.payload().rules())
            .extracting(PolicySnapshotFilterRule::value)
            .containsExactly("Adult content", "Gambling");
        assertThat(snapshot.payload().rules())
            .allSatisfy(rule -> {
                assertThat(rule.type().name()).isEqualTo("CATEGORY");
                assertThat(rule.action().name()).isEqualTo("BLOCK");
                assertThat(rule.threshold()).isEqualTo(0.8);
                assertThat(rule.enabled()).isTrue();
            });
    }

    @Test
    void rejectsModifiedPolicyPayload() {
        SignedPolicySnapshot snapshot = signer.sign(assignment, now);
        SignedPolicySnapshot tampered = new SignedPolicySnapshot(
            snapshot.keyId(),
            snapshot.algorithm(),
            new PolicySnapshotPayload(
                snapshot.payload().policyId(),
                snapshot.payload().familyId(),
                snapshot.payload().childProfileId(),
                snapshot.payload().deviceId(),
                snapshot.payload().assignmentId(),
                snapshot.payload().policyVersion(),
                snapshot.payload().versionNumber(),
                snapshot.payload().issuedAt(),
                snapshot.payload().effectiveAt(),
                snapshot.payload().expiresAt(),
                snapshot.payload().policyStatus(),
                snapshot.payload().assignmentStatus(),
                snapshot.payload().revoked(),
                snapshot.payload().controlLevel(),
                false,
                snapshot.payload().categories(),
                snapshot.payload().rules()
            ),
            snapshot.signature()
        );

        PolicySnapshotVerificationResult result = signer.verify(tampered, expectedContext(assignment, 1), now);

        assertThat(result.status()).isEqualTo(PolicySnapshotVerificationStatus.INVALID_SIGNATURE);
    }

    @Test
    void rejectsSnapshotForAnotherDevice() {
        SignedPolicySnapshot snapshot = signer.sign(assignment, now);
        PolicySnapshotExpectedContext wrongDevice = new PolicySnapshotExpectedContext(
            assignment.getFamily().getId(),
            assignment.getChildProfile().getId(),
            UUID.randomUUID(),
            1
        );

        PolicySnapshotVerificationResult result = signer.verify(snapshot, wrongDevice, now);

        assertThat(result.status()).isEqualTo(PolicySnapshotVerificationStatus.WRONG_CONTEXT);
    }

    @Test
    void rejectsRollbackBelowLastTrustedVersion() {
        SignedPolicySnapshot snapshot = signer.sign(assignment, now);

        PolicySnapshotVerificationResult result = signer.verify(snapshot, expectedContext(assignment, 2), now);

        assertThat(result.status()).isEqualTo(PolicySnapshotVerificationStatus.ROLLBACK);
    }

    @Test
    void rejectsExpiredSnapshot() {
        SignedPolicySnapshot snapshot = signer.sign(assignment, now);

        PolicySnapshotVerificationResult result = signer.verify(
            snapshot,
            expectedContext(assignment, 1),
            now.plus(PolicySnapshotSigner.SNAPSHOT_TTL).plusSeconds(1)
        );

        assertThat(result.status()).isEqualTo(PolicySnapshotVerificationStatus.EXPIRED);
    }

    @Test
    void verifiesSnapshotSignedByPreviousRotationKey() throws Exception {
        KeyPair active = keyPair();
        KeyPair previous = keyPair();
        PolicySigningKeyProvider provider = new PolicySigningKeyProvider(
            new PolicySigningProperties(
                "active-key",
                privatePem(active),
                publicPem(active),
                List.of(new PolicySigningProperties.VerificationKey("previous-key", publicPem(previous)))
            ),
            new SecurityProperties(false, UUID.randomUUID(), null, null, null, null)
        );
        PolicySnapshotPayload payload = signer.sign(assignment, now).payload();
        Signature signature = Signature.getInstance(PolicySigningKeyProvider.ALGORITHM);
        signature.initSign(previous.getPrivate());
        signature.update(PolicySnapshotCanonicalizer.canonicalBytes(payload));
        SignedPolicySnapshot previousSnapshot = new SignedPolicySnapshot(
            "previous-key",
            PolicySigningKeyProvider.ALGORITHM,
            payload,
            Base64.getEncoder().encodeToString(signature.sign())
        );

        PolicySnapshotVerificationResult result = new PolicySnapshotSigner(provider)
            .verify(previousSnapshot, expectedContext(assignment, 1), now);

        assertThat(result.status()).isEqualTo(PolicySnapshotVerificationStatus.VALID);
    }

    private static PolicySnapshotExpectedContext expectedContext(
        DevicePolicyAssignmentEntity assignment,
        long minimumVersion
    ) {
        return new PolicySnapshotExpectedContext(
            assignment.getFamily().getId(),
            assignment.getChildProfile().getId(),
            assignment.getDevice().getId(),
            minimumVersion
        );
    }

    private static DevicePolicyAssignmentEntity assignment() {
        AppUserEntity parent = new AppUserEntity(UUID.randomUUID(), "parent@aguard.local", "Parent");
        FamilyEntity family = new FamilyEntity(UUID.randomUUID(), parent, "Family");
        ChildProfileEntity child = new ChildProfileEntity(UUID.randomUUID(), family, "Child", ProtectionPreset.CHILD);
        ProtectedDeviceEntity device = new ProtectedDeviceEntity(
            UUID.randomUUID(),
            family,
            child,
            "Phone",
            "ANDROID",
            "ANDROID_SHARE"
        );
        ProtectionPolicyEntity policy = new ProtectionPolicyEntity(
            UUID.randomUUID(),
            family,
            child,
            "family-policy-v1",
            ProtectionPreset.CHILD,
            Set.of(ProtectionCategory.ADULT_CONTENT, ProtectionCategory.GAMBLING)
        );
        return new DevicePolicyAssignmentEntity(
            UUID.randomUUID(),
            family,
            child,
            device,
            policy,
            PolicyControlLevel.PARENT_CONTROLLED,
            PolicyLockState.LOCKED
        );
    }

    private static KeyPair keyPair() throws Exception {
        KeyPairGenerator generator = KeyPairGenerator.getInstance("EC");
        generator.initialize(new ECGenParameterSpec("secp256r1"));
        return generator.generateKeyPair();
    }

    private static String privatePem(KeyPair keyPair) {
        return pem("PRIVATE KEY", keyPair.getPrivate().getEncoded());
    }

    private static String publicPem(KeyPair keyPair) {
        return pem("PUBLIC KEY", keyPair.getPublic().getEncoded());
    }

    private static String pem(String label, byte[] der) {
        return "-----BEGIN " + label + "-----\n" +
            Base64.getMimeEncoder(64, "\n".getBytes()).encodeToString(der) +
            "\n-----END " + label + "-----";
    }
}

package ai.aguard.backend.family;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "device_policy_assignments")
public class DevicePolicyAssignmentEntity {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "family_id", nullable = false)
    private FamilyEntity family;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "child_profile_id", nullable = false)
    private ChildProfileEntity childProfile;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "device_id", nullable = false)
    private ProtectedDeviceEntity device;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "policy_id", nullable = false)
    private ProtectionPolicyEntity policy;

    @Column(nullable = false)
    private String policyVersion;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PolicyAssignmentStatus assignmentStatus = PolicyAssignmentStatus.ACTIVE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PolicyControlLevel controlLevel;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PolicyLockState lockState;

    @Column(nullable = false)
    private long assignmentRevision = 1;

    private Instant lastSyncedAt;

    private Instant revokedAt;

    @Column(nullable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    @Version
    private long version;

    protected DevicePolicyAssignmentEntity() {
    }

    public DevicePolicyAssignmentEntity(
        UUID id,
        FamilyEntity family,
        ChildProfileEntity childProfile,
        ProtectedDeviceEntity device,
        ProtectionPolicyEntity policy,
        PolicyControlLevel controlLevel,
        PolicyLockState lockState
    ) {
        this.id = id;
        this.family = family;
        this.childProfile = childProfile;
        this.device = device;
        this.policy = policy;
        this.policyVersion = policy.getPolicyVersion();
        this.controlLevel = controlLevel;
        this.lockState = lockState;
    }

    @PrePersist
    void prePersist() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public FamilyEntity getFamily() {
        return family;
    }

    public ChildProfileEntity getChildProfile() {
        return childProfile;
    }

    public ProtectedDeviceEntity getDevice() {
        return device;
    }

    public ProtectionPolicyEntity getPolicy() {
        return policy;
    }

    public String getPolicyVersion() {
        return policyVersion;
    }

    public PolicyAssignmentStatus getAssignmentStatus() {
        return assignmentStatus;
    }

    public PolicyControlLevel getControlLevel() {
        return controlLevel;
    }

    public PolicyLockState getLockState() {
        return lockState;
    }

    public long getAssignmentRevision() {
        return assignmentRevision;
    }

    public Instant getLastSyncedAt() {
        return lastSyncedAt;
    }

    public Instant getRevokedAt() {
        return revokedAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void updatePolicy(
        ProtectionPolicyEntity policy,
        PolicyControlLevel controlLevel,
        PolicyLockState lockState
    ) {
        this.policy = policy;
        this.policyVersion = policy.getPolicyVersion();
        this.controlLevel = controlLevel;
        this.lockState = lockState;
        assignmentStatus = PolicyAssignmentStatus.ACTIVE;
        assignmentRevision += 1;
    }

    public void markSynced(Instant syncedAt) {
        lastSyncedAt = syncedAt;
    }

    public void revoke(Instant revokedAt) {
        assignmentStatus = PolicyAssignmentStatus.REVOKED;
        this.revokedAt = revokedAt;
        assignmentRevision += 1;
    }
}

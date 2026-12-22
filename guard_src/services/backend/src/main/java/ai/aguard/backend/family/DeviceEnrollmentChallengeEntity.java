package ai.aguard.backend.family;

import ai.aguard.backend.filterrules.AppUserEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "device_enrollment_challenges")
public class DeviceEnrollmentChallengeEntity {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "family_id", nullable = false)
    private FamilyEntity family;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "child_profile_id", nullable = false)
    private ChildProfileEntity childProfile;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "created_by_user_id", nullable = false)
    private AppUserEntity createdBy;

    @Column(nullable = false)
    private String codeHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DeviceEnrollmentStatus status = DeviceEnrollmentStatus.ACTIVE;

    @Column(nullable = false)
    private Instant expiresAt;

    private Instant redeemedAt;

    private UUID redeemedDeviceId;

    @Column(nullable = false)
    private Instant createdAt;

    protected DeviceEnrollmentChallengeEntity() {
    }

    public DeviceEnrollmentChallengeEntity(
        UUID id,
        FamilyEntity family,
        ChildProfileEntity childProfile,
        AppUserEntity createdBy,
        String codeHash,
        Instant expiresAt
    ) {
        this.id = id;
        this.family = family;
        this.childProfile = childProfile;
        this.createdBy = createdBy;
        this.codeHash = codeHash;
        this.expiresAt = expiresAt;
    }

    @PrePersist
    void prePersist() {
        createdAt = Instant.now();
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

    public AppUserEntity getCreatedBy() {
        return createdBy;
    }

    public String getCodeHash() {
        return codeHash;
    }

    public DeviceEnrollmentStatus getStatus() {
        return status;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getRedeemedAt() {
        return redeemedAt;
    }

    public UUID getRedeemedDeviceId() {
        return redeemedDeviceId;
    }

    public boolean activeAt(Instant now) {
        return status == DeviceEnrollmentStatus.ACTIVE && expiresAt.isAfter(now);
    }

    public void markRedeemed(UUID deviceId, Instant redeemedAt) {
        status = DeviceEnrollmentStatus.REDEEMED;
        this.redeemedAt = redeemedAt;
        redeemedDeviceId = deviceId;
    }

    public void markExpired() {
        status = DeviceEnrollmentStatus.EXPIRED;
    }
}

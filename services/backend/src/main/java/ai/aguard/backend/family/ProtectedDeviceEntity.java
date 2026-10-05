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
@Table(name = "protected_devices")
public class ProtectedDeviceEntity {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "family_id", nullable = false)
    private FamilyEntity family;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "child_profile_id", nullable = false)
    private ChildProfileEntity childProfile;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String platform;

    @Column(nullable = false)
    private String surface;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProtectedDeviceStatus status = ProtectedDeviceStatus.ACTIVE;

    private Instant lastSyncedAt;

    private Instant revokedAt;

    private String credentialHash;

    private Instant credentialIssuedAt;

    private Instant credentialExpiresAt;

    private Instant credentialRevokedAt;

    @Column(length = 4096)
    private String devicePublicKey;

    @Column(nullable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    @Version
    private long version;

    protected ProtectedDeviceEntity() {
    }

    public ProtectedDeviceEntity(
        UUID id,
        FamilyEntity family,
        ChildProfileEntity childProfile,
        String name,
        String platform,
        String surface
    ) {
        this.id = id;
        this.family = family;
        this.childProfile = childProfile;
        this.name = name;
        this.platform = platform;
        this.surface = surface;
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

    public String getName() {
        return name;
    }

    public String getPlatform() {
        return platform;
    }

    public String getSurface() {
        return surface;
    }

    public ProtectedDeviceStatus getStatus() {
        return status;
    }

    public Instant getLastSyncedAt() {
        return lastSyncedAt;
    }

    public Instant getRevokedAt() {
        return revokedAt;
    }

    public String getCredentialHash() {
        return credentialHash;
    }

    public Instant getCredentialIssuedAt() {
        return credentialIssuedAt;
    }

    public Instant getCredentialExpiresAt() {
        return credentialExpiresAt;
    }

    public Instant getCredentialRevokedAt() {
        return credentialRevokedAt;
    }

    public String getDevicePublicKey() {
        return devicePublicKey;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void markSynced(Instant syncedAt) {
        lastSyncedAt = syncedAt;
    }

    public void rotateCredential(String credentialHash, Instant issuedAt, Instant expiresAt) {
        this.credentialHash = credentialHash;
        credentialIssuedAt = issuedAt;
        credentialExpiresAt = expiresAt;
        credentialRevokedAt = null;
    }

    public void revokeCredential(Instant revokedAt) {
        credentialRevokedAt = revokedAt;
    }

    public void setDevicePublicKey(String devicePublicKey) {
        this.devicePublicKey = devicePublicKey;
    }

    public void revoke(Instant revokedAt) {
        status = ProtectedDeviceStatus.REVOKED;
        this.revokedAt = revokedAt;
        revokeCredential(revokedAt);
    }
}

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
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "protection_requests")
public class ProtectionRequestEntity {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "requester_user_id", nullable = false)
    private AppUserEntity requester;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "family_id")
    private FamilyEntity family;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "child_profile_id")
    private ChildProfileEntity childProfile;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProtectionRequestCategory category;

    @Column(nullable = false)
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProtectionRequestStatus status = ProtectionRequestStatus.OPEN;

    private Instant reviewedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewer_user_id")
    private AppUserEntity reviewer;

    private String resolution;

    @Column(nullable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    @Version
    private long version;

    protected ProtectionRequestEntity() {
    }

    public ProtectionRequestEntity(
        UUID id,
        AppUserEntity requester,
        FamilyEntity family,
        ChildProfileEntity childProfile,
        ProtectionRequestCategory category,
        String reason
    ) {
        this.id = id;
        this.requester = requester;
        this.family = family;
        this.childProfile = childProfile;
        this.category = category;
        this.reason = reason;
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

    public ProtectionRequestCategory getCategory() {
        return category;
    }

    public ProtectionRequestStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}

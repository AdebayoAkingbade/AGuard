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
@Table(name = "protection_feedback")
public class ProtectionFeedbackEntity {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reporter_user_id", nullable = false)
    private AppUserEntity reporter;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "family_id")
    private FamilyEntity family;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "child_profile_id")
    private ChildProfileEntity childProfile;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "device_id")
    private ProtectedDeviceEntity device;

    @Column(length = 128)
    private String decisionId;

    @Column(length = 128)
    private String contentHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private FeedbackCategory category;

    private String reason;

    @Column(nullable = false)
    private Instant createdAt;

    protected ProtectionFeedbackEntity() {
    }

    public ProtectionFeedbackEntity(
        UUID id,
        AppUserEntity reporter,
        FamilyEntity family,
        ChildProfileEntity childProfile,
        ProtectedDeviceEntity device,
        String decisionId,
        String contentHash,
        FeedbackCategory category,
        String reason
    ) {
        this.id = id;
        this.reporter = reporter;
        this.family = family;
        this.childProfile = childProfile;
        this.device = device;
        this.decisionId = decisionId;
        this.contentHash = contentHash;
        this.category = category;
        this.reason = reason;
    }

    @PrePersist
    void prePersist() {
        createdAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }
}

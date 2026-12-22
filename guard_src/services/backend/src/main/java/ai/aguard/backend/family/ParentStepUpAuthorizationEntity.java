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
@Table(name = "parent_step_up_authorizations")
public class ParentStepUpAuthorizationEntity {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "parent_user_id", nullable = false)
    private AppUserEntity parentUser;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "family_id", nullable = false)
    private FamilyEntity family;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StepUpAuthorizationContext context;

    @Column(nullable = false)
    private String tokenHash;

    @Column(nullable = false)
    private Instant expiresAt;

    private Instant consumedAt;

    @Column(nullable = false)
    private Instant createdAt;

    protected ParentStepUpAuthorizationEntity() {
    }

    public ParentStepUpAuthorizationEntity(
        UUID id,
        AppUserEntity parentUser,
        FamilyEntity family,
        StepUpAuthorizationContext context,
        String tokenHash,
        Instant expiresAt
    ) {
        this.id = id;
        this.parentUser = parentUser;
        this.family = family;
        this.context = context;
        this.tokenHash = tokenHash;
        this.expiresAt = expiresAt;
    }

    @PrePersist
    void prePersist() {
        createdAt = Instant.now();
    }

    public AppUserEntity getParentUser() {
        return parentUser;
    }

    public FamilyEntity getFamily() {
        return family;
    }

    public StepUpAuthorizationContext getContext() {
        return context;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getConsumedAt() {
        return consumedAt;
    }

    public boolean validFor(UUID parentUserId, UUID familyId, StepUpAuthorizationContext expectedContext, Instant now) {
        return consumedAt == null &&
            expiresAt.isAfter(now) &&
            parentUser.getId().equals(parentUserId) &&
            family.getId().equals(familyId) &&
            context == expectedContext;
    }

    public void consume(Instant consumedAt) {
        this.consumedAt = consumedAt;
    }
}

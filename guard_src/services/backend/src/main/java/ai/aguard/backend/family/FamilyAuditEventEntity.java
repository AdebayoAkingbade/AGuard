package ai.aguard.backend.family;

import ai.aguard.backend.filterrules.AppUserEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "family_audit_events")
public class FamilyAuditEventEntity {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "family_id", nullable = false)
    private FamilyEntity family;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "actor_user_id", nullable = false)
    private AppUserEntity actor;

    @Column(nullable = false)
    private String eventType;

    private UUID targetId;

    @Column(nullable = false)
    private String detail;

    @Column(nullable = false)
    private Instant createdAt;

    protected FamilyAuditEventEntity() {
    }

    public FamilyAuditEventEntity(
        UUID id,
        FamilyEntity family,
        AppUserEntity actor,
        String eventType,
        UUID targetId,
        String detail
    ) {
        this.id = id;
        this.family = family;
        this.actor = actor;
        this.eventType = eventType;
        this.targetId = targetId;
        this.detail = detail;
    }

    @PrePersist
    void prePersist() {
        createdAt = Instant.now();
    }
}

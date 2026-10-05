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
@Table(name = "child_profiles")
public class ChildProfileEntity {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "family_id", nullable = false)
    private FamilyEntity family;

    @Column(nullable = false)
    private String displayName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProtectionPreset protectionPreset;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ChildProfileStatus status = ChildProfileStatus.ACTIVE;

    @Column(nullable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    @Version
    private long version;

    protected ChildProfileEntity() {
    }

    public ChildProfileEntity(
        UUID id,
        FamilyEntity family,
        String displayName,
        ProtectionPreset protectionPreset
    ) {
        this.id = id;
        this.family = family;
        this.displayName = displayName;
        this.protectionPreset = protectionPreset;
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

    public String getDisplayName() {
        return displayName;
    }

    public ProtectionPreset getProtectionPreset() {
        return protectionPreset;
    }

    public ChildProfileStatus getStatus() {
        return status;
    }
}

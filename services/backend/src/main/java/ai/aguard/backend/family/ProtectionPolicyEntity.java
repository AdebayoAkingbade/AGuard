package ai.aguard.backend.family;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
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
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "protection_policies")
public class ProtectionPolicyEntity {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "family_id", nullable = false)
    private FamilyEntity family;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "child_profile_id", nullable = false)
    private ChildProfileEntity childProfile;

    @Column(nullable = false, unique = true)
    private String policyVersion;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProtectionPolicyStatus policyStatus = ProtectionPolicyStatus.ACTIVE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProtectionPreset protectionPreset;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "protection_policy_categories", joinColumns = @JoinColumn(name = "policy_id"))
    @Column(name = "category", nullable = false)
    @Enumerated(EnumType.STRING)
    private Set<ProtectionCategory> categories = new LinkedHashSet<>();

    @Column(nullable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    @Version
    private long version;

    protected ProtectionPolicyEntity() {
    }

    public ProtectionPolicyEntity(
        UUID id,
        FamilyEntity family,
        ChildProfileEntity childProfile,
        String policyVersion,
        ProtectionPreset protectionPreset,
        Set<ProtectionCategory> categories
    ) {
        this.id = id;
        this.family = family;
        this.childProfile = childProfile;
        this.policyVersion = policyVersion;
        this.protectionPreset = protectionPreset;
        this.categories = new LinkedHashSet<>(categories);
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

    public String getPolicyVersion() {
        return policyVersion;
    }

    public ProtectionPolicyStatus getPolicyStatus() {
        return policyStatus;
    }

    public ProtectionPreset getProtectionPreset() {
        return protectionPreset;
    }

    public Set<ProtectionCategory> getCategories() {
        return categories;
    }
}

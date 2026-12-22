package ai.aguard.backend.filterrules;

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
import java.math.BigDecimal;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "filter_rules")
public class FilterRuleEntity {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "profile_id", nullable = false)
    private FilterProfileEntity profile;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RuleType type;

    @Column(nullable = false)
    private String value;

    @Column(nullable = false)
    private String normalizedValue;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private FilterAction action;

    private BigDecimal threshold;

    @Column(nullable = false)
    private int priority;

    @Column(nullable = false)
    private boolean enabled;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "filter_rule_platform_scope", joinColumns = @JoinColumn(name = "filter_rule_id"))
    @Column(name = "platform", nullable = false)
    @Enumerated(EnumType.STRING)
    private Set<SupportedPlatform> platformScope = new LinkedHashSet<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "filter_rule_language_scope", joinColumns = @JoinColumn(name = "filter_rule_id"))
    @Column(name = "language", nullable = false)
    private Set<String> languageScope = new LinkedHashSet<>();

    @Column(nullable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    @Version
    private long version;

    protected FilterRuleEntity() {
    }

    public FilterRuleEntity(
        UUID id,
        FilterProfileEntity profile,
        RuleType type,
        String value,
        String normalizedValue,
        FilterAction action,
        BigDecimal threshold,
        int priority,
        boolean enabled
    ) {
        this.id = id;
        this.profile = profile;
        this.type = type;
        this.value = value;
        this.normalizedValue = normalizedValue;
        this.action = action;
        this.threshold = threshold;
        this.priority = priority;
        this.enabled = enabled;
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

    public FilterProfileEntity getProfile() {
        return profile;
    }

    public RuleType getType() {
        return type;
    }

    public String getValue() {
        return value;
    }

    public String getNormalizedValue() {
        return normalizedValue;
    }

    public FilterAction getAction() {
        return action;
    }

    public BigDecimal getThreshold() {
        return threshold;
    }

    public int getPriority() {
        return priority;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public Set<SupportedPlatform> getPlatformScope() {
        return platformScope;
    }

    public Set<String> getLanguageScope() {
        return languageScope;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public long getVersion() {
        return version;
    }

    public void update(UpdateFilterRuleRequest request, String normalizedValue) {
        if (request.value() != null) {
            value = request.value().trim();
            this.normalizedValue = normalizedValue;
        }
        if (request.action() != null) {
            action = request.action();
        }
        if (request.threshold() != null) {
            threshold = request.threshold();
        }
        if (request.priority() != null) {
            priority = request.priority();
        }
        if (request.enabled() != null) {
            enabled = request.enabled();
        }
        if (request.platformScope() != null) {
            platformScope = new LinkedHashSet<>(request.platformScope());
        }
        if (request.languageScope() != null) {
            languageScope = new LinkedHashSet<>(request.languageScope());
        }
    }

    public void setPlatformScope(Set<SupportedPlatform> platformScope) {
        this.platformScope = new LinkedHashSet<>(platformScope);
    }

    public void setLanguageScope(Set<String> languageScope) {
        this.languageScope = new LinkedHashSet<>(languageScope);
    }
}

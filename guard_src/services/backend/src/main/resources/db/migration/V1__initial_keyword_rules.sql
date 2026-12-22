CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE app_users (
    id UUID PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    version BIGINT NOT NULL DEFAULT 0
);

CREATE TABLE filter_profiles (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    version BIGINT NOT NULL DEFAULT 0
);

CREATE UNIQUE INDEX uq_filter_profiles_one_active_per_user
    ON filter_profiles(user_id)
    WHERE active = TRUE;

CREATE TABLE filter_rules (
    id UUID PRIMARY KEY,
    profile_id UUID NOT NULL REFERENCES filter_profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    value TEXT NOT NULL,
    normalized_value TEXT NOT NULL,
    action TEXT NOT NULL,
    threshold NUMERIC(5, 4),
    priority INTEGER NOT NULL DEFAULT 100,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT ck_filter_rules_type CHECK (
        type IN (
            'KEYWORD',
            'PHRASE',
            'HASHTAG',
            'ENTITY',
            'TOPIC',
            'CATEGORY',
            'SENTIMENT',
            'ACCOUNT',
            'DOMAIN',
            'REGEX'
        )
    ),
    CONSTRAINT ck_filter_rules_action CHECK (
        action IN ('BLOCK', 'BLUR', 'WARN', 'SHOW_LESS', 'ALLOW')
    ),
    CONSTRAINT ck_filter_rules_threshold CHECK (
        threshold IS NULL OR (threshold >= 0 AND threshold <= 1)
    ),
    CONSTRAINT ck_filter_rules_value_not_blank CHECK (length(trim(value)) > 0),
    CONSTRAINT ck_filter_rules_normalized_not_blank CHECK (length(trim(normalized_value)) > 0)
);

CREATE INDEX ix_filter_rules_profile_updated
    ON filter_rules(profile_id, updated_at DESC);

CREATE INDEX ix_filter_rules_enabled_lookup
    ON filter_rules(profile_id, enabled, type, normalized_value);

CREATE UNIQUE INDEX uq_filter_rules_profile_type_value_action_enabled
    ON filter_rules(profile_id, type, normalized_value, action)
    WHERE enabled = TRUE;

CREATE TABLE filter_rule_platform_scope (
    filter_rule_id UUID NOT NULL REFERENCES filter_rules(id) ON DELETE CASCADE,
    platform TEXT NOT NULL,
    PRIMARY KEY (filter_rule_id, platform)
);

CREATE TABLE filter_rule_language_scope (
    filter_rule_id UUID NOT NULL REFERENCES filter_rules(id) ON DELETE CASCADE,
    language TEXT NOT NULL,
    PRIMARY KEY (filter_rule_id, language)
);

CREATE TABLE filter_decisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    profile_id UUID REFERENCES filter_profiles(id) ON DELETE SET NULL,
    content_hash TEXT NOT NULL,
    platform TEXT NOT NULL,
    action TEXT NOT NULL,
    matched_rule_ids TEXT[] NOT NULL DEFAULT '{}',
    explanation_code TEXT NOT NULL,
    source TEXT NOT NULL,
    latency_ms INTEGER NOT NULL,
    decided_at TIMESTAMPTZ NOT NULL,
    received_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX ix_filter_decisions_user_decided
    ON filter_decisions(user_id, decided_at DESC);

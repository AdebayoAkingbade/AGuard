ALTER TABLE protected_devices
    ADD COLUMN credential_hash TEXT,
    ADD COLUMN credential_issued_at TIMESTAMPTZ,
    ADD COLUMN credential_expires_at TIMESTAMPTZ,
    ADD COLUMN credential_revoked_at TIMESTAMPTZ,
    ADD COLUMN device_public_key TEXT;

CREATE UNIQUE INDEX uq_protected_devices_credential_hash
    ON protected_devices(credential_hash)
    WHERE credential_hash IS NOT NULL;

CREATE TABLE device_enrollment_challenges (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
    child_profile_id UUID NOT NULL REFERENCES child_profiles(id) ON DELETE CASCADE,
    created_by_user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    code_hash TEXT NOT NULL,
    status TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    redeemed_at TIMESTAMPTZ,
    redeemed_device_id UUID REFERENCES protected_devices(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT ck_device_enrollment_status CHECK (status IN ('ACTIVE', 'REDEEMED', 'EXPIRED', 'CANCELLED'))
);

CREATE INDEX ix_device_enrollment_active
    ON device_enrollment_challenges(id, status, expires_at);

CREATE TABLE parent_step_up_authorizations (
    id UUID PRIMARY KEY,
    parent_user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
    context TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT ck_parent_step_up_context CHECK (
        context IN (
            'LOCKED_POLICY_CHANGE',
            'CHILD_REMOVE',
            'DEVICE_REMOVE',
            'SECURITY_SETTING_CHANGE',
            'LOCKED_POLICY_RECOVERY'
        )
    )
);

CREATE INDEX ix_parent_step_up_lookup
    ON parent_step_up_authorizations(parent_user_id, family_id, context, expires_at DESC);

ALTER TABLE filter_decisions
    ADD COLUMN family_id UUID REFERENCES families(id) ON DELETE SET NULL,
    ADD COLUMN child_profile_id UUID REFERENCES child_profiles(id) ON DELETE SET NULL,
    ADD COLUMN device_id UUID REFERENCES protected_devices(id) ON DELETE SET NULL,
    ADD COLUMN decision_id TEXT,
    ADD COLUMN matched_categories TEXT[] NOT NULL DEFAULT '{}';

CREATE INDEX ix_filter_decisions_family_decided
    ON filter_decisions(family_id, decided_at DESC);

CREATE INDEX ix_filter_decisions_device_decided
    ON filter_decisions(device_id, decided_at DESC);

ALTER TABLE protection_feedback
    ADD COLUMN device_id UUID REFERENCES protected_devices(id) ON DELETE SET NULL,
    ADD COLUMN decision_id TEXT,
    ADD COLUMN content_hash TEXT;

CREATE INDEX ix_protection_feedback_decision
    ON protection_feedback(decision_id)
    WHERE decision_id IS NOT NULL;

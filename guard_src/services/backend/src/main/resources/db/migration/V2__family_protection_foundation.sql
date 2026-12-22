CREATE TABLE families (
    id UUID PRIMARY KEY,
    owner_user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    version BIGINT NOT NULL DEFAULT 0
);

CREATE INDEX ix_families_owner
    ON families(owner_user_id, created_at ASC);

CREATE TABLE child_profiles (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
    display_name TEXT NOT NULL,
    protection_preset TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT ck_child_profiles_preset CHECK (protection_preset IN ('CHILD', 'TEEN', 'CUSTOM')),
    CONSTRAINT ck_child_profiles_status CHECK (status IN ('ACTIVE', 'ARCHIVED')),
    CONSTRAINT ck_child_profiles_display_name_not_blank CHECK (length(trim(display_name)) > 0)
);

CREATE INDEX ix_child_profiles_family
    ON child_profiles(family_id, created_at ASC);

CREATE TABLE protected_devices (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
    child_profile_id UUID NOT NULL REFERENCES child_profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    platform TEXT NOT NULL,
    surface TEXT NOT NULL,
    status TEXT NOT NULL,
    last_synced_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT ck_protected_devices_status CHECK (status IN ('ACTIVE', 'REVOKED')),
    CONSTRAINT ck_protected_devices_name_not_blank CHECK (length(trim(name)) > 0)
);

CREATE INDEX ix_protected_devices_family
    ON protected_devices(family_id, created_at ASC);

CREATE TABLE protection_policies (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
    child_profile_id UUID NOT NULL REFERENCES child_profiles(id) ON DELETE CASCADE,
    policy_version TEXT NOT NULL UNIQUE,
    policy_status TEXT NOT NULL,
    protection_preset TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT ck_protection_policies_status CHECK (policy_status IN ('ACTIVE', 'STALE', 'REVOKED', 'INVALID')),
    CONSTRAINT ck_protection_policies_preset CHECK (protection_preset IN ('CHILD', 'TEEN', 'CUSTOM'))
);

CREATE TABLE protection_policy_categories (
    policy_id UUID NOT NULL REFERENCES protection_policies(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    PRIMARY KEY (policy_id, category)
);

CREATE TABLE device_policy_assignments (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
    child_profile_id UUID NOT NULL REFERENCES child_profiles(id) ON DELETE CASCADE,
    device_id UUID NOT NULL REFERENCES protected_devices(id) ON DELETE CASCADE,
    policy_id UUID NOT NULL REFERENCES protection_policies(id) ON DELETE CASCADE,
    policy_version TEXT NOT NULL,
    assignment_status TEXT NOT NULL,
    control_level TEXT NOT NULL,
    lock_state TEXT NOT NULL,
    assignment_revision BIGINT NOT NULL DEFAULT 1,
    last_synced_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT ck_device_policy_assignments_status CHECK (
        assignment_status IN ('ACTIVE', 'STALE', 'REVOKED', 'CONFLICTED')
    ),
    CONSTRAINT ck_device_policy_assignments_control CHECK (control_level IN ('NORMAL', 'PARENT_CONTROLLED')),
    CONSTRAINT ck_device_policy_assignments_lock CHECK (lock_state IN ('UNLOCKED', 'LOCKED'))
);

CREATE INDEX ix_device_policy_assignments_device
    ON device_policy_assignments(device_id, created_at DESC);

CREATE TABLE protection_requests (
    id UUID PRIMARY KEY,
    requester_user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    family_id UUID REFERENCES families(id) ON DELETE CASCADE,
    child_profile_id UUID REFERENCES child_profiles(id) ON DELETE SET NULL,
    category TEXT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL,
    reviewed_at TIMESTAMPTZ,
    reviewer_user_id UUID REFERENCES app_users(id) ON DELETE SET NULL,
    resolution TEXT,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT ck_protection_requests_status CHECK (
        status IN ('OPEN', 'IN_REVIEW', 'APPROVED', 'DENIED', 'CLOSED')
    ),
    CONSTRAINT ck_protection_requests_category CHECK (
        category IN (
            'WRONGLY_BLOCKED',
            'INCORRECTLY_ALLOWED',
            'WRONG_CATEGORY',
            'DEVICE_ISSUE',
            'PROTECTION_ISSUE',
            'LOCKED_POLICY_CHANGE'
        )
    )
);

CREATE TABLE protection_feedback (
    id UUID PRIMARY KEY,
    reporter_user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    family_id UUID REFERENCES families(id) ON DELETE CASCADE,
    child_profile_id UUID REFERENCES child_profiles(id) ON DELETE SET NULL,
    category TEXT NOT NULL,
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT ck_protection_feedback_category CHECK (
        category IN (
            'WRONGLY_BLOCKED',
            'INCORRECTLY_ALLOWED',
            'WRONG_CATEGORY',
            'DEVICE_ISSUE',
            'PROTECTION_ISSUE'
        )
    )
);

CREATE TABLE family_audit_events (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
    actor_user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    target_id UUID,
    detail TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX ix_family_audit_events_family_created
    ON family_audit_events(family_id, created_at DESC);

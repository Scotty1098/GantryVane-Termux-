-- Separate Space & Aerospace portal for NASA and SpaceX.
-- Apply after 001_initial.sql and 002_portals_50_states.sql in the
-- dedicated GANTRY Agency/Aerospace database only. Never share agency identities.
BEGIN;

CREATE TABLE IF NOT EXISTS aerospace_tenants (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  organization_type TEXT NOT NULL CHECK (organization_type IN ('nasa', 'spacex')),
  legal_name TEXT NOT NULL CHECK (length(trim(legal_name)) BETWEEN 2 AND 200),
  status TEXT NOT NULL DEFAULT 'pending_verification'
    CHECK (status IN ('pending_verification', 'active', 'suspended', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  activated_at TIMESTAMPTZ,
  UNIQUE (organization_type, legal_name)
);

CREATE TABLE IF NOT EXISTS aerospace_personnel (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  aerospace_tenant_id BIGINT NOT NULL REFERENCES aerospace_tenants(id),
  identity_subject TEXT NOT NULL,
  email TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN (
    'organization_member', 'workspace_contributor', 'workspace_supervisor',
    'identity_admin', 'security_auditor', 'deployment_operator'
  )),
  status TEXT NOT NULL DEFAULT 'pending_verification'
    CHECK (status IN ('pending_verification', 'active', 'suspended', 'revoked')),
  identity_verified_at TIMESTAMPTZ,
  affiliation_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (aerospace_tenant_id, identity_subject),
  UNIQUE (aerospace_tenant_id, id)
);

CREATE TABLE IF NOT EXISTS aerospace_invitations (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  aerospace_tenant_id BIGINT NOT NULL REFERENCES aerospace_tenants(id),
  email TEXT NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE CHECK (token_hash ~ '^[a-f0-9]{64}$'),
  invited_by BIGINT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_personnel_id BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (aerospace_tenant_id, invited_by)
    REFERENCES aerospace_personnel(aerospace_tenant_id, id),
  FOREIGN KEY (aerospace_tenant_id, accepted_personnel_id)
    REFERENCES aerospace_personnel(aerospace_tenant_id, id)
);

CREATE TABLE IF NOT EXISTS aerospace_workspaces (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  aerospace_tenant_id BIGINT NOT NULL REFERENCES aerospace_tenants(id),
  workspace_reference TEXT NOT NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 240),
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'restricted', 'closed', 'archived')),
  created_by BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (aerospace_tenant_id, workspace_reference),
  UNIQUE (aerospace_tenant_id, id),
  FOREIGN KEY (aerospace_tenant_id, created_by)
    REFERENCES aerospace_personnel(aerospace_tenant_id, id)
);

CREATE TABLE IF NOT EXISTS aerospace_workspace_memberships (
  aerospace_tenant_id BIGINT NOT NULL,
  workspace_id BIGINT NOT NULL,
  personnel_id BIGINT NOT NULL,
  permission TEXT NOT NULL CHECK (permission IN ('read', 'contribute', 'supervise')),
  granted_by BIGINT NOT NULL,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (aerospace_tenant_id, workspace_id, personnel_id),
  FOREIGN KEY (aerospace_tenant_id, workspace_id)
    REFERENCES aerospace_workspaces(aerospace_tenant_id, id),
  FOREIGN KEY (aerospace_tenant_id, personnel_id)
    REFERENCES aerospace_personnel(aerospace_tenant_id, id),
  FOREIGN KEY (aerospace_tenant_id, granted_by)
    REFERENCES aerospace_personnel(aerospace_tenant_id, id)
);

CREATE TABLE IF NOT EXISTS aerospace_audit_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  aerospace_tenant_id BIGINT NOT NULL REFERENCES aerospace_tenants(id),
  actor_personnel_id BIGINT,
  event_type TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_reference TEXT,
  purpose TEXT,
  outcome TEXT NOT NULL CHECK (outcome IN ('allowed', 'denied', 'completed', 'failed')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (aerospace_tenant_id, actor_personnel_id)
    REFERENCES aerospace_personnel(aerospace_tenant_id, id)
);

-- Separate tenant-scoped RLS. Runtime must set this context transaction-locally
-- after authenticating the user and resolving their aerospace tenant server-side.
ALTER TABLE aerospace_tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE aerospace_tenants FORCE ROW LEVEL SECURITY;
CREATE POLICY aerospace_tenants_self_policy ON aerospace_tenants
  USING (id = NULLIF(current_setting('gantry.aerospace_tenant_id', true), '')::BIGINT)
  WITH CHECK (id = NULLIF(current_setting('gantry.aerospace_tenant_id', true), '')::BIGINT);

ALTER TABLE aerospace_personnel ENABLE ROW LEVEL SECURITY;
ALTER TABLE aerospace_personnel FORCE ROW LEVEL SECURITY;
CREATE POLICY aerospace_personnel_tenant_policy ON aerospace_personnel
  USING (aerospace_tenant_id = NULLIF(current_setting('gantry.aerospace_tenant_id', true), '')::BIGINT)
  WITH CHECK (aerospace_tenant_id = NULLIF(current_setting('gantry.aerospace_tenant_id', true), '')::BIGINT);

ALTER TABLE aerospace_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE aerospace_invitations FORCE ROW LEVEL SECURITY;
CREATE POLICY aerospace_invitations_tenant_policy ON aerospace_invitations
  USING (aerospace_tenant_id = NULLIF(current_setting('gantry.aerospace_tenant_id', true), '')::BIGINT)
  WITH CHECK (aerospace_tenant_id = NULLIF(current_setting('gantry.aerospace_tenant_id', true), '')::BIGINT);

ALTER TABLE aerospace_workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE aerospace_workspaces FORCE ROW LEVEL SECURITY;
CREATE POLICY aerospace_workspaces_tenant_policy ON aerospace_workspaces
  USING (aerospace_tenant_id = NULLIF(current_setting('gantry.aerospace_tenant_id', true), '')::BIGINT)
  WITH CHECK (aerospace_tenant_id = NULLIF(current_setting('gantry.aerospace_tenant_id', true), '')::BIGINT);

ALTER TABLE aerospace_workspace_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE aerospace_workspace_memberships FORCE ROW LEVEL SECURITY;
CREATE POLICY aerospace_workspace_memberships_tenant_policy ON aerospace_workspace_memberships
  USING (aerospace_tenant_id = NULLIF(current_setting('gantry.aerospace_tenant_id', true), '')::BIGINT)
  WITH CHECK (aerospace_tenant_id = NULLIF(current_setting('gantry.aerospace_tenant_id', true), '')::BIGINT);

ALTER TABLE aerospace_audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE aerospace_audit_events FORCE ROW LEVEL SECURITY;
CREATE POLICY aerospace_audit_events_tenant_policy ON aerospace_audit_events
  USING (aerospace_tenant_id = NULLIF(current_setting('gantry.aerospace_tenant_id', true), '')::BIGINT)
  WITH CHECK (aerospace_tenant_id = NULLIF(current_setting('gantry.aerospace_tenant_id', true), '')::BIGINT);

CREATE INDEX IF NOT EXISTS idx_aerospace_personnel_status
  ON aerospace_personnel(aerospace_tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_aerospace_workspaces_status
  ON aerospace_workspaces(aerospace_tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_aerospace_audit_time
  ON aerospace_audit_events(aerospace_tenant_id, occurred_at DESC);

CREATE OR REPLACE VIEW aerospace_portal_directory AS
SELECT id AS aerospace_tenant_id, organization_type, legal_name
FROM aerospace_tenants
WHERE status = 'active';

COMMIT;

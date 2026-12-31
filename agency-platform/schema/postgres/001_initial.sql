-- PostgreSQL 15+ reference migration for one independent agency deployment.
-- Run only in a dedicated agency database. Do not apply to GANTRY Personal AI.
BEGIN;

CREATE TABLE IF NOT EXISTS agency_tenants (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  legal_name TEXT NOT NULL CHECK (length(trim(legal_name)) BETWEEN 2 AND 200),
  agency_type TEXT NOT NULL CHECK (agency_type IN ('government', 'military', 'law_enforcement')),
  jurisdiction TEXT NOT NULL DEFAULT 'US' CHECK (jurisdiction = 'US'),
  status TEXT NOT NULL DEFAULT 'pending_verification' CHECK (status IN ('pending_verification', 'active', 'suspended', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  activated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS agency_personnel (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  agency_id BIGINT NOT NULL REFERENCES agency_tenants(id),
  identity_subject TEXT NOT NULL,
  email TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('agency_member', 'case_contributor', 'case_supervisor', 'identity_admin', 'security_auditor', 'legal_disclosure_reviewer', 'deployment_operator')),
  status TEXT NOT NULL DEFAULT 'pending_verification' CHECK (status IN ('pending_verification', 'active', 'suspended', 'revoked')),
  identity_verified_at TIMESTAMPTZ,
  affiliation_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (agency_id, identity_subject),
  UNIQUE (agency_id, id)
);

CREATE TABLE IF NOT EXISTS agency_invitations (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  agency_id BIGINT NOT NULL REFERENCES agency_tenants(id),
  email TEXT NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE CHECK (token_hash ~ '^[a-f0-9]{64}$'),
  invited_by BIGINT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_personnel_id BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (agency_id, invited_by) REFERENCES agency_personnel(agency_id, id),
  FOREIGN KEY (agency_id, accepted_personnel_id) REFERENCES agency_personnel(agency_id, id)
);

CREATE TABLE IF NOT EXISTS agency_cases (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  agency_id BIGINT NOT NULL REFERENCES agency_tenants(id),
  case_reference TEXT NOT NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 240),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'restricted', 'closed', 'archived')),
  classification TEXT NOT NULL DEFAULT 'agency_internal',
  created_by BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (agency_id, case_reference),
  UNIQUE (agency_id, id),
  FOREIGN KEY (agency_id, created_by) REFERENCES agency_personnel(agency_id, id)
);

CREATE TABLE IF NOT EXISTS agency_case_memberships (
  agency_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  personnel_id BIGINT NOT NULL,
  permission TEXT NOT NULL CHECK (permission IN ('read', 'contribute', 'supervise')),
  granted_by BIGINT NOT NULL,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (agency_id, case_id, personnel_id),
  FOREIGN KEY (agency_id, case_id) REFERENCES agency_cases(agency_id, id),
  FOREIGN KEY (agency_id, personnel_id) REFERENCES agency_personnel(agency_id, id),
  FOREIGN KEY (agency_id, granted_by) REFERENCES agency_personnel(agency_id, id)
);

CREATE TABLE IF NOT EXISTS agency_cross_agency_grants (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source_agency_id BIGINT NOT NULL REFERENCES agency_tenants(id),
  recipient_agency_id BIGINT NOT NULL REFERENCES agency_tenants(id),
  case_id BIGINT NOT NULL,
  purpose TEXT NOT NULL CHECK (length(trim(purpose)) BETWEEN 10 AND 2000),
  permitted_actions TEXT[] NOT NULL CHECK (cardinality(permitted_actions) > 0),
  permitted_fields TEXT[] NOT NULL CHECK (cardinality(permitted_fields) > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'revoked', 'expired')),
  expires_at TIMESTAMPTZ NOT NULL,
  source_approved_by BIGINT,
  recipient_approved_by BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (source_agency_id, case_id) REFERENCES agency_cases(agency_id, id),
  FOREIGN KEY (source_agency_id, source_approved_by) REFERENCES agency_personnel(agency_id, id),
  FOREIGN KEY (recipient_agency_id, recipient_approved_by) REFERENCES agency_personnel(agency_id, id),
  CHECK (source_agency_id <> recipient_agency_id)
);

CREATE TABLE IF NOT EXISTS agency_disclosure_requests (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  agency_id BIGINT NOT NULL REFERENCES agency_tenants(id),
  request_reference TEXT NOT NULL,
  requesting_authority TEXT NOT NULL,
  legal_basis TEXT NOT NULL,
  target_reference TEXT NOT NULL,
  requested_data_categories TEXT[] NOT NULL CHECK (cardinality(requested_data_categories) > 0),
  requested_from TIMESTAMPTZ,
  requested_until TIMESTAMPTZ,
  purpose TEXT NOT NULL CHECK (length(trim(purpose)) BETWEEN 10 AND 2000),
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'approved', 'partially_approved', 'denied', 'completed')),
  reviewed_by BIGINT,
  reviewed_at TIMESTAMPTZ,
  decision_reason TEXT,
  disclosed_manifest JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (agency_id, request_reference),
  FOREIGN KEY (agency_id, reviewed_by) REFERENCES agency_personnel(agency_id, id),
  CHECK (requested_until IS NULL OR requested_from IS NULL OR requested_until >= requested_from)
);

CREATE TABLE IF NOT EXISTS agency_audit_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  agency_id BIGINT NOT NULL REFERENCES agency_tenants(id),
  actor_personnel_id BIGINT,
  event_type TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_reference TEXT,
  purpose TEXT,
  outcome TEXT NOT NULL CHECK (outcome IN ('allowed', 'denied', 'completed', 'failed')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (agency_id, actor_personnel_id) REFERENCES agency_personnel(agency_id, id)
);

ALTER TABLE agency_tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE agency_tenants FORCE ROW LEVEL SECURITY;
CREATE POLICY agency_tenants_self_policy ON agency_tenants
  USING (id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT)
  WITH CHECK (id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT);

CREATE INDEX IF NOT EXISTS idx_agency_personnel_status ON agency_personnel(agency_id, status);
CREATE INDEX IF NOT EXISTS idx_agency_cases_status ON agency_cases(agency_id, status);
CREATE INDEX IF NOT EXISTS idx_agency_case_memberships_personnel ON agency_case_memberships(agency_id, personnel_id);
CREATE INDEX IF NOT EXISTS idx_agency_grants_recipient ON agency_cross_agency_grants(recipient_agency_id, status, expires_at);
CREATE INDEX IF NOT EXISTS idx_agency_disclosures_status ON agency_disclosure_requests(agency_id, status, created_at);
CREATE INDEX IF NOT EXISTS idx_agency_audit_events_time ON agency_audit_events(agency_id, occurred_at DESC);

-- Defense in depth: app sets SET LOCAL gantry.agency_id inside each transaction.
ALTER TABLE agency_personnel ENABLE ROW LEVEL SECURITY;
ALTER TABLE agency_personnel FORCE ROW LEVEL SECURITY;
CREATE POLICY agency_personnel_tenant_policy ON agency_personnel
  USING (agency_id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT)
  WITH CHECK (agency_id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT);

ALTER TABLE agency_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE agency_invitations FORCE ROW LEVEL SECURITY;
CREATE POLICY agency_invitations_tenant_policy ON agency_invitations
  USING (agency_id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT)
  WITH CHECK (agency_id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT);

ALTER TABLE agency_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE agency_cases FORCE ROW LEVEL SECURITY;
CREATE POLICY agency_cases_tenant_policy ON agency_cases
  USING (agency_id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT)
  WITH CHECK (agency_id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT);

ALTER TABLE agency_case_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE agency_case_memberships FORCE ROW LEVEL SECURITY;
CREATE POLICY agency_case_memberships_tenant_policy ON agency_case_memberships
  USING (agency_id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT)
  WITH CHECK (agency_id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT);

ALTER TABLE agency_cross_agency_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE agency_cross_agency_grants FORCE ROW LEVEL SECURITY;
CREATE POLICY agency_cross_agency_grants_tenant_policy ON agency_cross_agency_grants
  USING (source_agency_id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT OR recipient_agency_id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT)
  WITH CHECK (source_agency_id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT OR recipient_agency_id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT);

ALTER TABLE agency_disclosure_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE agency_disclosure_requests FORCE ROW LEVEL SECURITY;
CREATE POLICY agency_disclosure_requests_tenant_policy ON agency_disclosure_requests
  USING (agency_id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT)
  WITH CHECK (agency_id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT);

ALTER TABLE agency_audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE agency_audit_events FORCE ROW LEVEL SECURITY;
CREATE POLICY agency_audit_events_tenant_policy ON agency_audit_events
  USING (agency_id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT)
  WITH CHECK (agency_id = NULLIF(current_setting('gantry.agency_id', true), '')::BIGINT);

-- Audit events are append-only. Retention/deletion, if legally required, must use
-- a separately controlled, documented maintenance process outside application roles.
CREATE OR REPLACE FUNCTION agency_reject_audit_mutation()
RETURNS trigger LANGUAGE plpgsql AS $
BEGIN
  RAISE EXCEPTION 'agency_audit_events is append-only';
END;
$;
CREATE TRIGGER agency_audit_events_no_update
  BEFORE UPDATE OR DELETE ON agency_audit_events
  FOR EACH ROW EXECUTE FUNCTION agency_reject_audit_mutation();

COMMIT;

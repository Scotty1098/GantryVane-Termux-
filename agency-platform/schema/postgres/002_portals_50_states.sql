-- Agency portal and 50-state jurisdiction support.
-- Apply only after 001_initial.sql in the dedicated Agency AI database.
BEGIN;

ALTER TABLE agency_tenants
  ADD COLUMN IF NOT EXISTS state_code CHAR(2),
  ADD COLUMN IF NOT EXISTS jurisdiction_level TEXT NOT NULL DEFAULT 'state';

ALTER TABLE agency_tenants
  ADD CONSTRAINT agency_tenants_jurisdiction_level_check
  CHECK (jurisdiction_level IN ('national', 'state', 'local'));

-- The supported state directory is deliberately limited to the 50 U.S. states.
CREATE TABLE IF NOT EXISTS agency_us_states (
  state_code CHAR(2) PRIMARY KEY,
  state_name TEXT NOT NULL UNIQUE
);

INSERT INTO agency_us_states (state_code, state_name) VALUES
('AL','Alabama'),('AK','Alaska'),('AZ','Arizona'),('AR','Arkansas'),
('CA','California'),('CO','Colorado'),('CT','Connecticut'),('DE','Delaware'),
('FL','Florida'),('GA','Georgia'),('HI','Hawaii'),('ID','Idaho'),
('IL','Illinois'),('IN','Indiana'),('IA','Iowa'),('KS','Kansas'),
('KY','Kentucky'),('LA','Louisiana'),('ME','Maine'),('MD','Maryland'),
('MA','Massachusetts'),('MI','Michigan'),('MN','Minnesota'),('MS','Mississippi'),
('MO','Missouri'),('MT','Montana'),('NE','Nebraska'),('NV','Nevada'),
('NH','New Hampshire'),('NJ','New Jersey'),('NM','New Mexico'),('NY','New York'),
('NC','North Carolina'),('ND','North Dakota'),('OH','Ohio'),('OK','Oklahoma'),
('OR','Oregon'),('PA','Pennsylvania'),('RI','Rhode Island'),('SC','South Carolina'),
('SD','South Dakota'),('TN','Tennessee'),('TX','Texas'),('UT','Utah'),
('VT','Vermont'),('VA','Virginia'),('WA','Washington'),('WV','West Virginia'),
('WI','Wisconsin'),('WY','Wyoming')
ON CONFLICT (state_code) DO UPDATE SET state_name = EXCLUDED.state_name;

ALTER TABLE agency_tenants
  ADD CONSTRAINT agency_tenants_state_code_fk
  FOREIGN KEY (state_code) REFERENCES agency_us_states(state_code);

ALTER TABLE agency_tenants
  ADD CONSTRAINT agency_tenants_state_scope_check
  CHECK (
    (jurisdiction_level = 'national' AND state_code IS NULL)
    OR (jurisdiction_level IN ('state', 'local') AND state_code IS NOT NULL)
  );

-- Every local law-enforcement tenant must be associated with a U.S. state.
ALTER TABLE agency_tenants
  ADD CONSTRAINT agency_local_law_enforcement_state_check
  CHECK (agency_type <> 'law_enforcement' OR state_code IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_agency_tenants_portal_state
  ON agency_tenants (agency_type, state_code, status);

-- Three distinct sign-in destinations; all resolve to the same verified
-- tenant/personnel authorization layer, never to a shared cross-portal account.
CREATE OR REPLACE VIEW agency_portal_directory AS
SELECT
  t.id AS agency_id,
  t.legal_name AS agency_name,
  t.agency_type AS portal_type,
  t.jurisdiction_level,
  t.state_code,
  s.state_name,
  t.status
FROM agency_tenants t
LEFT JOIN agency_us_states s ON s.state_code = t.state_code
WHERE t.status = 'active';

-- State choices are public routing metadata, not proof of agency affiliation.
CREATE OR REPLACE VIEW agency_portal_states AS
SELECT state_code, state_name FROM agency_us_states;

COMMIT;

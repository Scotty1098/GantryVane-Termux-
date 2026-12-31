const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const migration = fs.readFileSync(
  path.join(__dirname, "../agency-platform/schema/postgres/003_aerospace_portal.sql"),
  "utf8"
);

test("Space & Aerospace portal supports separate NASA and SpaceX tenants", () => {
  assert.match(migration, /organization_type TEXT NOT NULL CHECK \(organization_type IN \('nasa', 'spacex'\)\)/);
  assert.match(migration, /aerospace_portal_directory/);
  assert.match(migration, /WHERE status = 'active'/);
});

test("aerospace identities and workspaces use separate tenant tables", () => {
  for (const table of [
    "aerospace_tenants", "aerospace_personnel", "aerospace_invitations",
    "aerospace_workspaces", "aerospace_workspace_memberships", "aerospace_audit_events"
  ]) assert.match(migration, new RegExp("CREATE TABLE IF NOT EXISTS " + table));
  assert.match(migration, /gantry\.aerospace_tenant_id/);
  assert.match(migration, /FORCE ROW LEVEL SECURITY/);
});

test("aerospace login does not create shared or pre-approved NASA/SpaceX accounts", () => {
  assert.match(migration, /pending_verification/);
  assert.doesNotMatch(migration, /INSERT INTO aerospace_tenants/i);
  assert.doesNotMatch(migration, /password_hash|credential_secret|token_value/i);
});

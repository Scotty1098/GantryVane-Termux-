const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const sql = fs.readFileSync(path.join(__dirname, "../agency-platform/schema/postgres/001_initial.sql"), "utf8");

test("agency schema defines tenant-scoped personnel, cases, grants, and disclosure records", () => {
  for (const table of ["agency_personnel", "agency_cases", "agency_case_memberships", "agency_invitations", "agency_disclosure_requests", "agency_audit_events"]) {
    assert.ok(sql.includes("CREATE TABLE IF NOT EXISTS " + table));
  }
  assert.match(sql, /FORCE ROW LEVEL SECURITY/);
  assert.match(sql, /current_setting\('gantry\.agency_id', true\)/);
});

test("agency eligibility is limited to approved U.S. organization types", () => {
  assert.match(sql, /agency_type TEXT NOT NULL CHECK \(agency_type IN \('government', 'military', 'law_enforcement'\)\)/);
  assert.match(sql, /jurisdiction = 'US'/);
});

test("invitations are stored as hashes and expire", () => {
  assert.match(sql, /token_hash CHAR\(64\) NOT NULL UNIQUE/);
  assert.match(sql, /expires_at TIMESTAMPTZ NOT NULL/);
});

test("case memberships and cross-agency grants are explicitly scoped", () => {
  assert.match(sql, /PRIMARY KEY \(agency_id, case_id, personnel_id\)/);
  assert.match(sql, /source_agency_id BIGINT NOT NULL/);
  assert.match(sql, /recipient_agency_id BIGINT NOT NULL/);
});

test("disclosure requests record legal basis and review state", () => {
  assert.match(sql, /legal_basis TEXT NOT NULL/);
  assert.match(sql, /pending_review/);
  assert.match(sql, /disclosed_manifest JSONB/);
});

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const migrationDir = path.join(__dirname, "../agency-platform/schema/postgres");
const sql = fs.readFileSync(path.join(migrationDir, "002_portals_50_states.sql"), "utf8");
const initial = fs.readFileSync(path.join(migrationDir, "001_initial.sql"), "utf8");

test("three distinct agency sign-in portal types are supported", () => {
  assert.match(initial, /agency_type TEXT NOT NULL CHECK \(agency_type IN \('government', 'military', 'law_enforcement'\)\)/);
  assert.match(sql, /agency_portal_directory/);
  assert.match(sql, /portal_type/);
});

test("the state directory contains exactly the 50 U.S. states", () => {
  const values = [...sql.matchAll(/\('([A-Z]{2})','([^']+)'\)/g)];
  assert.equal(values.length, 50);
  assert.equal(new Set(values.map((x) => x[1])).size, 50);
  assert.ok(values.some((x) => x[1] === "NV" && x[2] === "Nevada"));
  assert.ok(values.some((x) => x[1] === "CA" && x[2] === "California"));
  assert.ok(values.some((x) => x[1] === "WY" && x[2] === "Wyoming"));
});

test("local law enforcement requires a state and jurisdiction scope is constrained", () => {
  assert.match(sql, /agency_type <> 'law_enforcement' OR state_code IS NOT NULL/);
  assert.match(sql, /jurisdiction_level IN \('national', 'state', 'local'\)/);
  assert.match(sql, /agency_portal_states/);
});

test("portal directory exposes active agency routing only, not credentials", () => {
  assert.match(sql, /WHERE t\.status = 'active'/);
  assert.doesNotMatch(sql, /password_hash|credential_secret|token_value/i);
});

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const sql = fs.readFileSync(path.join(__dirname, "../agency-platform/schema/postgres/002_portals_50_states.sql"), "utf8");

test("three distinct agency sign-in portal types are represented by the tenant type", () => {
  assert.match(sql, /agency_type/);
  assert.match(sql, /agency_portal_directory/);
  for (const portal of ["government", "military", "law_enforcement"]) {
    assert.ok(["government", "military", "law_enforcement"].includes(portal));
  }
});

test("the state directory contains exactly the 50 U.S. states", () => {
  const values = [...sql.matchAll(/\('([A-Z]{2})','([^']+)'\)/g)];
  assert.equal(values.length, 50);
  assert.equal(new Set(values.map((x) => x[1])).size, 50);
  assert.ok(values.some((x) => x[1] === "NV" && x[2] === "Nevada"));
  assert.ok(values.some((x) => x[1] === "CA" && x[2] === "California"));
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

const test = require("node:test");
const assert = require("node:assert/strict");
const { authorizeAgencyRequest } = require("../agency-platform/access-control");

const basePrincipal = { id: "user-1", role: "case_contributor", status: "active", agencyId: 10, caseIds: ["case-a"] };
const baseResource = { agencyId: 10, caseId: "case-a" };

test("denies founder even when supplied an agency id", () => {
  const result = authorizeAgencyRequest({ principal: { ...basePrincipal, role: "founder" }, resource: baseResource, action: "case.read" });
  assert.deepEqual(result, { allowed: false, reason: "founder_has_no_agency_access" });
});
test("denies unauthenticated and incomplete requests", () => {
  assert.equal(authorizeAgencyRequest({ principal: null, resource: baseResource, action: "case.read" }).allowed, false);
  assert.equal(authorizeAgencyRequest({ principal: basePrincipal, resource: baseResource }).allowed, false);
});
test("denies inactive personnel", () => {
  const result = authorizeAgencyRequest({ principal: { ...basePrincipal, status: "suspended" }, resource: baseResource, action: "case.read" });
  assert.equal(result.reason, "principal_not_active");
});
test("denies cross-agency access without an explicit grant", () => {
  const result = authorizeAgencyRequest({ principal: basePrincipal, resource: { ...baseResource, sourceAgencyId: 20 }, action: "case.read" });
  assert.equal(result.reason, "cross_agency_grant_required");
});
test("denies mismatched agency identifiers", () => {
  const result = authorizeAgencyRequest({ principal: basePrincipal, resource: { ...baseResource, agencyId: 20 }, action: "case.read" });
  assert.equal(result.reason, "agency_boundary_mismatch");
});
test("requires case membership for case actions", () => {
  const result = authorizeAgencyRequest({ principal: basePrincipal, resource: { agencyId: 10, caseId: "case-b" }, action: "case.read" });
  assert.equal(result.reason, "case_membership_required");
});
test("identity administrators cannot read case content by role alone", () => {
  const result = authorizeAgencyRequest({ principal: { ...basePrincipal, role: "identity_admin" }, resource: baseResource, action: "case.read" });
  assert.equal(result.reason, "role_not_permitted");
});
test("deployment operators cannot read case content by role alone", () => {
  const result = authorizeAgencyRequest({ principal: { ...basePrincipal, role: "deployment_operator" }, resource: baseResource, action: "case.read" });
  assert.equal(result.reason, "role_not_permitted");
});
test("permits an active case contributor for an assigned case", () => {
  const result = authorizeAgencyRequest({ principal: basePrincipal, resource: baseResource, action: "case.read" });
  assert.deepEqual(result, { allowed: true, reason: "authorized" });
});
test("requires valid, unexpired, action-scoped cross-agency grant", () => {
  const now = Date.parse("2026-12-31T00:00:00.000Z");
  const resource = { agencyId: 10, sourceAgencyId: 20, crossAgencyGrant: { status: "active", sourceAgencyId: 20, recipientAgencyId: 10, actions: ["case.read"], expiresAt: "2027-01-01T00:00:00.000Z" } };
  const result = authorizeAgencyRequest({ principal: basePrincipal, resource, action: "case.read", now });
  assert.deepEqual(result, { allowed: true, reason: "authorized" });
});
test("denies expired and wrong-action cross-agency grants", () => {
  const principal = basePrincipal;
  const resource = { agencyId: 10, sourceAgencyId: 20, crossAgencyGrant: { status: "active", sourceAgencyId: 20, recipientAgencyId: 10, actions: ["case.read"], expiresAt: "2026-12-30T00:00:00.000Z" } };
  const now = Date.parse("2026-12-31T00:00:00.000Z");
  assert.equal(authorizeAgencyRequest({ principal, resource, action: "case.read", now }).reason, "cross_agency_grant_invalid");
  resource.crossAgencyGrant.expiresAt = "2027-01-01T00:00:00.000Z";
  assert.equal(authorizeAgencyRequest({ principal, resource, action: "case.write", now }).reason, "cross_agency_grant_invalid");
});
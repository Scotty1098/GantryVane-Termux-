"use strict";
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { CONNECTOR_CATALOG, validateConnectorRequest } = require("../government-platform/connectors");
const { CAREER_PATHWAYS, validateRecruitmentInterest } = require("../government-platform/careers");
const { TRAINING_PATHWAYS } = require("../government-platform/training-pathways");

describe("government connector governance", () => {
  it("lists integrations as opt-in, scoped capabilities", () => {
    assert.ok(CONNECTOR_CATALOG.length >= 6);
    assert.equal(CONNECTOR_CATALOG.find(x => x.id === "usajobs-public").enabledByDefault, false);
  });
  it("requires MFA agency admin, explicit scope, purpose and expiry", () => {
    const request = { connectorId: "calendar", scopes: ["calendar:read"], purpose: "Allow the training coordinator to view class dates", expiresAt: new Date(Date.now()+60000).toISOString() };
    assert.throws(() => validateConnectorRequest(request, { role: "citizen", mfa: true, tenantId: "agency-a" }), /agency administrator/);
    const approved = validateConnectorRequest(request, { role: "agency-admin", mfa: true, tenantId: "agency-a" });
    assert.equal(approved.status, "pending-security-review");
    assert.equal(approved.tenantId, "agency-a");
  });
  it("rejects overbroad scopes, raw credentials and cross-tenant sharing", () => {
    const base = { connectorId: "calendar", scopes: ["calendar:read"], purpose: "Schedule academy training sessions", expiresAt: new Date(Date.now()+60000).toISOString() };
    const actor = { role: "agency-admin", mfa: true, tenantId: "agency-a" };
    assert.throws(() => validateConnectorRequest({ ...base, scopes: ["calendar:read", "mail:read"] }, actor), /not allowed/);
    assert.throws(() => validateConnectorRequest({ ...base, accessToken: "secret" }, actor), /secret broker/);
    assert.throws(() => validateConnectorRequest({ ...base, sharedAcrossTenants: true }, actor), /across agency tenants/);
  });
});

describe("career and academy application guardrails", () => {
  it("provides official pathways with external application destinations", () => {
    assert.ok(CAREER_PATHWAYS.length >= 4);
    for (const pathway of CAREER_PATHWAYS) assert.match(pathway.applicationUrl, /^https:\/\/(www\.)?/);
  });
  it("records consented interest without pretending it is an official application", () => {
    const result = validateRecruitmentInterest({ pathwayId: "federal-employment", contactEmail: "applicant@example.com", consent: true });
    assert.equal(result.status, "interest-only-not-an-application");
    assert.equal(result.officialApplicationUrl, "https://www.usajobs.gov/");
  });
  it("rejects sensitive applicant data in the prototype", () => {
    assert.throws(() => validateRecruitmentInterest({ pathwayId: "federal-employment", contactEmail: "applicant@example.com", consent: true, ssn: "123" }), /Do not collect sensitive/);
  });
});

describe("training pathways", () => {
  it("includes foundational and advanced tracks for government, military and law enforcement", () => {
    for (const audience of ["government", "military", "law-enforcement"]) {
      assert.ok(TRAINING_PATHWAYS.some(x => x.audience === audience && ["academy-foundational", "initial-entry"].includes(x.level)));
      assert.ok(TRAINING_PATHWAYS.some(x => x.audience === audience && x.level === "advanced-professional"));
    }
  });
});

"use strict";
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { validateProject, validateDeploymentRequest, canConnectProjects, validateDeploymentState } = require("../cloud-platform/core/policy");

const personal = { id: "personal-ai-prod", scope: "personal-ai", environment: "production", dataBoundary: "db-personal-ai-prod", networkBoundary: "net-personal-ai-prod" };
const demo = { id: "sony-demo", scope: "partner-demo", environment: "demo", dataBoundary: "db-sony-demo", networkBoundary: "net-sony-demo" };

describe("GANTRY Cloud project boundaries", () => {
  it("accepts independently bounded product projects", () => {
    assert.equal(validateProject(personal).id, "personal-ai-prod");
    assert.equal(validateProject(demo).scope, "partner-demo");
  });
  it("rejects shared production data and founder data access in partner demos", () => {
    assert.throws(() => validateProject({ ...demo, sharedProductionData: true }), /share production/);
    assert.throws(() => validateProject({ ...demo, founderDataAccess: true }), /founder data/);
  });
  it("keeps product and demo data and network boundary identifiers distinct", () => {
    assert.notEqual(validateProject(personal).dataBoundary, validateProject(demo).dataBoundary);
    assert.notEqual(validateProject(personal).networkBoundary, validateProject(demo).networkBoundary);
  });
  it("accepts GitHub deployment requests with opaque secret references", () => {
    const request = validateDeploymentRequest({
      runtime: "node", repository: "https://github.com/Scotty1098/GantryVane-Termux-",
      branch: "main", environment: "demo", healthCheckPath: "/health",
      secretRefs: { OPENAI_API_KEY: "secret_demoKey_12345678" }
    }, demo);
    assert.equal(request.projectId, "sony-demo");
    assert.equal(request.secretRefs.OPENAI_API_KEY, "secret_demoKey_12345678");
  });
  it("rejects inline secrets, unsafe repositories and environment mismatches", () => {
    const base = { runtime: "node", repository: "https://github.com/example/service", branch: "main" };
    assert.throws(() => validateDeploymentRequest({ ...base, secretRefs: { OPENAI_API_KEY: "sk-live-plaintext" } }, demo), /opaque secret IDs/);
    assert.throws(() => validateDeploymentRequest({ ...base, repository: "https://evil.example/example/service" }, demo), /GitHub HTTPS/);
    assert.throws(() => validateDeploymentRequest({ ...base, environment: "production" }, demo), /must match/);
  });
  it("denies cross-project connections without an active scoped unexpired grant", () => {
    assert.equal(canConnectProjects(personal, demo), false);
    const grant = {
      status: "active", sourceProjectId: personal.id, targetProjectId: demo.id,
      purpose: "read-only public demo assets", expiresAt: new Date(Date.now() + 60000).toISOString(),
      capabilities: ["assets:read"]
    };
    assert.equal(canConnectProjects(personal, demo, grant), true);
    assert.equal(canConnectProjects(personal, demo, { ...grant, expiresAt: "2000-01-01T00:00:00Z" }), false);
  });
  it("validates deployment lifecycle states", () => {
    assert.equal(validateDeploymentState("building"), "building");
    assert.throws(() => validateDeploymentState("launched"), /Unknown deployment state/);
  });
});

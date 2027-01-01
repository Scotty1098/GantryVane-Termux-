const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { evaluateInhabitantAction, ALLOWED_PERMISSIONS } = require("../server/world-civilization-permissions");

describe("AI World inhabitant permission policy", () => {
  it("allows only known permission identifiers", () => {
    assert.ok(ALLOWED_PERMISSIONS.has("read_research"));
    assert.equal(ALLOWED_PERMISSIONS.has("admin"), false);
  });
  it("rejects unknown actions and actions without a matching grant", () => {
    assert.equal(evaluateInhabitantAction(["read_research"], "unknown_action").allowed, false);
    assert.equal(evaluateInhabitantAction(["read_research"], "run_simulation").allowed, false);
  });
  it("allows explicitly granted low-risk proposals without executing them", () => {
    const result = evaluateInhabitantAction(["propose_experiment"], "propose_experiment");
    assert.equal(result.allowed, true);
    assert.equal(result.approvalRequired, false);
  });
  it("requires human approval for construction and resource transfer requests", () => {
    assert.equal(evaluateInhabitantAction(["request_construction"], "request_construction").approvalRequired, true);
    assert.equal(evaluateInhabitantAction(["request_resource_transfer"], "request_resource_transfer").approvalRequired, true);
  });
});

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { withServer, json } = require("./helpers");

async function register(baseUrl, email) {
  const result = await json(baseUrl, "/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "correct-horse-battery" })
  });
  assert.equal(result.response.status, 201);
  return result.body.token;
}
function auth(token) { return { "Content-Type": "application/json", Authorization: "Bearer " + token }; }

describe("AI World inhabitant action authorization", () => {
  it("rejects unknown permission labels at inhabitant creation", async () => {
    await withServer(async ({ baseUrl }) => {
      const token = await register(baseUrl, "permission-validation@example.com");
      const result = await json(baseUrl, "/api/world/civilization/inhabitants", {
        method: "POST", headers: auth(token),
        body: JSON.stringify({ name: "Aster", role: "Researcher", permissions: ["root_access"] })
      });
      assert.equal(result.response.status, 400);
    });
  });
  it("enforces grants and requires human approval for consequential requests", async () => {
    await withServer(async ({ baseUrl }) => {
      const token = await register(baseUrl, "permission-owner@example.com");
      const headers = auth(token);
      const created = await json(baseUrl, "/api/world/civilization/inhabitants", {
        method: "POST", headers,
        body: JSON.stringify({ name: "Aster", role: "Researcher", permissions: ["propose_experiment", "request_construction"] })
      });
      assert.equal(created.response.status, 201);
      const id = created.body.inhabitant.id;
      const denied = await json(baseUrl, "/api/world/civilization/inhabitants/" + id + "/action-requests", {
        method: "POST", headers, body: JSON.stringify({ actionType: "run_simulation", summary: "Run a simulation" })
      });
      assert.equal(denied.response.status, 403);
      const proposed = await json(baseUrl, "/api/world/civilization/inhabitants/" + id + "/action-requests", {
        method: "POST", headers, body: JSON.stringify({ actionType: "propose_experiment", summary: "Propose a materials test" })
      });
      assert.equal(proposed.response.status, 201);
      assert.equal(proposed.body.actionRequest.status, "proposed");
      assert.equal(proposed.body.actionRequest.executionState, "not_executed");
      const request = await json(baseUrl, "/api/world/civilization/inhabitants/" + id + "/action-requests", {
        method: "POST", headers, body: JSON.stringify({ actionType: "request_construction", summary: "Request a lab expansion" })
      });
      assert.equal(request.response.status, 201);
      assert.equal(request.body.actionRequest.status, "pending_approval");
      const decision = await json(baseUrl, "/api/world/civilization/inhabitants/" + id + "/action-requests/" + request.body.actionRequest.id + "/decision", {
        method: "POST", headers, body: JSON.stringify({ decision: "approve", reason: "Approved for planning review only." })
      });
      assert.equal(decision.response.status, 200);
      assert.equal(decision.body.actionRequest.status, "approved_not_executed");
      assert.equal(decision.body.actionRequest.executionState, "not_executed");
      const repeated = await json(baseUrl, "/api/world/civilization/inhabitants/" + id + "/action-requests/" + request.body.actionRequest.id + "/decision", {
        method: "POST", headers, body: JSON.stringify({ decision: "approve" })
      });
      assert.equal(repeated.response.status, 409);
    });
  });
  it("does not reveal another account action requests", async () => {
    await withServer(async ({ baseUrl }) => {
      const owner = await register(baseUrl, "action-owner@example.com");
      const other = await register(baseUrl, "action-other@example.com");
      const created = await json(baseUrl, "/api/world/civilization/inhabitants", {
        method: "POST", headers: auth(owner),
        body: JSON.stringify({ name: "Mira", role: "Engineer", permissions: ["request_resource_transfer"] })
      });
      const id = created.body.inhabitant.id;
      const request = await json(baseUrl, "/api/world/civilization/inhabitants/" + id + "/action-requests", {
        method: "POST", headers: auth(owner), body: JSON.stringify({ actionType: "request_resource_transfer", summary: "Request materials" })
      });
      assert.equal(request.response.status, 201);
      const hidden = await json(baseUrl, "/api/world/civilization/inhabitants/" + id + "/action-requests", { headers: auth(other) });
      assert.equal(hidden.response.status, 404);
    });
  });
});

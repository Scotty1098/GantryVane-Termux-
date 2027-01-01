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

describe("private world travel and AI assignments", () => {
  it("persists traveller profile and country separately for each account", async () => {
    await withServer(async ({ baseUrl }) => {
      const owner = await register(baseUrl, "traveller-owner@example.com");
      const other = await register(baseUrl, "traveller-other@example.com");
      const saved = await json(baseUrl, "/api/world/travel-profile", {
        method: "PUT", headers: auth(owner),
        body: JSON.stringify({ displayName: "Researcher", avatar: "", country: "Japan" })
      });
      assert.equal(saved.response.status, 200);
      assert.equal(saved.body.profile.country, "Japan");
      const own = await json(baseUrl, "/api/world/travel-profile", { headers: auth(owner) });
      const separate = await json(baseUrl, "/api/world/travel-profile", { headers: auth(other) });
      assert.equal(own.body.profile.displayName, "Researcher");
      assert.equal(own.body.profile.country, "Japan");
      assert.equal(separate.body.profile.country, "");
      assert.equal(separate.body.profile.displayName, "");
    });
  });

  it("rejects invalid avatar payloads and keeps AI assignment lists private", async () => {
    await withServer(async ({ baseUrl }) => {
      const owner = await register(baseUrl, "mobility-ai-owner@example.com");
      const other = await register(baseUrl, "mobility-ai-other@example.com");
      const invalid = await json(baseUrl, "/api/world/travel-profile", {
        method: "PUT", headers: auth(owner),
        body: JSON.stringify({ displayName: "Researcher", avatar: "javascript:alert(1)", country: "Japan" })
      });
      assert.equal(invalid.response.status, 400);
      const created = await json(baseUrl, "/api/world/travel-profile", {
        method: "PUT", headers: auth(owner),
        body: JSON.stringify({ displayName: "Researcher", avatar: "", country: "Japan" })
      });
      assert.equal(created.response.status, 200);
      const ownerAssignments = await json(baseUrl, "/api/world/ai-assignments", { headers: auth(owner) });
      const otherAssignments = await json(baseUrl, "/api/world/ai-assignments", { headers: auth(other) });
      assert.equal(ownerAssignments.response.status, 200);
      assert.equal(otherAssignments.response.status, 200);
      assert.deepEqual(ownerAssignments.body.assignments, []);
      assert.deepEqual(otherAssignments.body.assignments, []);
    });
  });
});

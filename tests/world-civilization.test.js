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

function auth(token) {
  return { "Content-Type": "application/json", Authorization: "Bearer " + token };
}

describe("persistent AI World inhabitant foundation", () => {
  it("requires authentication before listing or creating inhabitants", async () => {
    await withServer(async ({ baseUrl }) => {
      const list = await json(baseUrl, "/api/world/civilization/inhabitants");
      assert.equal(list.response.status, 401);
      const create = await json(baseUrl, "/api/world/civilization/inhabitants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Aster", role: "Researcher" })
      });
      assert.equal(create.response.status, 401);
    });
  });

  it("persists an inhabitant profile and activity history within its owner's shard", async () => {
    await withServer(async ({ baseUrl }) => {
      const owner = await register(baseUrl, "civilization-owner@example.com");
      const headers = auth(owner);
      const created = await json(baseUrl, "/api/world/civilization/inhabitants", {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: "Aster",
          role: "Materials Researcher",
          shardId: "earth-research",
          profile: { specialty: "materials science", skills: ["simulation"] },
          memory: { summary: "Assigned to the materials research campus." },
          permissions: ["read_research", "propose_experiment"]
        })
      });
      assert.equal(created.response.status, 201);
      const inhabitant = created.body.inhabitant;
      assert.equal(inhabitant.status, "idle");
      assert.equal(inhabitant.shardId, "earth-research");
      assert.equal(inhabitant.profile.specialty, "materials science");
      assert.deepEqual(inhabitant.permissions, ["read_research", "propose_experiment"]);

      const activity = await json(baseUrl, "/api/world/civilization/inhabitants/" + inhabitant.id + "/activities", {
        method: "POST",
        headers,
        body: JSON.stringify({
          eventType: "research_update",
          summary: "Prepared a simulated materials test proposal.",
          payload: { resultType: "simulated", approvalRequired: true }
        })
      });
      assert.equal(activity.response.status, 201);
      assert.equal(activity.body.activity.payload.resultType, "simulated");

      const history = await json(baseUrl, "/api/world/civilization/inhabitants/" + inhabitant.id + "/activities", { headers });
      assert.equal(history.response.status, 200);
      assert.equal(history.body.activities.length, 1);
      assert.equal(history.body.activities[0].eventType, "research_update");

      const listed = await json(baseUrl, "/api/world/civilization/inhabitants?shard=earth-research", { headers });
      assert.equal(listed.response.status, 200);
      assert.equal(listed.body.inhabitants.length, 1);
      assert.equal(listed.body.inhabitants[0].id, inhabitant.id);
    });
  });

  it("isolates inhabitant profiles and activity records between accounts", async () => {
    await withServer(async ({ baseUrl }) => {
      const owner = await register(baseUrl, "inhabitant-owner@example.com");
      const other = await register(baseUrl, "inhabitant-other@example.com");
      const created = await json(baseUrl, "/api/world/civilization/inhabitants", {
        method: "POST",
        headers: auth(owner),
        body: JSON.stringify({ name: "Mira", role: "Energy Engineer" })
      });
      const id = created.body.inhabitant.id;

      const hidden = await json(baseUrl, "/api/world/civilization/inhabitants/" + id, { headers: auth(other) });
      assert.equal(hidden.response.status, 404);
      const hiddenHistory = await json(baseUrl, "/api/world/civilization/inhabitants/" + id + "/activities", { headers: auth(other) });
      assert.equal(hiddenHistory.response.status, 404);
      const otherList = await json(baseUrl, "/api/world/civilization/inhabitants", { headers: auth(other) });
      assert.equal(otherList.body.inhabitants.length, 0);
    });
  });

  it("rejects malformed and oversized identity, memory, permission, and activity data", async () => {
    await withServer(async ({ baseUrl }) => {
      const token = await register(baseUrl, "inhabitant-validation@example.com");
      const invalidName = await json(baseUrl, "/api/world/civilization/inhabitants", {
        method: "POST",
        headers: auth(token),
        body: JSON.stringify({ name: " ", role: "Researcher" })
      });
      assert.equal(invalidName.response.status, 400);

      const invalidMemory = await json(baseUrl, "/api/world/civilization/inhabitants", {
        method: "POST",
        headers: auth(token),
        body: JSON.stringify({ name: "Aster", role: "Researcher", memory: { notes: "x".repeat(9000) } })
      });
      assert.equal(invalidMemory.response.status, 400);

      const invalidPermissions = await json(baseUrl, "/api/world/civilization/inhabitants", {
        method: "POST",
        headers: auth(token),
        body: JSON.stringify({ name: "Aster", role: "Researcher", permissions: ["read", 7] })
      });
      assert.equal(invalidPermissions.response.status, 400);
    });
  });
});

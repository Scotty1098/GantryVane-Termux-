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
  return {
    "Content-Type": "application/json",
    Authorization: "Bearer " + token
  };
}

describe("private research records", () => {
  it("isolates records and version history by authenticated owner", async () => {
    await withServer(async ({ baseUrl }) => {
      const owner = await register(baseUrl, "research-owner@example.com");
      const other = await register(baseUrl, "research-other@example.com");
      const created = await json(baseUrl, "/api/research/records", {
        method: "POST",
        headers: auth(owner),
        body: JSON.stringify({
          type: "experiment",
          title: "Europa ice interface test",
          payload: { hypothesis: "Synthetic test", provenance: "synthetic" }
        })
      });
      assert.equal(created.response.status, 201);
      const id = created.body.record.id;
      const ownerList = await json(baseUrl, "/api/research/records", { headers: auth(owner) });
      const otherList = await json(baseUrl, "/api/research/records", { headers: auth(other) });
      assert.equal(ownerList.body.records.length, 1);
      assert.equal(ownerList.body.records[0].version, 1);
      assert.equal(otherList.body.records.length, 0);

      const hiddenRecord = await json(baseUrl, "/api/research/records/" + id + "/versions", { headers: auth(other) });
      assert.equal(hiddenRecord.response.status, 404);
      const hiddenUpdate = await json(baseUrl, "/api/research/records/" + id, {
        method: "PATCH",
        headers: auth(other),
        body: JSON.stringify({ title: "Unauthorized", payload: {} })
      });
      assert.equal(hiddenUpdate.response.status, 404);
    });
  });

  it("rejects stale updates and restores prior versions as new history entries", async () => {
    await withServer(async ({ baseUrl }) => {
      const token = await register(baseUrl, "research-history@example.com");
      const created = await json(baseUrl, "/api/research/records", {
        method: "POST",
        headers: auth(token),
        body: JSON.stringify({
          type: "experiment",
          title: "Baseline experiment",
          payload: { hypothesis: "Baseline", provenance: "synthetic" }
        })
      });
      const id = created.body.record.id;
      const originalTimestamp = created.body.record.updatedAt;

      const updated = await json(baseUrl, "/api/research/records/" + id, {
        method: "PATCH",
        headers: auth(token),
        body: JSON.stringify({
          title: "Revised experiment",
          payload: { hypothesis: "Revised", provenance: "synthetic" },
          expectedUpdatedAt: originalTimestamp
        })
      });
      assert.equal(updated.response.status, 200);
      assert.equal(updated.body.version, 2);

      const stale = await json(baseUrl, "/api/research/records/" + id, {
        method: "PATCH",
        headers: auth(token),
        body: JSON.stringify({
          title: "Stale overwrite",
          payload: { hypothesis: "Stale" },
          expectedUpdatedAt: originalTimestamp
        })
      });
      assert.equal(stale.response.status, 409);

      const history = await json(baseUrl, "/api/research/records/" + id + "/versions", { headers: auth(token) });
      assert.equal(history.response.status, 200);
      assert.equal(history.body.versions.length, 3);
      const original = history.body.versions.find(version => version.version === 1);
      assert.ok(original);

      const restored = await json(baseUrl, "/api/research/records/" + id + "/versions/" + original.id + "/restore", {
        method: "POST",
        headers: auth(token),
        body: JSON.stringify({})
      });
      assert.equal(restored.response.status, 200);
      assert.equal(restored.body.newVersion, 4);

      const current = await json(baseUrl, "/api/research/records", { headers: auth(token) });
      assert.equal(current.body.records[0].title, "Baseline experiment");
      assert.equal(current.body.records[0].version, 4);
      assert.equal(current.body.records[0].payload.hypothesis, "Baseline");
    });
  });
  it("deletes only the owner's record and makes its history inaccessible", async () => {
    await withServer(async ({ baseUrl }) => {
      const owner = await register(baseUrl, "research-delete-owner@example.com");
      const other = await register(baseUrl, "research-delete-other@example.com");
      const created = await json(baseUrl, "/api/research/records", {
        method: "POST",
        headers: auth(owner),
        body: JSON.stringify({
          type: "field_record",
          title: "Instrument field record",
          payload: { provenance: "synthetic" }
        })
      });
      assert.equal(created.response.status, 201);
      const id = created.body.record.id;

      const denied = await json(baseUrl, "/api/research/records/" + id, {
        method: "DELETE",
        headers: auth(other)
      });
      assert.equal(denied.response.status, 404);

      const removed = await json(baseUrl, "/api/research/records/" + id, {
        method: "DELETE",
        headers: auth(owner)
      });
      assert.equal(removed.response.status, 200);
      assert.equal(removed.body.success, true);

      const ownerList = await json(baseUrl, "/api/research/records", { headers: auth(owner) });
      assert.equal(ownerList.body.records.length, 0);
      const history = await json(baseUrl, "/api/research/records/" + id + "/versions", { headers: auth(owner) });
      assert.equal(history.response.status, 404);
    });
  });

});

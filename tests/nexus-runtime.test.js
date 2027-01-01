const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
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

const auth = token => ({ Authorization: "Bearer " + token, "Content-Type": "application/json" });

describe("NEXUS private file execution adapter", () => {
  it("requires explicit permission, creates a private file, and verifies the result", async () => {
    await withServer(async ({ baseUrl, dataDir }) => {
      const token = await register(baseUrl, "nexus-owner@example.com");
      const queued = await json(baseUrl, "/api/nexus/tasks", {
        method: "POST", headers: auth(token),
        body: JSON.stringify({
          request: "Create my project brief",
          action: { type: "file.create", path: "projects/brief.txt", content: "GANTRY project brief" }
        })
      });
      assert.equal(queued.response.status, 201);
      const taskId = queued.body.task.id;

      const denied = await json(baseUrl, "/api/nexus/tasks/" + taskId + "/execute", {
        method: "POST", headers: auth(token), body: "{}"
      });
      assert.equal(denied.response.status, 403);

      const enabled = await json(baseUrl, "/api/nexus/permissions/files.write", {
        method: "PUT", headers: auth(token), body: JSON.stringify({ enabled: true })
      });
      assert.equal(enabled.response.status, 200);

      const executed = await json(baseUrl, "/api/nexus/tasks/" + taskId + "/execute", {
        method: "POST", headers: auth(token), body: "{}"
      });
      assert.equal(executed.response.status, 200);
      assert.equal(executed.body.task.status, "succeeded");
      assert.equal(executed.body.verification.passed, true);
      assert.equal(
        fs.readFileSync(path.join(dataDir, "nexus-workspaces", "1", "projects", "brief.txt"), "utf8"),
        "GANTRY project brief"
      );
    });
  });

  it("isolates tasks and files between users", async () => {
    await withServer(async ({ baseUrl, dataDir }) => {
      const first = await register(baseUrl, "nexus-first@example.com");
      const second = await register(baseUrl, "nexus-second@example.com");
      const queued = await json(baseUrl, "/api/nexus/tasks", {
        method: "POST", headers: auth(first),
        body: JSON.stringify({
          request: "Create private note",
          action: { type: "file.create", path: "private.txt", content: "first user only" }
        })
      });
      const hidden = await json(baseUrl, "/api/nexus/tasks", { headers: auth(second) });
      assert.equal(hidden.response.status, 200);
      assert.equal(hidden.body.tasks.length, 0);

      const crossUserExecute = await json(baseUrl, "/api/nexus/tasks/" + queued.body.task.id + "/execute", {
        method: "POST", headers: auth(second), body: "{}"
      });
      assert.equal(crossUserExecute.response.status, 404);
      assert.equal(fs.existsSync(path.join(dataDir, "nexus-workspaces", "1", "private.txt")), false);
    });
  });

  it("rejects traversal paths and prevents overwriting existing files", async () => {
    await withServer(async ({ baseUrl }) => {
      const token = await register(baseUrl, "nexus-paths@example.com");
      const traversal = await json(baseUrl, "/api/nexus/tasks", {
        method: "POST", headers: auth(token),
        body: JSON.stringify({
          request: "Escape workspace",
          action: { type: "file.create", path: "../escape.txt", content: "no" }
        })
      });
      assert.equal(traversal.response.status, 400);

      const create = await json(baseUrl, "/api/nexus/tasks", {
        method: "POST", headers: auth(token),
        body: JSON.stringify({
          request: "Create note",
          action: { type: "file.create", path: "note.txt", content: "first" }
        })
      });
      await json(baseUrl, "/api/nexus/permissions/files.write", {
        method: "PUT", headers: auth(token), body: JSON.stringify({ enabled: true })
      });
      const done = await json(baseUrl, "/api/nexus/tasks/" + create.body.task.id + "/execute", {
        method: "POST", headers: auth(token), body: "{}"
      });
      assert.equal(done.response.status, 200);

      const second = await json(baseUrl, "/api/nexus/tasks", {
        method: "POST", headers: auth(token),
        body: JSON.stringify({
          request: "Overwrite note",
          action: { type: "file.create", path: "note.txt", content: "second" }
        })
      });
      const overwrite = await json(baseUrl, "/api/nexus/tasks/" + second.body.task.id + "/execute", {
        method: "POST", headers: auth(token), body: "{}"
      });
      assert.equal(overwrite.response.status, 500);
    });
  });

  it("allows a user to cancel only their own queued task", async () => {
    await withServer(async ({ baseUrl }) => {
      const owner = await register(baseUrl, "nexus-cancel-owner@example.com");
      const other = await register(baseUrl, "nexus-cancel-other@example.com");
      const queued = await json(baseUrl, "/api/nexus/tasks", {
        method: "POST", headers: auth(owner),
        body: JSON.stringify({ request: "A task to cancel" })
      });
      const id = queued.body.task.id;
      const crossUser = await json(baseUrl, "/api/nexus/tasks/" + id + "/cancel", {
        method: "POST", headers: auth(other), body: "{}"
      });
      assert.equal(crossUser.response.status, 404);
      const cancelled = await json(baseUrl, "/api/nexus/tasks/" + id + "/cancel", {
        method: "POST", headers: auth(owner), body: "{}"
      });
      assert.equal(cancelled.response.status, 200);
      assert.equal(cancelled.body.status, "cancelled");
      const retry = await json(baseUrl, "/api/nexus/tasks/" + id + "/cancel", {
        method: "POST", headers: auth(owner), body: "{}"
      });
      assert.equal(retry.response.status, 409);
    });
  });

  it("allows only one concurrent request to claim a task", async () => {
    await withServer(async ({ baseUrl }) => {
      const token = await register(baseUrl, "nexus-race@example.com");
      const queued = await json(baseUrl, "/api/nexus/tasks", {
        method: "POST", headers: auth(token),
        body: JSON.stringify({
          request: "Create one file only",
          action: { type: "file.create", path: "single.txt", content: "single execution" }
        })
      });
      await json(baseUrl, "/api/nexus/permissions/files.write", {
        method: "PUT", headers: auth(token), body: JSON.stringify({ enabled: true })
      });
      const url = "/api/nexus/tasks/" + queued.body.task.id + "/execute";
      const results = await Promise.all([
        json(baseUrl, url, { method: "POST", headers: auth(token), body: "{}" }),
        json(baseUrl, url, { method: "POST", headers: auth(token), body: "{}" })
      ]);
      assert.equal(results.filter(item => item.response.status === 200).length, 1);
      assert.equal(results.filter(item => item.response.status === 409).length, 1);
    });
  });

  it("does not enable critical actions with standing permission", async () => {
    await withServer(async ({ baseUrl }) => {
      const token = await register(baseUrl, "nexus-critical@example.com");
      const result = await json(baseUrl, "/api/nexus/permissions/communication.send", {
        method: "PUT", headers: auth(token), body: JSON.stringify({ enabled: true })
      });
      assert.equal(result.response.status, 400);
    });
  });
});

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { withServer, json } = require("./helpers");

describe("personal AI chat session", () => {
  it("rejects an invalid session and still answers a signed-in chat", async () => {
    await withServer(async ({ baseUrl }) => {
      const stale = await json(baseUrl, "/api/personal-ai/me", {
        headers: { Authorization: "Bearer " + "ab".repeat(32) }
      });
      assert.equal(stale.response.status, 401);

      const registered = await json(baseUrl, "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "chat-send@example.com", password: "correct-horse-battery" })
      });
      assert.equal(registered.response.status, 201);
      const token = registered.body.token;

      const created = await json(baseUrl, "/api/personal-ai/conversations", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Chat" })
      });
      assert.equal(created.response.status, 201);

      const sent = await json(baseUrl, "/api/personal-ai/conversations/" + created.body.conversation.id + "/messages", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Hello GANTRY", mode: "default" })
      });
      assert.equal(sent.response.status, 200);
      assert.equal(typeof sent.body.message, "string");
      assert.ok(sent.body.message.length > 0);
    });
  });
});

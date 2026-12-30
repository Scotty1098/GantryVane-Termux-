const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { withServer, json } = require("./helpers");
const { parseRememberRequest } = require("../server/personal-ai");

describe("personal memory", () => {
  it("parses explicit remember requests", () => {
    assert.equal(parseRememberRequest("Remember this: my dog is named Pixel"), "my dog is named Pixel");
    assert.equal(parseRememberRequest("remember that I prefer short answers"), "I prefer short answers");
    assert.equal(parseRememberRequest("hello there"), null);
  });

  it("saves, lists, and isolates memories per user", async () => {
    await withServer(async ({ baseUrl }) => {
      async function register(email) {
        const result = await json(baseUrl, "/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password: "correct-horse-battery" })
        });
        assert.equal(result.response.status, 201);
        return result.body.token;
      }

      const tokenA = await register("memory-a@example.com");
      const tokenB = await register("memory-b@example.com");

      const created = await json(baseUrl, "/api/personal-ai/memories", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + tokenA
        },
        body: JSON.stringify({ content: "Favorite color is teal", category: "general" })
      });
      assert.equal(created.response.status, 201);
      assert.equal(created.body.memory.content, "Favorite color is teal");

      const listA = await json(baseUrl, "/api/personal-ai/memories", {
        headers: { Authorization: "Bearer " + tokenA }
      });
      assert.equal(listA.response.status, 200);
      assert.equal(listA.body.memories.length, 1);

      const listB = await json(baseUrl, "/api/personal-ai/memories", {
        headers: { Authorization: "Bearer " + tokenB }
      });
      assert.equal(listB.body.memories.length, 0);

      const conversation = await json(baseUrl, "/api/personal-ai/conversations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + tokenA
        },
        body: JSON.stringify({ title: "Memory chat" })
      });
      assert.equal(conversation.response.status, 201);

      const chat = await json(
        baseUrl,
        "/api/personal-ai/conversations/" + conversation.body.conversation.id + "/messages",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + tokenA
          },
          body: JSON.stringify({ message: "Remember this: I live in Nevada" })
        }
      );
      assert.equal(chat.response.status, 503);
      assert.match(chat.body.error, /AI is temporarily unavailable/);
      assert.equal(chat.body.memorySaved, true);

      const afterChat = await json(baseUrl, "/api/personal-ai/memories", {
        headers: { Authorization: "Bearer " + tokenA }
      });
      assert.equal(
        afterChat.body.memories.some(memory => memory.content === "I live in Nevada"),
        true
      );
    });
  });
});

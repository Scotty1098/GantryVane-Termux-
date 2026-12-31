const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { withServer, json } = require("./helpers");

describe("health and startup", () => {
  it("starts without optional env vars and reports health without secrets", async () => {
    await withServer(async ({ baseUrl }) => {
      const { response, body } = await json(baseUrl, "/api/health");
      assert.equal(response.status, 200);
      assert.equal(body.success, true);
      assert.equal(body.status, "operational");
      assert.equal(body.database, "connected");
      assert.equal(body.storage, "ephemeral-sqlite");
      assert.match(body.storageWarning, /DATABASE_URL/);
      assert.equal(body.free, true);
      assert.equal(body.services.openai, "missing");
      assert.equal(body.services.gemini, "missing");
      assert.equal(body.services.aiProvider, null);
      assert.equal(body.services.contactsEncryption, "missing");
      const serialized = JSON.stringify(body);
      assert.equal(serialized.includes("OPENAI_API_KEY"), false);
      assert.equal(serialized.includes("GEMINI_API_KEY"), false);
      assert.equal(serialized.includes("sk-"), false);
    });
  });

  it("answers ping without touching account data", async () => {
    await withServer(async ({ baseUrl }) => {
      const { response, body } = await json(baseUrl, "/api/ping");
      assert.equal(response.status, 200);
      assert.deepEqual(body, { ok: true });
    });
  });

  it("serves public privacy, terms, and delete-account pages", async () => {
    await withServer(async ({ baseUrl }) => {
      for (const pathName of ["/privacy", "/terms", "/delete-account"]) {
        const response = await fetch(baseUrl + pathName);
        const html = await response.text();
        assert.equal(response.status, 200);
        assert.match(html, /GANTRY Personal AI/);
        assert.match(html, /free/i);
      }
    });
  });
});

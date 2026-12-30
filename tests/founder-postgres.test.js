const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { startServer } = require("../server/index");
const { json } = require("./helpers");
const seedAnnouncements = require("../server/seed/founder-announcements.json");

const databaseUrl = process.env.TEST_DATABASE_URL || "";

describe("founder postgres promotion and announcement seed", { skip: !databaseUrl }, () => {
  it("promotes FOUNDER_EMAILS and seeds the restored letter on Postgres", async () => {
    const previous = {
      DATABASE_URL: process.env.DATABASE_URL,
      FOUNDER_EMAILS: process.env.FOUNDER_EMAILS,
      DATA_DIR: process.env.DATA_DIR,
      PORT: process.env.PORT,
      HOST: process.env.HOST,
      NODE_ENV: process.env.NODE_ENV
    };

    process.env.DATABASE_URL = databaseUrl;
    process.env.FOUNDER_EMAILS = "pg-founder@example.com";
    process.env.PORT = "";
    process.env.HOST = "127.0.0.1";
    process.env.NODE_ENV = "test";

    const server = await startServer({ port: 0, host: "127.0.0.1" });
    try {
      const baseUrl = "http://127.0.0.1:" + server.port;
      const health = await json(baseUrl, "/api/health");
      assert.equal(health.body.storage, "postgres");

      let registered = await json(baseUrl, "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "pg-founder@example.com",
          password: "correct-horse-battery"
        })
      });
      if (registered.response.status === 409) {
        registered = await json(baseUrl, "/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: "pg-founder@example.com",
            password: "correct-horse-battery"
          })
        });
        assert.equal(registered.response.status, 200);
      } else {
        assert.equal(registered.response.status, 201);
      }
      if (registered.body.user.role !== "founder") {
        assert.equal(registered.body.user.founderVerificationRequired, true);
        const verified = await json(baseUrl, "/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: "pg-founder@example.com",
            password: "correct-horse-battery",
            code: registered.body.user.verificationCode
          })
        });
        assert.equal(verified.body.user.role, "founder");
        registered.body.user.role = "founder";
      }
      assert.equal(registered.body.user.role, "founder");

      const publicList = await json(baseUrl, "/api/announcements");
      const restored = publicList.body.announcements.find(item => item.title === seedAnnouncements[0].title);
      assert.ok(restored);
      assert.equal(restored.body, seedAnnouncements[0].body);
      assert.equal(restored.published_at, seedAnnouncements[0].published_at);

      const allowed = await json(baseUrl, "/api/founder/announcements", {
        headers: { Authorization: "Bearer " + registered.body.token }
      });
      assert.equal(allowed.response.status, 200);
    } finally {
      await server.close();
      for (const [key, value] of Object.entries(previous)) {
        if (value == null) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });
});

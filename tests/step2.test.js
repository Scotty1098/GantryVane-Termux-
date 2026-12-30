const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { withServer, json } = require("./helpers");
const { startServer } = require("../server/index");
const { openDatabase } = require("../server/database");
const { LANGUAGES } = require("../server/languages");
const { scrubText } = require("../server/bugs");

describe("step 2 languages, notes, bugs, and persistence", () => {
  it("covers at least 40 languages and scrubs bug text", () => {
    assert.ok(LANGUAGES.length >= 40);
    assert.match(scrubText("mail me at person@example.com token " + "a".repeat(64)), /redacted-email/);
  });

  it("keeps notes private, stores bugs, and refreshes sessions", async () => {
    await withServer(async ({ baseUrl }) => {
      const password = "correct-horse-battery";
      const first = await json(baseUrl, "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "notes-a@example.com", password })
      });
      const second = await json(baseUrl, "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "notes-b@example.com", password })
      });
      assert.equal(typeof first.body.refreshToken, "string");

      const created = await json(baseUrl, "/api/personal-ai/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + first.body.token },
        body: JSON.stringify({ title: "Private plan", body: "- [ ] keep this private", kind: "checklist" })
      });
      assert.equal(created.response.status, 201);

      const other = await json(baseUrl, "/api/personal-ai/notes", {
        headers: { Authorization: "Bearer " + second.body.token }
      });
      assert.equal(other.body.notes.length, 0);

      const refreshed = await json(baseUrl, "/api/auth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: first.body.refreshToken })
      });
      assert.equal(refreshed.response.status, 200);
      assert.equal(typeof refreshed.body.token, "string");

      const bug = await json(baseUrl, "/api/bugs/auto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "boom person@example.com",
          stack: "Error: boom",
          route: "#gantry",
          deviceId: "device-1",
          platform: "web"
        })
      });
      assert.equal(bug.response.status, 201);

      const hidden = await json(baseUrl, "/api/bugs");
      assert.equal(hidden.response.status, 404);
    });
  });

  it("requires DATABASE_URL in production", async () => {
    const previous = {
      NODE_ENV: process.env.NODE_ENV,
      DATABASE_URL: process.env.DATABASE_URL
    };
    process.env.NODE_ENV = "production";
    delete process.env.DATABASE_URL;
    await assert.rejects(() => openDatabase(), /DATABASE_URL is required/);
    if (previous.NODE_ENV == null) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous.NODE_ENV;
    if (previous.DATABASE_URL == null) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previous.DATABASE_URL;
  });

  it("survives a second boot with the same users, sessions, and announcements", async () => {
    const fs = require("fs");
    const os = require("os");
    const path = require("path");
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "gantry-persist-"));
    const previous = {
      DATA_DIR: process.env.DATA_DIR,
      NODE_ENV: process.env.NODE_ENV,
      PORT: process.env.PORT,
      HOST: process.env.HOST
    };
    process.env.DATA_DIR = dataDir;
    process.env.NODE_ENV = "test";
    process.env.PORT = "";
    process.env.HOST = "127.0.0.1";

    const first = await startServer({ port: 0, host: "127.0.0.1" });
    const registered = await json("http://127.0.0.1:" + first.port, "/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "persist@example.com", password: "correct-horse-battery" })
    });
    assert.equal(registered.response.status, 201);
    await first.close();

    const second = await startServer({ port: 0, host: "127.0.0.1" });
    try {
      const me = await json("http://127.0.0.1:" + second.port, "/api/auth/me", {
        headers: { Authorization: "Bearer " + registered.body.token }
      });
      assert.equal(me.response.status, 200);
      assert.equal(me.body.user.email, "persist@example.com");
      const announcements = await json("http://127.0.0.1:" + second.port, "/api/announcements");
      assert.equal(announcements.response.status, 200);
    } finally {
      await second.close();
      for (const [key, value] of Object.entries(previous)) {
        if (value == null) delete process.env[key];
        else process.env[key] = value;
      }
      fs.rmSync(dataDir, { recursive: true, force: true });
    }
  });
});

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { startServer } = require("../server/index");
const { withServer, json } = require("./helpers");
const { tableExists } = require("../server/account");
const { openDatabase } = require("../server/database");

describe("account deletion", () => {
  it("deletes a signed-in account and a public deletion request on sql.js", async () => {
    await withServer(async ({ baseUrl }) => {
      const password = "correct-horse-battery";
      const first = await json(baseUrl, "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "delete-me@example.com", password })
      });
      assert.equal(first.response.status, 201);

      const deleted = await json(baseUrl, "/api/auth/delete-account", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + first.body.token
        },
        body: JSON.stringify({ password, confirm: "DELETE" })
      });
      assert.equal(deleted.response.status, 200);
      assert.equal(deleted.body.success, true);

      const gone = await json(baseUrl, "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "delete-me@example.com", password })
      });
      assert.equal(gone.response.status, 401);

      const second = await json(baseUrl, "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "delete-public@example.com", password })
      });
      assert.equal(second.response.status, 201);

      const publicDeleted = await json(baseUrl, "/api/auth/delete-account-public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "delete-public@example.com",
          password,
          confirm: "DELETE"
        })
      });
      assert.equal(publicDeleted.response.status, 200);
      assert.equal(publicDeleted.body.success, true);
    });
  });
});

const databaseUrl = process.env.TEST_DATABASE_URL || "";

describe("postgres account deletion", { skip: !databaseUrl }, () => {
  it("tableExists and both deletion routes work on Postgres", async () => {
    const previous = {
      DATABASE_URL: process.env.DATABASE_URL,
      DATA_DIR: process.env.DATA_DIR,
      PORT: process.env.PORT,
      HOST: process.env.HOST,
      NODE_ENV: process.env.NODE_ENV
    };

    process.env.DATABASE_URL = databaseUrl;
    process.env.PORT = "";
    process.env.HOST = "127.0.0.1";
    process.env.NODE_ENV = "test";

    const opened = await openDatabase();
    try {
      assert.equal(opened.db.engine, "postgres");
      assert.equal(tableExists(opened.db, "users"), true);
      assert.equal(tableExists(opened.db, "definitely_missing_table"), false);
    } finally {
      opened.db.close();
    }

    const stamp = Date.now();
    const password = "correct-horse-battery";
    const signedEmail = "pg-delete-" + stamp + "@example.com";
    const publicEmail = "pg-delete-public-" + stamp + "@example.com";
    const server = await startServer({ port: 0, host: "127.0.0.1" });

    try {
      const baseUrl = "http://127.0.0.1:" + server.port;
      const health = await json(baseUrl, "/api/health");
      assert.equal(health.body.storage, "postgres");

      const registered = await json(baseUrl, "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: signedEmail, password })
      });
      assert.equal(registered.response.status, 201);

      const deleted = await json(baseUrl, "/api/auth/delete-account", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + registered.body.token
        },
        body: JSON.stringify({ password, confirm: "DELETE" })
      });
      assert.equal(deleted.response.status, 200, deleted.body.error || "signed-in deletion failed");
      assert.equal(deleted.body.success, true);

      const publicUser = await json(baseUrl, "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: publicEmail, password })
      });
      assert.equal(publicUser.response.status, 201);

      const publicDeleted = await json(baseUrl, "/api/auth/delete-account-public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: publicEmail, password, confirm: "DELETE" })
      });
      assert.equal(publicDeleted.response.status, 200, publicDeleted.body.error || "public deletion failed");
      assert.equal(publicDeleted.body.success, true);

      const login = await json(baseUrl, "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: signedEmail, password })
      });
      assert.equal(login.response.status, 401);
    } finally {
      await server.close();
      for (const [key, value] of Object.entries(previous)) {
        if (value == null) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });
});

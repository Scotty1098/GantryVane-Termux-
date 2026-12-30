const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { Client } = require("pg");
const { openPostgres } = require("../server/pg-database");
const { startServer } = require("../server/index");
const { json } = require("./helpers");

const databaseUrl = process.env.TEST_DATABASE_URL || "";

describe("postgres dropped connection recovery", { skip: !databaseUrl }, () => {
  it("retries after pooled connections are terminated and health runs SELECT 1", async () => {
    const db = await openPostgres(databaseUrl);
    try {
      const first = db.exec("SELECT 1 AS ok");
      assert.equal(Number(first[0].values[0][0]), 1);

      const admin = new Client({ connectionString: databaseUrl });
      await admin.connect();
      try {
        await admin.query(`
          SELECT pg_terminate_backend(pid)
          FROM pg_stat_activity
          WHERE datname = current_database()
            AND pid <> pg_backend_pid()
            AND usename = current_user
        `);
      } finally {
        await admin.end();
      }

      const recovered = db.exec("SELECT 1 AS ok");
      assert.equal(Number(recovered[0].values[0][0]), 1);
    } finally {
      db.close();
    }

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
    const server = await startServer({ port: 0, host: "127.0.0.1" });
    try {
      const health = await json("http://127.0.0.1:" + server.port, "/api/health");
      assert.equal(health.response.status, 200);
      assert.equal(health.body.database, "connected");
      assert.equal(health.body.storage, "postgres");
    } finally {
      await server.close();
      for (const [key, value] of Object.entries(previous)) {
        if (value == null) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });
});

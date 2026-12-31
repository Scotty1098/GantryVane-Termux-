const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { withServer, json } = require("./helpers");
const { runMath } = require("../server/math-engine");
const { assertPublicUrl } = require("../server/world-research");
const { seedEvents } = require("../server/timeline-seed");
const { safetyProblem } = require("../server/safety-rails");
const { translateSql } = require("../server/pg-database");

async function register(baseUrl, email) {
  const result = await json(baseUrl, "/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "correct-horse-battery" })
  });
  assert.equal(result.response.status, 201);
  return result.body.token;
}

describe("postgres translation", () => {
  it("rewrites sqlite placeholders and autoincrement for postgres", () => {
    const created = translateSql("CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT)");
    assert.match(created.sql, /SERIAL PRIMARY KEY/);
    const selected = translateSql("SELECT id FROM users WHERE email = ?");
    assert.equal(selected.sql, "SELECT id FROM users WHERE email = $1");
  });
});

describe("reviewer seeding and graceful AI", () => {
  it("creates the reviewer account and keeps chat usable without an AI key", async () => {
    await withServer(async ({ baseUrl }) => {
      const login = await json(baseUrl, "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "reviewer@example.com", password: "reviewer-password" })
      });
      assert.equal(login.response.status, 200);
      const conversation = await json(baseUrl, "/api/personal-ai/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + login.body.token },
        body: JSON.stringify({ title: "Review" })
      });
      const chat = await json(baseUrl, "/api/personal-ai/conversations/" + conversation.body.conversation.id + "/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + login.body.token },
        body: JSON.stringify({ message: "Hello" })
      });
      assert.equal(chat.response.status, 200);
      assert.match(chat.body.message, /temporarily unavailable/);
    }, {
      REVIEWER_EMAIL: "reviewer@example.com",
      REVIEWER_PASSWORD: "reviewer-password"
    });
  });
});

describe("math engine", () => {
  it("evaluates units, solves equations, and runs Ohm's law", () => {
    const converted = runMath({ expression: "2 inch to cm" });
    assert.match(converted.result, /5\.08/);
    assert.match(converted.latex, /5\.08/);
    assert.match(runMath({ mode: "cas", action: "solve", expression: "x^2-4" }).result, /2/);
    assert.equal(runMath({ mode: "engineering", calculator: "ohm", input: { voltage: 12, current: 2 } }).result, "6 ohm");
  });
});

describe("printer safety", () => {
  it("allows local printer addresses and blocks weapon prints", async () => {
    const { lanHostProblem, printSafetyProblem } = await import("../shared/printer-safety.mjs");
    assert.equal(lanHostProblem("192.168.1.40"), null);
    assert.match(lanHostProblem("8.8.8.8"), /local network/);
    assert.match(printSafetyProblem("firearm jig"), /blocked/);
  });
});

describe("world safety and timeline", () => {
  it("seeds the timeline and blocks dangerous projects", async () => {
    assert.ok(seedEvents().length >= 150);
    assert.ok(safetyProblem("printable firearm part"));
    await withServer(async ({ baseUrl }) => {
      const timeline = await json(baseUrl, "/api/world/timeline");
      assert.equal(timeline.response.status, 200);
      assert.ok(timeline.body.events.length >= 150);

      const token = await register(baseUrl, "maker@example.com");
      const blocked = await json(baseUrl, "/api/world/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ title: "firearm jig", body: "no" })
      });
      assert.equal(blocked.response.status, 400);

      const report = await json(baseUrl, "/api/ai/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ source: "personal-ai", reply: "A sample reply", reason: "inaccurate" })
      });
      assert.equal(report.response.status, 201);
    });
  });

  it("blocks private research URLs", async () => {
    await assert.rejects(() => assertPublicUrl("http://127.0.0.1/secret"));
    await assert.rejects(() => assertPublicUrl("http://localhost/admin"));
  });
});

describe("world file integrity", () => {
  it("recomputes the SHA-256 checksum after a file is edited", async () => {
    const crypto = require("node:crypto");
    await withServer(async ({ baseUrl }) => {
      const token = await register(baseUrl, "file-owner@example.com");
      const headers = {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      };
      const created = await json(baseUrl, "/api/files", {
        method: "POST",
        headers,
        body: JSON.stringify({ name: "notes.txt", contentText: "first version" })
      });
      assert.equal(created.response.status, 201);
      const id = created.body.file.id;

      const updated = await json(baseUrl, "/api/files/" + id, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ contentText: "second version" })
      });
      assert.equal(updated.response.status, 200);

      const fetched = await json(baseUrl, "/api/files/" + id, { headers });
      assert.equal(fetched.response.status, 200);
      assert.equal(fetched.body.file.sha256,
        crypto.createHash("sha256").update("second version").digest("hex"));
      assert.equal(fetched.body.file.sizeBytes, Buffer.byteLength("second version"));
    });
  });

  it("rejects an empty replacement file name", async () => {
    await withServer(async ({ baseUrl }) => {
      const token = await register(baseUrl, "file-name-owner@example.com");
      const headers = {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      };
      const created = await json(baseUrl, "/api/files", {
        method: "POST",
        headers,
        body: JSON.stringify({ name: "notes.txt", contentText: "content" })
      });
      const updated = await json(baseUrl, "/api/files/" + created.body.file.id, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ name: "   " })
      });
      assert.equal(updated.response.status, 400);
      assert.match(updated.body.error, /file name/i);
    });
  });
});

describe("world presence", () => {
  it("lets two signed-in clients see each other", async () => {
    await withServer(async ({ baseUrl }) => {
      const tokenA = await register(baseUrl, "alpha@example.com");
      const tokenB = await register(baseUrl, "beta@example.com");
      const wsBase = baseUrl.replace("http", "ws");

      const clientA = new WebSocket(wsBase + "/world-presence?token=" + tokenA);
      const clientB = new WebSocket(wsBase + "/world-presence?token=" + tokenB);

      const welcomeA = await new Promise((resolve, reject) => {
        clientA.addEventListener("message", event => resolve(JSON.parse(event.data)), { once: true });
        clientA.addEventListener("error", reject);
      });
      assert.equal(welcomeA.type, "welcome");

      const seen = new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("second client was not seen")), 4000);
        clientA.addEventListener("message", event => {
          const message = JSON.parse(event.data);
          if (message.type === "join" || message.type === "pose") {
            clearTimeout(timer);
            resolve(message);
          }
        });
      });

      await new Promise((resolve, reject) => {
        clientB.addEventListener("open", resolve);
        clientB.addEventListener("error", reject);
      });
      clientB.send(JSON.stringify({ type: "pose", x: 3, y: 0, z: 4, yaw: 0.2, mode: "desktop" }));
      const message = await seen;
      assert.ok(message.peer || message.type === "join");
      clientA.close();
      clientB.close();
    });
  });
});

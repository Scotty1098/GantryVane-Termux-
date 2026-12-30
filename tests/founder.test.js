const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { startServer } = require("../server/index");
const { withServer, json } = require("./helpers");
const seedAnnouncements = require("../server/seed/founder-announcements.json");

async function register(baseUrl, email, password = "correct-horse-battery") {
  return json(baseUrl, "/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
}

async function verifyFounder(baseUrl, registered, password = "correct-horse-battery") {
  assert.equal(registered.body.user.role, "citizen");
  assert.equal(registered.body.user.founderVerificationRequired, true);
  assert.equal(typeof registered.body.user.verificationCode, "string");
  const verified = await json(baseUrl, "/api/auth/verify-email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: registered.body.user.email,
      password,
      code: registered.body.user.verificationCode
    })
  });
  assert.equal(verified.response.status, 200);
  assert.equal(verified.body.user.role, "founder");
  return verified;
}

describe("founder email promotion", () => {
  it("promotes matching active accounts on register and login without demoting others", async () => {
    const logs = [];
    const originalLog = console.log;
    console.log = (...args) => {
      logs.push(args.map(String).join(" "));
      originalLog(...args);
    };

    try {
      await withServer(async ({ baseUrl }) => {
        const founder = await register(baseUrl, "Founder.Owner@Example.COM");
        assert.equal(founder.response.status, 201);
        await verifyFounder(baseUrl, founder);

        const announcements = await json(baseUrl, "/api/founder/announcements", {
          headers: { Authorization: "Bearer " + founder.body.token }
        });
        assert.equal(announcements.response.status, 200);
        assert.equal(announcements.body.success, true);

        const citizen = await register(baseUrl, "citizen@example.com");
        assert.equal(citizen.response.status, 201);
        assert.equal(citizen.body.user.role, "citizen");

        const denied = await json(baseUrl, "/api/founder/announcements", {
          headers: { Authorization: "Bearer " + citizen.body.token }
        });
        assert.equal(denied.response.status, 403);

        const login = await json(baseUrl, "/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: "founder.owner@example.com",
            password: "correct-horse-battery"
          })
        });
        assert.equal(login.response.status, 200);
        assert.equal(login.body.user.role, "founder");
      }, {
        FOUNDER_EMAILS: " founder.owner@example.com , other-founder@example.com "
      });
    } finally {
      console.log = originalLog;
    }

    const joined = logs.join("\n");
    assert.match(joined, /Promoted user id \d+ to founder/);
    assert.equal(joined.toLowerCase().includes("founder.owner@example.com"), false);
  });

  it("promotes an existing active account on boot and leaves other roles unchanged", async () => {
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "gantry-founder-"));
    const previous = {
      DATA_DIR: process.env.DATA_DIR,
      PORT: process.env.PORT,
      HOST: process.env.HOST,
      NODE_ENV: process.env.NODE_ENV,
      FOUNDER_EMAILS: process.env.FOUNDER_EMAILS
    };

    process.env.DATA_DIR = dataDir;
    process.env.PORT = "";
    process.env.HOST = "127.0.0.1";
    process.env.NODE_ENV = "test";
    delete process.env.FOUNDER_EMAILS;

    let first;
    try {
      first = await startServer({ port: 0, host: "127.0.0.1" });
      const baseUrl = "http://127.0.0.1:" + first.port;
      const founder = await register(baseUrl, "later-founder@example.com");
      const citizen = await register(baseUrl, "stays-citizen@example.com");
      assert.equal(founder.body.user.role, "citizen");
      assert.equal(citizen.body.user.role, "citizen");
      await first.close();
      first = null;

      process.env.FOUNDER_EMAILS = "LATER-FOUNDER@example.com";
      const second = await startServer({ port: 0, host: "127.0.0.1" });
      try {
        const secondUrl = "http://127.0.0.1:" + second.port;
        const founderLogin = await json(secondUrl, "/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: "later-founder@example.com",
            password: "correct-horse-battery"
          })
        });
        assert.equal(founderLogin.response.status, 200);
        assert.equal(founderLogin.body.user.role, "citizen");
        assert.equal(founderLogin.body.user.founderVerificationRequired, true);
        const verified = await json(secondUrl, "/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: "later-founder@example.com",
            password: "correct-horse-battery",
            code: founderLogin.body.user.verificationCode
          })
        });
        assert.equal(verified.body.user.role, "founder");
        founderLogin.body.token = founderLogin.body.token;
        founderLogin.body.user.role = "founder";

        const allowed = await json(secondUrl, "/api/founder/announcements", {
          headers: { Authorization: "Bearer " + founderLogin.body.token }
        });
        assert.equal(allowed.response.status, 200);

        const citizenLogin = await json(secondUrl, "/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: "stays-citizen@example.com",
            password: "correct-horse-battery"
          })
        });
        assert.equal(citizenLogin.body.user.role, "citizen");
      } finally {
        await second.close();
      }
    } finally {
      if (first) await first.close();
      for (const [key, value] of Object.entries(previous)) {
        if (value == null) delete process.env[key];
        else process.env[key] = value;
      }
      fs.rmSync(dataDir, { recursive: true, force: true });
    }
  });
});

describe("founder public announcements", () => {
  it("seeds the restored letter once and shows published announcements without sign-in", async () => {
    const expected = seedAnnouncements[0];
    await withServer(async ({ baseUrl }) => {
      const publicList = await json(baseUrl, "/api/announcements");
      assert.equal(publicList.response.status, 200);
      assert.equal(publicList.body.success, true);
      const restored = publicList.body.announcements.find(item => item.title === expected.title);
      assert.ok(restored);
      assert.equal(restored.body, expected.body);
      assert.equal(restored.published_at, expected.published_at);

      const unsignedWrite = await json(baseUrl, "/api/founder/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Nope", body: "Citizens cannot publish this." })
      });
      assert.equal(unsignedWrite.response.status, 401);

      const citizen = await register(baseUrl, "reader@example.com");
      const denied = await json(baseUrl, "/api/founder/announcements", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + citizen.body.token
        },
        body: JSON.stringify({ title: "Nope", body: "Citizens cannot publish this." })
      });
      assert.equal(denied.response.status, 403);
    });
  });

  it("lets a founder publish an open letter with real names and still blocks private data", async () => {
    await withServer(async ({ baseUrl }) => {
      const founder = await register(baseUrl, "letter-founder@example.com");
      await verifyFounder(baseUrl, founder);

      const published = await json(baseUrl, "/api/founder/announcements", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + founder.body.token
        },
        body: JSON.stringify({
          title: "A follow-up note",
          body: "This founder letter may mention Elon Musk and SpaceX."
        })
      });
      assert.equal(published.response.status, 201);

      const blocked = await json(baseUrl, "/api/founder/announcements", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + founder.body.token
        },
        body: JSON.stringify({
          title: "Private details",
          body: "Meet me at 123 Main Street."
        })
      });
      assert.equal(blocked.response.status, 400);

      const publicList = await json(baseUrl, "/api/announcements");
      assert.equal(publicList.body.announcements.some(item => item.title === "A follow-up note"), true);
      assert.equal(publicList.body.announcements.some(item => item.title === "Private details"), false);
    }, {
      FOUNDER_EMAILS: "letter-founder@example.com"
    });
  });

  it("does not insert a second copy of the restored letter on reboot", async () => {
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "gantry-announce-"));
    const previous = {
      DATA_DIR: process.env.DATA_DIR,
      DATABASE_URL: process.env.DATABASE_URL,
      PORT: process.env.PORT,
      HOST: process.env.HOST,
      NODE_ENV: process.env.NODE_ENV
    };

    process.env.DATA_DIR = dataDir;
    delete process.env.DATABASE_URL;
    process.env.PORT = "";
    process.env.HOST = "127.0.0.1";
    process.env.NODE_ENV = "test";

    let first;
    try {
      first = await startServer({ port: 0, host: "127.0.0.1" });
      const firstList = await json("http://127.0.0.1:" + first.port, "/api/announcements");
      const firstCount = firstList.body.announcements.filter(item => item.title === "A Message to Elon Musk").length;
      assert.equal(firstCount, 1);
      await first.close();
      first = null;

      const second = await startServer({ port: 0, host: "127.0.0.1" });
      try {
        const secondList = await json("http://127.0.0.1:" + second.port, "/api/announcements");
        const secondCount = secondList.body.announcements.filter(item => item.title === "A Message to Elon Musk").length;
        assert.equal(secondCount, 1);
      } finally {
        await second.close();
      }
    } finally {
      if (first) await first.close();
      for (const [key, value] of Object.entries(previous)) {
        if (value == null) delete process.env[key];
        else process.env[key] = value;
      }
      fs.rmSync(dataDir, { recursive: true, force: true });
    }
  });
});

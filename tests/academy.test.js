const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { withServer, json } = require("./helpers");
const { academyLessons } = require("../server/academy-seed");
const { seedEvents } = require("../server/timeline-seed");

async function register(baseUrl, email) {
  const result = await json(baseUrl, "/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "correct-horse-battery" })
  });
  assert.equal(result.response.status, 201);
  return result.body.token;
}

async function founderSession(baseUrl) {
  const registered = await json(baseUrl, "/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "founder.owner@example.com", password: "correct-horse-battery" })
  });
  assert.equal(registered.response.status, 201);
  const verified = await json(baseUrl, "/api/auth/verify-email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "founder.owner@example.com",
      password: "correct-horse-battery",
      code: registered.body.user.verificationCode
    })
  });
  assert.equal(verified.response.status, 200);
  return registered.body.token;
}

describe("personal AI world link", () => {
  it("joins each signed-in Personal AI and stores per-user state", async () => {
    await withServer(async ({ baseUrl }) => {
      const denied = await json(baseUrl, "/api/world/personal-ai/me");
      assert.equal(denied.response.status, 401);

      const tokenA = await register(baseUrl, "alpha-ai@example.com");
      const tokenB = await register(baseUrl, "beta-ai@example.com");

      const joinA = await json(baseUrl, "/api/world/personal-ai/join", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + tokenA },
        body: JSON.stringify({})
      });
      assert.equal(joinA.response.status, 200);
      assert.equal(joinA.body.presence.participating, true);
      assert.equal(joinA.body.presence.conscious, false);

      const patchB = await json(baseUrl, "/api/world/personal-ai/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + tokenB },
        body: JSON.stringify({ district: "sciences", era: "classical" })
      });
      assert.equal(patchB.response.status, 200);
      assert.equal(patchB.body.presence.district, "sciences");
      assert.equal(patchB.body.presence.era, "classical");

      const meA = await json(baseUrl, "/api/world/personal-ai/me", {
        headers: { Authorization: "Bearer " + tokenA }
      });
      assert.equal(meA.body.presence.district, "academy");

      const companions = await json(baseUrl, "/api/world/personal-ai/companions", {
        headers: { Authorization: "Bearer " + tokenA }
      });
      assert.equal(companions.response.status, 200);
      assert.ok(companions.body.companions.length >= 2);
    });
  });
});

describe("academy curriculum and progress", () => {
  it("seeds labeled lessons, tracks progress, and retrieves knowledge", async () => {
    assert.equal(seedEvents().length, 167);
    const lessons = academyLessons();
    assert.ok(lessons.length >= 20);
    assert.ok(lessons.some(lesson => lesson.event_ids && lesson.event_ids.length === 167));
    assert.ok(lessons.every(lesson => ["Established Science", "Theory/Hypothesis", "Fiction/Simulation"].includes(lesson.label)));

    await withServer(async ({ baseUrl }) => {
      const unauth = await json(baseUrl, "/api/academy/curriculum");
      assert.equal(unauth.response.status, 401);

      const token = await register(baseUrl, "student@example.com");
      const curriculum = await json(baseUrl, "/api/academy/curriculum", {
        headers: { Authorization: "Bearer " + token }
      });
      assert.equal(curriculum.response.status, 200);
      assert.equal(curriculum.body.modules.length, 8);
      const first = curriculum.body.modules[0].lessons[0];
      assert.ok(first.id);

      const started = await json(baseUrl, "/api/academy/lessons/" + first.id + "/start", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({})
      });
      assert.equal(started.response.status, 200);
      assert.equal(started.body.progress.status, "started");

      const completed = await json(baseUrl, "/api/academy/lessons/" + first.id + "/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({})
      });
      assert.equal(completed.response.status, 200);
      assert.equal(completed.body.progress.status, "completed");

      const progress = await json(baseUrl, "/api/academy/progress", {
        headers: { Authorization: "Bearer " + token }
      });
      assert.equal(progress.body.completed, 1);

      const knowledge = await json(baseUrl, "/api/academy/knowledge?q=" + encodeURIComponent(first.title), {
        headers: { Authorization: "Bearer " + token }
      });
      assert.ok(knowledge.body.items.length >= 1);

      const enrich = await json(baseUrl, "/api/academy/lessons/" + first.id + "/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({})
      });
      assert.equal(enrich.response.status, 200);
      assert.equal(enrich.body.enriched, false);
      assert.match(enrich.body.notice, /GEMINI_API_KEY|Seeded lesson/);
    });
  });
});

describe("world control auth gating", () => {
  it("lets citizens control only their Personal AI and reserves world controls for founders", async () => {
    await withServer(async ({ baseUrl }) => {
      const citizen = await register(baseUrl, "citizen-control@example.com");
      const denied = await json(baseUrl, "/api/world/sim/control", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + citizen },
        body: JSON.stringify({ action: "pause" })
      });
      assert.equal(denied.response.status, 403);

      const ownTravel = await json(baseUrl, "/api/world/sim/time-travel", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + citizen },
        body: JSON.stringify({ era: "ancient", worldWide: false })
      });
      assert.equal(ownTravel.response.status, 200);

      const worldTravel = await json(baseUrl, "/api/world/sim/time-travel", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + citizen },
        body: JSON.stringify({ era: "ancient", worldWide: true })
      });
      assert.equal(worldTravel.response.status, 403);

      const founder = await founderSession(baseUrl);
      const paused = await json(baseUrl, "/api/world/sim/control", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + founder },
        body: JSON.stringify({ action: "pause" })
      });
      assert.equal(paused.response.status, 200);
      assert.equal(paused.body.sim.running, false);

      const stepped = await json(baseUrl, "/api/world/sim/control", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + founder },
        body: JSON.stringify({ action: "step" })
      });
      assert.equal(stepped.body.sim.tick, 1);

      const resident = await json(baseUrl, "/api/world/residents/aria/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + founder },
        body: JSON.stringify({ enabled: false, notes: "Paused for a quiet hour." })
      });
      assert.equal(resident.response.status, 200);
      assert.equal(resident.body.resident.enabled, false);
    }, { FOUNDER_EMAILS: "founder.owner@example.com" });
  });
});

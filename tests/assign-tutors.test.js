const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { withServer, json } = require("./helpers");

async function register(baseUrl, email) {
  const result = await json(baseUrl, "/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "correct-horse-battery" })
  });
  assert.equal(result.response.status, 201);
  return result.body.token;
}

describe("personal AI assignment", () => {
  it("creates one binding, stays idempotent, and isolates users", async () => {
    await withServer(async ({ baseUrl }) => {
      const denied = await json(baseUrl, "/api/world/assign-personal-ai");
      assert.equal(denied.response.status, 401);

      const a = await register(baseUrl, "bind-a@example.com");
      const first = await json(baseUrl, "/api/world/assign-personal-ai", {
        headers: { Authorization: "Bearer " + a }
      });
      assert.equal(first.response.status, 200);
      assert.equal(first.body.created, true);
      assert.equal(first.body.binding.residentId, "aria");
      assert.equal(first.body.binding.conscious, false);

      const retry = await json(baseUrl, "/api/world/assign-personal-ai", {
        headers: { Authorization: "Bearer " + a }
      });
      assert.equal(retry.body.created, false);
      assert.equal(retry.body.binding.residentId, first.body.binding.residentId);

      const updated = await json(baseUrl, "/api/world/assign-personal-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + a },
        body: JSON.stringify({
          residentId: "coding-mentor",
          displayName: "Rin",
          look: "look-1",
          voice: "calm",
          personality: "Patient coding tutor"
        })
      });
      assert.equal(updated.body.binding.residentId, "coding-mentor");
      assert.equal(updated.body.binding.displayName, "Rin");
      assert.equal(updated.body.binding.voice, "calm");

      const b = await register(baseUrl, "bind-b@example.com");
      const other = await json(baseUrl, "/api/world/assign-personal-ai", {
        headers: { Authorization: "Bearer " + b }
      });
      assert.equal(other.body.binding.residentId, "aria");
      assert.notEqual(other.body.binding.displayName, "Rin");
    });
  });
});

describe("free tutors", () => {
  it("lists tutors without the paywall and teaches with caps", async () => {
    await withServer(async ({ baseUrl }) => {
      const listed = await json(baseUrl, "/api/world/tutors?subject=math&lang=en");
      assert.equal(listed.response.status, 200);
      assert.equal(listed.body.free, true);
      assert.equal(listed.body.paywallExempt, true);
      assert.ok(listed.body.tutors.some(tutor => tutor.id === "mathematician"));

      const user = await register(baseUrl, "tutor-student@example.com");
      const academy = await json(baseUrl, "/api/academy/curriculum", {
        headers: { Authorization: "Bearer " + user }
      });
      assert.equal(academy.response.status, 402);

      const taught = await json(baseUrl, "/api/world/tutors/mathematician/teach", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + user },
        body: JSON.stringify({ message: "Explain fractions", lang: "en" })
      });
      assert.equal(taught.response.status, 200);
      assert.equal(taught.body.free, true);
      assert.ok(taught.body.sources.length >= 1);

      const quiz = await json(baseUrl, "/api/world/tutors/mathematician/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + user },
        body: JSON.stringify({})
      });
      assert.equal(quiz.response.status, 200);
      assert.ok(quiz.body.quiz.question);

      const progress = await json(baseUrl, "/api/world/tutors/progress", {
        headers: { Authorization: "Bearer " + user }
      });
      assert.ok(progress.body.progress.length >= 1);
      assert.equal(typeof progress.body.progress[0].experienceHours, "number");
    }, { WORLD_PAYWALL_ENABLED: "true", TUTOR_DAILY_CAP: "5" });
  });

  it("enforces the tutor daily cap", async () => {
    await withServer(async ({ baseUrl }) => {
      const user = await register(baseUrl, "tutor-cap@example.com");
      const first = await json(baseUrl, "/api/world/tutors/physicist/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + user },
        body: JSON.stringify({})
      });
      assert.equal(first.response.status, 200);
      const capped = await json(baseUrl, "/api/world/tutors/physicist/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + user },
        body: JSON.stringify({})
      });
      assert.equal(capped.response.status, 429);
    }, { TUTOR_DAILY_CAP: "1" });
  });
});

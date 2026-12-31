const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { withServer, json } = require("./helpers");

async function registerFounder(baseUrl, email) {
  const registered = await json(baseUrl, "/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "correct-horse-battery" })
  });
  assert.equal(registered.response.status, 201);

  const verified = await json(baseUrl, "/api/auth/verify-email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password: "correct-horse-battery",
      code: registered.body.user.verificationCode
    })
  });
  assert.equal(verified.response.status, 200);

  const login = await json(baseUrl, "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "correct-horse-battery" })
  });
  assert.equal(login.response.status, 200);
  assert.equal(login.body.user.role, "founder");
  return login.body.token;
}

describe("founder announcements API", () => {
  it("allows founders to publish and withdraw announcements while public users see only published items", async () => {
    await withServer(async ({ baseUrl }) => {
      const token = await registerFounder(baseUrl, "announcement-founder@example.com");
      const headers = {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      };

      const created = await json(baseUrl, "/api/founder/announcements", {
        method: "POST",
        headers,
        body: JSON.stringify({
          title: "Service update",
          body: "The GANTRY team has published a service update."
        })
      });
      assert.equal(created.response.status, 201);
      assert.equal(created.body.success, true);
      const id = created.body.announcement.id;

      const publicBefore = await json(baseUrl, "/api/announcements");
      assert.equal(publicBefore.response.status, 200);
      assert.ok(publicBefore.body.announcements.some(item => item.id === id));

      const withdrawn = await json(baseUrl, "/api/founder/announcements/" + id, {
        method: "DELETE",
        headers
      });
      assert.equal(withdrawn.response.status, 200);

      const publicAfter = await json(baseUrl, "/api/announcements");
      assert.equal(publicAfter.response.status, 200);
      assert.equal(publicAfter.body.announcements.some(item => item.id === id), false);
    }, { FOUNDER_EMAILS: "announcement-founder@example.com" });
  });

  it("rejects announcement publishing from non-founder accounts", async () => {
    await withServer(async ({ baseUrl }) => {
      const registered = await json(baseUrl, "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "ordinary-user@example.com",
          password: "correct-horse-battery"
        })
      });
      assert.equal(registered.response.status, 201);

      const denied = await json(baseUrl, "/api/founder/announcements", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + registered.body.token
        },
        body: JSON.stringify({ title: "Not authorized", body: "Should be rejected." })
      });
      assert.equal(denied.response.status, 403);
    });
  });

  it("rejects empty and oversized announcement content", async () => {
    await withServer(async ({ baseUrl }) => {
      const token = await registerFounder(baseUrl, "announcement-validation@example.com");
      const headers = {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      };

      const empty = await json(baseUrl, "/api/founder/announcements", {
        method: "POST",
        headers,
        body: JSON.stringify({ title: " ", body: " " })
      });
      assert.equal(empty.response.status, 400);

      const oversized = await json(baseUrl, "/api/founder/announcements", {
        method: "POST",
        headers,
        body: JSON.stringify({ title: "Too long", body: "x".repeat(12001) })
      });
      assert.equal(oversized.response.status, 400);
    }, { FOUNDER_EMAILS: "announcement-validation@example.com" });
  });
});

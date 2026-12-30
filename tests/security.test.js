const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { withServer, json } = require("./helpers");

describe("founder and invitation security", () => {
  it("does not promote an unverified FOUNDER_EMAILS registration", async () => {
    await withServer(async ({ baseUrl }) => {
      const registered = await json(baseUrl, "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "claimed-founder@example.com",
          password: "correct-horse-battery"
        })
      });
      assert.equal(registered.response.status, 201);
      assert.equal(registered.body.user.role, "citizen");
      assert.equal(registered.body.user.founderVerificationRequired, true);

      const denied = await json(baseUrl, "/api/founder/announcements", {
        headers: { Authorization: "Bearer " + registered.body.token }
      });
      assert.equal(denied.response.status, 403);
    }, {
      FOUNDER_EMAILS: "claimed-founder@example.com"
    });
  });

  it("blocks public deletion of founder accounts", async () => {
    await withServer(async ({ baseUrl }) => {
      const registered = await json(baseUrl, "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "keep-founder@example.com",
          password: "correct-horse-battery"
        })
      });
      const verified = await json(baseUrl, "/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "keep-founder@example.com",
          password: "correct-horse-battery",
          code: registered.body.user.verificationCode
        })
      });
      assert.equal(verified.body.user.role, "founder");

      const deleted = await json(baseUrl, "/api/auth/delete-account-public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "keep-founder@example.com",
          password: "correct-horse-battery",
          confirm: "DELETE"
        })
      });
      assert.equal(deleted.response.status, 403);

      const login = await json(baseUrl, "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "keep-founder@example.com",
          password: "correct-horse-battery"
        })
      });
      assert.equal(login.response.status, 200);
      assert.equal(login.body.user.role, "founder");
    }, {
      FOUNDER_EMAILS: "keep-founder@example.com"
    });
  });

  it("rejects phone invitations that do not prove the invited phone number", async () => {
    await withServer(async ({ baseUrl }) => {
      const founder = await json(baseUrl, "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "invite-founder@example.com",
          password: "correct-horse-battery"
        })
      });
      await json(baseUrl, "/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "invite-founder@example.com",
          password: "correct-horse-battery",
          code: founder.body.user.verificationCode
        })
      });
      const login = await json(baseUrl, "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "invite-founder@example.com",
          password: "correct-horse-battery"
        })
      });

      const created = await json(baseUrl, "/api/invitations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + login.body.token
        },
        body: JSON.stringify({
          inviteType: "personal_ai",
          contactType: "phone",
          contactValue: "+15551234567",
          expiresInDays: 7
        })
      });
      assert.equal(created.response.status, 201);
      const token = created.body.developmentActivationToken;
      assert.equal(typeof token, "string");

      const hijack = await json(baseUrl, "/api/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          email: "arbitrary@example.com",
          password: "correct-horse-battery"
        })
      });
      assert.equal(hijack.response.status, 400);
    }, {
      FOUNDER_EMAILS: "invite-founder@example.com"
    });
  });
});

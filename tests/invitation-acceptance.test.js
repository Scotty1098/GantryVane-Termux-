const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { withServer, json } = require("./helpers");

async function founderToken(baseUrl, email) {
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
  return login.body.token;
}

describe("public Personal AI invitation acceptance", () => {
  it("returns a one-time link token to the founder and accepts it only once for the invited email", async () => {
    await withServer(async ({ baseUrl }) => {
      const founder = await founderToken(baseUrl, "invite-founder@example.com");
      const created = await json(baseUrl, "/api/invitations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + founder
        },
        body: JSON.stringify({
          inviteType: "personal_ai",
          contactType: "email",
          contactValue: "recipient@example.com",
          expiresInDays: 7
        })
      });
      assert.equal(created.response.status, 201);
      const token = created.body.activationToken;
      assert.match(token, /^[a-f0-9]{64}$/i);
      assert.equal(created.body.deliveryStatus, "not_sent");

      const validated = await json(baseUrl, "/api/invitations/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token })
      });
      assert.equal(validated.response.status, 200);
      assert.equal(validated.body.valid, true);
      assert.equal(validated.body.inviteType, "personal_ai");

      const wrongEmail = await json(baseUrl, "/api/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          email: "someone-else@example.com",
          password: "correct-horse-battery"
        })
      });
      assert.equal(wrongEmail.response.status, 400);

      const accepted = await json(baseUrl, "/api/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          email: "recipient@example.com",
          password: "correct-horse-battery"
        })
      });
      assert.equal(accepted.response.status, 201);
      assert.equal(accepted.body.status, "active");
      assert.equal(typeof accepted.body.session.token, "string");

      const replay = await json(baseUrl, "/api/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          email: "recipient@example.com",
          password: "correct-horse-battery"
        })
      });
      assert.equal(replay.response.status, 400);
    }, { FOUNDER_EMAILS: "invite-founder@example.com" });
  });
});

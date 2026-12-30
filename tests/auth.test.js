const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { withServer, json } = require("./helpers");

describe("registration and login", () => {
  it("registers, logs in, reads the session, and logs out", async () => {
    await withServer(async ({ baseUrl }) => {
      const email = "user@example.com";
      const password = "correct-horse-battery";

      const weak = await json(baseUrl, "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: "short" })
      });
      assert.equal(weak.response.status, 400);

      const registered = await json(baseUrl, "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      assert.equal(registered.response.status, 201);
      assert.equal(registered.body.success, true);
      assert.equal(typeof registered.body.token, "string");
      assert.equal(registered.body.token.length, 64);
      assert.equal(registered.body.user.email, email);
      assert.equal(registered.body.user.password_hash, undefined);

      const duplicate = await json(baseUrl, "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      assert.equal(duplicate.response.status, 409);

      const badLogin = await json(baseUrl, "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: "wrong-password-12" })
      });
      assert.equal(badLogin.response.status, 401);

      const login = await json(baseUrl, "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      assert.equal(login.response.status, 200);
      assert.equal(typeof login.body.token, "string");

      const me = await json(baseUrl, "/api/auth/me", {
        headers: { Authorization: "Bearer " + login.body.token }
      });
      assert.equal(me.response.status, 200);
      assert.equal(me.body.user.email, email);

      const logout = await json(baseUrl, "/api/auth/logout", {
        method: "POST",
        headers: { Authorization: "Bearer " + login.body.token }
      });
      assert.equal(logout.response.status, 200);

      const after = await json(baseUrl, "/api/auth/me", {
        headers: { Authorization: "Bearer " + login.body.token }
      });
      assert.equal(after.response.status, 401);
    });
  });
});

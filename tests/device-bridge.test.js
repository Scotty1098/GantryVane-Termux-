const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const http = require("http");
const { withServer, json } = require("./helpers");

async function register(baseUrl, email) {
  const result = await json(baseUrl, "/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "correct-horse-battery" })
  });
  assert.equal(result.response.status, 201);
  return result.body;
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

function startPrinter() {
  const server = http.createServer((req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: true, path: req.url, key: req.headers["x-api-key"] ? "present" : "missing" }));
  });
  return new Promise(resolve => {
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

describe("device bridge", () => {
  it("keeps the bridge founder-only, confirms once, and hides secrets", async () => {
    const printer = await startPrinter();
    const port = printer.address().port;
    try {
      await withServer(async ({ baseUrl }) => {
        const citizen = await register(baseUrl, "citizen-bridge@example.com");
        const denied = await json(baseUrl, "/api/device-bridge", {
          headers: { Authorization: "Bearer " + citizen.token }
        });
        assert.equal(denied.response.status, 403);

        const token = await founderSession(baseUrl);
        const created = await json(baseUrl, "/api/device-bridge/devices", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
          body: JSON.stringify({
            kind: "octoprint",
            name: "Workshop printer",
            host: "127.0.0.1",
            secret: "printer-secret-value",
            meta: { port }
          })
        });
        assert.equal(created.response.status, 201);
        assert.equal(created.body.device.enabled, false);
        assert.equal(created.body.device.hasSecret, true);
        assert.equal(JSON.stringify(created.body).includes("printer-secret-value"), false);

        const disabled = await json(baseUrl, "/api/device-bridge/devices/" + created.body.device.id + "/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
          body: JSON.stringify({ action: "status", params: {} })
        });
        assert.equal(disabled.response.status, 409);

        await json(baseUrl, "/api/device-bridge/devices/" + created.body.device.id + "/enable", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
          body: JSON.stringify({ enabled: true })
        });

        const preview = await json(baseUrl, "/api/device-bridge/devices/" + created.body.device.id + "/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
          body: JSON.stringify({ action: "set_nozzle_temp", params: { temperature: 400 } })
        });
        assert.equal(preview.response.status, 200);
        assert.equal(preview.body.params.temperature, 260);

        const mismatch = await json(baseUrl, "/api/device-bridge/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
          body: JSON.stringify({
            previewId: preview.body.previewId,
            confirmToken: preview.body.confirmToken,
            params: { temperature: 200 }
          })
        });
        assert.equal(mismatch.response.status, 409);

        const statusPreview = await json(baseUrl, "/api/device-bridge/devices/" + created.body.device.id + "/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
          body: JSON.stringify({ action: "status", params: {} })
        });
        const confirmed = await json(baseUrl, "/api/device-bridge/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
          body: JSON.stringify({
            previewId: statusPreview.body.previewId,
            confirmToken: statusPreview.body.confirmToken,
            params: statusPreview.body.params
          })
        });
        assert.equal(confirmed.response.status, 200);
        assert.equal(confirmed.body.result.status, 200);
        assert.equal(JSON.stringify(confirmed.body).includes("printer-secret-value"), false);

        const reused = await json(baseUrl, "/api/device-bridge/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
          body: JSON.stringify({
            previewId: statusPreview.body.previewId,
            confirmToken: statusPreview.body.confirmToken,
            params: statusPreview.body.params
          })
        });
        assert.equal(reused.response.status, 409);

        const blocked = await json(baseUrl, "/api/device-bridge/devices", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
          body: JSON.stringify({ kind: "http", name: "firearm jig", host: "127.0.0.1" })
        });
        assert.equal(blocked.response.status, 400);

        const stopped = await json(baseUrl, "/api/device-bridge/emergency-stop", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
          body: JSON.stringify({})
        });
        assert.equal(stopped.body.emergencyStop, true);
      }, { FOUNDER_EMAILS: "founder.owner@example.com" });
    } finally {
      printer.close();
    }
  });
});

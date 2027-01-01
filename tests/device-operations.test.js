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
const auth = (token) => ({ "Content-Type": "application/json", Authorization: "Bearer " + token });

describe("private device operations registry", () => {
  it("stores warehouse robots and Tesla vehicles privately per account", async () => {
    await withServer(async ({ baseUrl }) => {
      const owner = await register(baseUrl, "device-owner@example.com");
      const other = await register(baseUrl, "device-other@example.com");
      const created = await json(baseUrl, "/api/devices", {
        method: "POST", headers: auth(owner),
        body: JSON.stringify({ name: "AMR-01", deviceType: "warehouse_robot", manufacturer: "Example Robotics", model: "AMR-X", location: "Warehouse A", protocol: "simulation" })
      });
      assert.equal(created.response.status, 201);
      assert.equal(created.body.device.connectionState, "simulated");
      const vehicle = await json(baseUrl, "/api/devices", {
        method: "POST", headers: auth(owner),
        body: JSON.stringify({ name: "Research Vehicle", deviceType: "tesla_vehicle", manufacturer: "Tesla", model: "Vehicle profile", protocol: "manual" })
      });
      assert.equal(vehicle.response.status, 201);
      const own = await json(baseUrl, "/api/devices", { headers: auth(owner) });
      const privateList = await json(baseUrl, "/api/devices", { headers: auth(other) });
      assert.equal(own.body.devices.length, 2);
      assert.deepEqual(privateList.body.devices, []);
      const forbidden = await json(baseUrl, "/api/devices/" + created.body.device.id + "/work-orders", { headers: auth(other) });
      assert.equal(forbidden.response.status, 404);
    });
  });

  it("rejects unsupported equipment types and empty diagnostic requests", async () => {
    await withServer(async ({ baseUrl }) => {
      const owner = await register(baseUrl, "device-validation@example.com");
      const invalid = await json(baseUrl, "/api/devices", {
        method: "POST", headers: auth(owner),
        body: JSON.stringify({ name: "Unknown", deviceType: "unrestricted_control", protocol: "simulation" })
      });
      assert.equal(invalid.response.status, 400);
      const created = await json(baseUrl, "/api/devices", {
        method: "POST", headers: auth(owner),
        body: JSON.stringify({ name: "PLC-01", deviceType: "plc", protocol: "simulation" })
      });
      assert.equal(created.response.status, 201);
      const empty = await json(baseUrl, "/api/devices/" + created.body.device.id + "/diagnose", {
        method: "POST", headers: auth(owner), body: JSON.stringify({ symptom: "" })
      });
      assert.equal(empty.response.status, 400);
    });
  });
});

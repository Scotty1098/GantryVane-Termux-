"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { parseDemoUsers, createAgencyDemoService } = require("../server/agency-demo");

test("parses only distinct, tenant-scoped agency demo identities", () => {
  const users = parseDemoUsers(JSON.stringify([
    { email: "a@example.gov", password: "Long-Demo-Password-1", role: "agency-reviewer", tenantId: "agency-a" }
  ]));
  assert.equal(users.length, 1);
  assert.throws(() => parseDemoUsers(JSON.stringify([
    { email: "a@example.gov", password: "Long-Demo-Password-1", role: "founder", tenantId: "agency-a" }
  ])), /Unsupported agency demo role/);
  assert.throws(() => parseDemoUsers(JSON.stringify([
    { email: "a@example.gov", password: "Long-Demo-Password-1", role: "agency-reviewer", tenantId: "agency-a" },
    { email: "A@example.gov", password: "Long-Demo-Password-2", role: "agency-reviewer", tenantId: "agency-a" }
  ])), /unique/);
});

test("creates individual sessions and rejects wrong credentials", async () => {
  const service = createAgencyDemoService({ users: [
    { email: "reviewer@example.gov", password: "Long-Demo-Password-1", role: "agency-reviewer", tenantId: "agency-a" }
  ] });
  await service.initialize();
  const failed = await service.login("reviewer@example.gov", "wrong-password");
  assert.equal(failed, null);
  const signedIn = await service.login("REVIEWER@example.gov", "Long-Demo-Password-1");
  assert.equal(signedIn.user.tenantId, "agency-a");
  assert.equal(signedIn.user.role, "agency-reviewer");
  assert.equal(service.logout(require("../server/security").hashSessionToken(signedIn.token)), true);
});

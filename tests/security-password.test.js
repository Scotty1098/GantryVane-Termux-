const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { hashPassword, verifyPassword } = require("../server/security");

describe("password verification input bounds", () => {
  it("verifies valid passwords within the supported length", async () => {
    const password = "correct-horse-battery";
    const stored = await hashPassword(password);
    assert.equal(await verifyPassword(password, stored), true);
    assert.equal(await verifyPassword("incorrect-horse-battery", stored), false);
  });

  it("rejects passwords shorter than the registration minimum", async () => {
    const stored = await hashPassword("correct-horse-battery");
    assert.equal(await verifyPassword("short", stored), false);
  });

  it("rejects oversized passwords before scrypt verification", async () => {
    const stored = await hashPassword("correct-horse-battery");
    assert.equal(await verifyPassword("x".repeat(129), stored), false);
  });

  it("rejects malformed stored hashes", async () => {
    assert.equal(await verifyPassword("correct-horse-battery", "not-a-hash"), false);
  });
});

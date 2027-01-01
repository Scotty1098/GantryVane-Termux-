const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeDisplayName } = require("../server/personal-ai");

test("normalizes a user's preferred display name", () => {
  assert.equal(normalizeDisplayName("  Scott  "), "Scott");
  assert.equal(normalizeDisplayName("Alex Morgan"), "Alex Morgan");
});

test("rejects missing, blank, oversized, and control-character names", () => {
  assert.equal(normalizeDisplayName(undefined), null);
  assert.equal(normalizeDisplayName("   "), null);
  assert.equal(normalizeDisplayName("x".repeat(81)), null);
  assert.equal(normalizeDisplayName("Scott\\nTitus"), null);
});

const test = require("node:test");
const assert = require("node:assert/strict");
const { respond } = require("../server/local-bot");

test("GANTRY Local provides help without an external provider", () => {
  const result = respond("help");
  assert.match(result, /offline assistant/i);
  assert.match(result, /calculate/i);
});

test("GANTRY Local calculates basic arithmetic", () => {
  assert.equal(respond("calculate 18 * (7 + 3)"), "18 * (7 + 3) = 180");
});

test("GANTRY Local transforms text locally", () => {
  assert.equal(respond("uppercase: gantry"), "GANTRY");
  assert.equal(respond("count words: one two three"), "Word count: 3");
});

test("GANTRY Local is honest about unsupported generative requests", () => {
  assert.match(respond("Tell me a story about Mars"), /doesn't have a language model/i);
});

test("GANTRY Local rejects oversized messages", () => {
  assert.match(respond("x".repeat(4001)), /under 4,000 characters/i);
});

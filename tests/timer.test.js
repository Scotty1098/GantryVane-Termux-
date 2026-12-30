const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

describe("timer command parsing", () => {
  it("parses chat and Hey Gantry timer requests", async () => {
    const { parseTimerCommand, parseDurationSeconds } = await import("../app/src/timer-parse.mjs");

    assert.equal(parseDurationSeconds("10 minutes"), 600);
    assert.equal(parseDurationSeconds("1 hour 5 minutes 3 seconds"), 3903);

    const simple = parseTimerCommand("Hey Gantry, set a timer for 10 minutes");
    assert.equal(simple.seconds, 600);

    const named = parseTimerCommand("set a timer named pasta for 8 minutes");
    assert.equal(named.seconds, 480);
    assert.match(named.name, /pasta/i);

    assert.equal(parseTimerCommand("hello there"), null);
  });
});

const test = require("node:test");
const assert = require("node:assert/strict");

test("voice controls describe Hey Gantry as foreground-only", async () => {
  const { getVoiceControlCopy } = await import("../shared/personal-ai-ux.mjs");
  const copy = getVoiceControlCopy();
  assert.equal(copy.wakeLabel, "Enable Hey Gantry");
  assert.equal(copy.wakeState, "off");
  assert.match(copy.wakeDescription, /foreground-only/i);
  assert.match(copy.wakeDescription, /not a background/i);
});

test("voice controls expose enabled and paused states", async () => {
  const { getVoiceControlCopy } = await import("../shared/personal-ai-ux.mjs");
  assert.equal(getVoiceControlCopy({ wakeEnabled: true }).wakeState, "foreground-listening");
  assert.equal(getVoiceControlCopy({ wakeEnabled: true, wakePaused: true }).wakeState, "paused");
  assert.equal(getVoiceControlCopy({ wakeEnabled: true }).wakeLabel, "Disable Hey Gantry");
});

test("mobile navigation uses horizontal scrolling at narrow widths", async () => {
  const { getWorkspaceNavigationMode } = await import("../shared/personal-ai-ux.mjs");
  assert.equal(getWorkspaceNavigationMode(360), "scrollable");
  assert.equal(getWorkspaceNavigationMode(700), "scrollable");
  assert.equal(getWorkspaceNavigationMode(701), "wrapped");
  assert.equal(getWorkspaceNavigationMode(Number.NaN), "wrapped");
});

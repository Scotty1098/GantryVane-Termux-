import test from "node:test";
import assert from "node:assert/strict";
import { getVoiceControlCopy, getWorkspaceNavigationMode } from "../shared/personal-ai-ux.mjs";

test("voice controls describe the foreground-only wake phrase honestly", () => {
  const copy = getVoiceControlCopy();
  assert.equal(copy.wakeLabel, "Enable Hey Gantry");
  assert.equal(copy.wakeState, "off");
  assert.match(copy.wakeDescription, /foreground-only/i);
  assert.match(copy.wakeDescription, /not a background/i);
});

test("voice controls expose enabled and paused states", () => {
  assert.equal(getVoiceControlCopy({ wakeEnabled: true }).wakeState, "foreground-listening");
  assert.equal(getVoiceControlCopy({ wakeEnabled: true, wakePaused: true }).wakeState, "paused");
  assert.equal(getVoiceControlCopy({ wakeEnabled: true }).wakeLabel, "Disable Hey Gantry");
});

test("mobile navigation uses a horizontally scrollable layout", () => {
  assert.equal(getWorkspaceNavigationMode(360), "scrollable");
  assert.equal(getWorkspaceNavigationMode(700), "scrollable");
  assert.equal(getWorkspaceNavigationMode(701), "wrapped");
  assert.equal(getWorkspaceNavigationMode(Number.NaN), "wrapped");
});

export function getVoiceControlCopy({ wakeEnabled = false, wakePaused = false } = {}) {
  return {
    pressToTalkLabel: "Press to talk",
    wakeLabel: wakeEnabled ? "Disable Hey Gantry" : "Enable Hey Gantry",
    wakeState: !wakeEnabled ? "off" : wakePaused ? "paused" : "foreground-listening",
    wakeDescription: "Experimental foreground-only wake phrase listening. It pauses when this app is hidden and is not a background or system-wide wake word."
  };
}

export function getWorkspaceNavigationMode(viewportWidth) {
  const width = Number(viewportWidth);
  if (!Number.isFinite(width) || width < 0) return "wrapped";
  return width <= 700 ? "scrollable" : "wrapped";
}

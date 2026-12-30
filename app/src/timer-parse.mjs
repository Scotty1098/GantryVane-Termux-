const UNIT_SECONDS = {
  hour: 3600,
  hours: 3600,
  hr: 3600,
  hrs: 3600,
  h: 3600,
  minute: 60,
  minutes: 60,
  min: 60,
  mins: 60,
  m: 60,
  second: 1,
  seconds: 1,
  sec: 1,
  secs: 1,
  s: 1
};

export function parseTimerCommand(raw) {
  const text = String(raw || "")
    .replace(/^\s*(?:hey\s+gantry[,:]?\s*)/i, "")
    .trim();

  if (!text) return null;

  if (!/\btimer\b/i.test(text) && !/\b(?:countdown|remind me in)\b/i.test(text)) {
    return null;
  }

  const named = text.match(/\b(?:named|called)\s+["']?([a-z0-9][\w\s-]{0,40}?)["']?(?=\s+for\b|$)/i);
  const nameFromMatch = named ? named[1].trim() : "";
  const seconds = parseDurationSeconds(text);

  if (!seconds || seconds < 1 || seconds > 24 * 3600) return null;

  return {
    name: nameFromMatch || defaultTimerName(seconds),
    seconds
  };
}

export function parseDurationSeconds(text) {
  const source = String(text || "").toLowerCase();
  let total = 0;
  const pattern = /(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)\b/g;
  let match;
  let found = false;

  while ((match = pattern.exec(source))) {
    found = true;
    total += Number(match[1]) * UNIT_SECONDS[match[2]];
  }

  if (!found) {
    const bare = source.match(/\b(?:for|in)\s+(\d+(?:\.\d+)?)\b/);
    if (bare) {
      found = true;
      total = Number(bare[1]) * 60;
    }
  }

  if (!found) return 0;
  return Math.round(total);
}

function defaultTimerName(seconds) {
  if (seconds % 3600 === 0) return (seconds / 3600) + " hour timer";
  if (seconds % 60 === 0) return (seconds / 60) + " minute timer";
  return seconds + " second timer";
}

export function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return [hrs, mins, secs].map(value => String(value).padStart(2, "0")).join(":");
}

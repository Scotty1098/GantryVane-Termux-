import { formatDuration, parseTimerCommand } from "./timer-parse.mjs";

const STORAGE_KEY = "gv_timers_v1";

function now() {
  return Date.now();
}

function uid() {
  return "t" + Math.random().toString(36).slice(2, 10);
}

async function nativePlugin(name) {
  const native = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
  if (!native) return null;
  try {
    if (name === "notifications") {
      return await import("@capacitor/local-notifications");
    }
    if (name === "haptics") {
      return await import("@capacitor/haptics");
    }
  } catch {
    return null;
  }
  return null;
}

export async function prepareTimerAlerts() {
  const notifications = await nativePlugin("notifications");
  if (!notifications) {
    return {
      background: false,
      message: "Timer alerts work in the app. Background alerts need the Android app and notification permission."
    };
  }

  try {
    const permission = await notifications.LocalNotifications.checkPermissions();
    const granted = permission.display === "granted";
    return {
      background: granted,
      message: granted
        ? "Timer alerts can notify you even if the Android app is in the background."
        : "Background timer alerts are off until you enable device notifications in Tasks & Reminders."
    };
  } catch {
    return {
      background: false,
      message: "Timer alerts work in the app. Background alerts need the Android app and notification permission."
    };
  }
}

async function playAlert(title) {
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 880;
    gain.gain.value = 0.08;
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.7);
  } catch {}

  try {
    if (navigator.vibrate) navigator.vibrate([250, 120, 250, 120, 400]);
  } catch {}

  const haptics = await nativePlugin("haptics");
  if (haptics) {
    try {
      await haptics.Haptics.vibrate({ duration: 600 });
    } catch {}
  }

  const banner = document.getElementById("gantryTimerAlert");
  if (banner) {
    banner.hidden = false;
    banner.textContent = title + " finished.";
  }
}

async function scheduleBackgroundAlert(timer) {
  const notifications = await nativePlugin("notifications");
  if (!notifications || timer.status !== "running" || !timer.endsAt) return;

  try {
    await notifications.LocalNotifications.schedule({
      notifications: [{
        id: timer.notificationId,
        title: "GANTRY timer",
        body: timer.name + " finished.",
        schedule: { at: new Date(timer.endsAt) },
        sound: undefined,
        extra: { timerId: timer.id }
      }]
    });
  } catch {}
}

async function cancelBackgroundAlert(timer) {
  const notifications = await nativePlugin("notifications");
  if (!notifications) return;
  try {
    await notifications.LocalNotifications.cancel({
      notifications: [{ id: timer.notificationId }]
    });
  } catch {}
}

export function createTimerController(options = {}) {
  const onChange = options.onChange || (() => {});
  let state = loadState();
  let ticker = null;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && Array.isArray(saved.timers)) return saved;
    } catch {}
    return {
      timers: [],
      stopwatch: { running: false, startedAt: 0, elapsed: 0, laps: [] }
    };
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    onChange(getSnapshot());
  }

  function remainingMs(timer) {
    if (timer.status === "running" && timer.endsAt) {
      return Math.max(0, timer.endsAt - now());
    }
    return Math.max(0, timer.remainingMs || 0);
  }

  function getSnapshot() {
    return {
      timers: state.timers.map(timer => ({
        ...timer,
        remainingMs: remainingMs(timer),
        display: formatDuration(Math.ceil(remainingMs(timer) / 1000))
      })),
      stopwatch: {
        ...state.stopwatch,
        elapsed: stopwatchElapsed(),
        display: formatDuration(Math.floor(stopwatchElapsed() / 1000))
      }
    };
  }

  function stopwatchElapsed() {
    if (state.stopwatch.running) {
      return state.stopwatch.elapsed + (now() - state.stopwatch.startedAt);
    }
    return state.stopwatch.elapsed;
  }

  async function finishDueTimers() {
    let changed = false;
    for (const timer of state.timers) {
      if (timer.status === "running" && remainingMs(timer) <= 0) {
        timer.status = "done";
        timer.remainingMs = 0;
        timer.endsAt = null;
        changed = true;
        await playAlert(timer.name);
      }
    }
    if (changed) save();
    else onChange(getSnapshot());
  }

  function startTicker() {
    if (ticker) return;
    ticker = setInterval(() => {
      finishDueTimers();
    }, 250);
  }

  async function addTimer({ name, hours = 0, minutes = 0, seconds = 0, autoStart = true }) {
    const durationMs = ((Number(hours) || 0) * 3600 + (Number(minutes) || 0) * 60 + (Number(seconds) || 0)) * 1000;
    if (durationMs < 1000) throw new Error("Set a timer of at least 1 second.");

    const timer = {
      id: uid(),
      notificationId: Math.floor(Math.random() * 100000) + 1,
      name: String(name || "Timer").trim().slice(0, 60) || "Timer",
      durationMs,
      remainingMs: durationMs,
      status: autoStart ? "running" : "paused",
      endsAt: autoStart ? now() + durationMs : null
    };
    state.timers.unshift(timer);
    save();
    if (autoStart) await scheduleBackgroundAlert(timer);
    startTicker();
    return timer;
  }

  async function startTimer(id) {
    const timer = state.timers.find(item => item.id === id);
    if (!timer || timer.status === "running") return;
    timer.status = "running";
    timer.endsAt = now() + (timer.remainingMs || timer.durationMs);
    save();
    await scheduleBackgroundAlert(timer);
    startTicker();
  }

  async function pauseTimer(id) {
    const timer = state.timers.find(item => item.id === id);
    if (!timer || timer.status !== "running") return;
    timer.remainingMs = remainingMs(timer);
    timer.status = "paused";
    timer.endsAt = null;
    await cancelBackgroundAlert(timer);
    save();
  }

  async function resetTimer(id) {
    const timer = state.timers.find(item => item.id === id);
    if (!timer) return;
    await cancelBackgroundAlert(timer);
    timer.status = "paused";
    timer.remainingMs = timer.durationMs;
    timer.endsAt = null;
    save();
  }

  async function deleteTimer(id) {
    const timer = state.timers.find(item => item.id === id);
    if (timer) await cancelBackgroundAlert(timer);
    state.timers = state.timers.filter(item => item.id !== id);
    save();
  }

  function startStopwatch() {
    if (state.stopwatch.running) return;
    state.stopwatch.running = true;
    state.stopwatch.startedAt = now();
    save();
    startTicker();
  }

  function pauseStopwatch() {
    if (!state.stopwatch.running) return;
    state.stopwatch.elapsed = stopwatchElapsed();
    state.stopwatch.running = false;
    save();
  }

  function resetStopwatch() {
    state.stopwatch = { running: false, startedAt: 0, elapsed: 0, laps: [] };
    save();
  }

  function lapStopwatch() {
    state.stopwatch.laps.unshift(formatDuration(Math.floor(stopwatchElapsed() / 1000)));
    save();
  }

  async function handleVoiceOrChat(text) {
    const parsed = parseTimerCommand(text);
    if (!parsed) return null;
    const timer = await addTimer({
      name: parsed.name,
      seconds: parsed.seconds,
      autoStart: true
    });
    return "Started timer “" + timer.name + "” for " + formatDuration(parsed.seconds) + ".";
  }

  startTicker();
  finishDueTimers();

  return {
    getSnapshot,
    addTimer,
    startTimer,
    pauseTimer,
    resetTimer,
    deleteTimer,
    startStopwatch,
    pauseStopwatch,
    resetStopwatch,
    lapStopwatch,
    handleVoiceOrChat
  };
}

export { parseTimerCommand, formatDuration };

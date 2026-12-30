const DEVICE_KEY = "gv_device_id";

function deviceId() {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()) + Math.random().toString(16).slice(2);
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

function scrub(value) {
  return String(value || "")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted-email]")
    .replace(/\b(?:bearer\s+)?[a-f0-9]{32,}\b/gi, "[redacted-token]")
    .slice(0, 2000);
}

export function bugMetadata() {
  const native = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
  return {
    route: location.hash || location.pathname,
    appVersion: window.GANTRY_APP_VERSION || "1.3.2",
    versionCode: window.GANTRY_VERSION_CODE || 6,
    platform: native ? "android" : "web",
    deviceId: deviceId(),
    timestamp: new Date().toISOString()
  };
}

export async function postAutoBug(payload) {
  try {
    await fetch("/api/bugs/auto", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...bugMetadata(),
        message: scrub(payload.message),
        stack: scrub(payload.stack)
      })
    });
  } catch {
    // Reporting must never throw into the app.
  }
}

export function installBugCapture() {
  if (window.__gantryBugCapture) return;
  window.__gantryBugCapture = true;

  window.addEventListener("error", event => {
    void postAutoBug({
      message: event.message || "window.onerror",
      stack: event.error && event.error.stack ? event.error.stack : ""
    });
  });

  window.addEventListener("unhandledrejection", event => {
    const reason = event.reason;
    void postAutoBug({
      message: reason && reason.message ? reason.message : String(reason || "unhandledrejection"),
      stack: reason && reason.stack ? reason.stack : ""
    });
  });

  const originalFetch = window.fetch.bind(window);
  window.fetch = async (...args) => {
    const response = await originalFetch(...args);
    try {
      const url = String(args[0] && args[0].url ? args[0].url : args[0] || "");
      if (response.status >= 500 && !url.includes("/api/bugs")) {
        void postAutoBug({
          message: "HTTP " + response.status + " from " + url.split("?")[0],
          stack: ""
        });
      }
    } catch {
      // Ignore reporter failures.
    }
    return response;
  };
}

export async function submitBugReport({ description, screenshot }) {
  const response = await fetch("/api/bugs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...bugMetadata(),
      description: scrub(description),
      screenshot: screenshot || ""
    })
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Could not send the bug report.");
  return body;
}

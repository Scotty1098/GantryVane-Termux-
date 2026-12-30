import { APP_VERSION, VERSION_CODE } from "../../shared/app-version.mjs";

function banner(text, actionLabel, onAction) {
  let node = document.getElementById("gantryUpdateBanner");
  if (!node) {
    node = document.createElement("div");
    node.id = "gantryUpdateBanner";
    node.className = "gantry-update-banner";
    document.body.prepend(node);
  }
  node.replaceChildren();
  const label = document.createElement("span");
  label.textContent = text;
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = actionLabel;
  button.addEventListener("click", onAction);
  node.append(label, button);
}

async function serverVersion() {
  const response = await fetch("/api/app/version");
  return response.json();
}

async function checkAndroidUpdate() {
  const native = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
  if (!native) return;
  const info = await serverVersion();
  const { AppUpdate, AppUpdateAvailability } = await import("@capawesome/capacitor-app-update");
  const current = await AppUpdate.getAppUpdateInfo();
  if (current.updateAvailability !== AppUpdateAvailability.UPDATE_AVAILABLE) return;
  const critical = Boolean(info.critical) || Number(info.minVersionCode || 0) > VERSION_CODE;
  if (critical) {
    await AppUpdate.performImmediateUpdate();
    return;
  }
  await AppUpdate.startFlexibleUpdate();
  banner("An update is downloading. You can keep using the app.", "Restart to update", async () => {
    await AppUpdate.completeFlexibleUpdate();
  });
}

async function checkWebUpdate() {
  const native = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
  if (native) return;
  const info = await serverVersion();
  const hash = info.buildHash || "";
  if (!hash) return;
  const previous = localStorage.getItem("gv_build_hash");
  localStorage.setItem("gv_build_hash", hash);
  if (!previous || previous === hash) return;
  banner("New version, tap to refresh.", "Refresh", () => location.reload());
  let idleTimer = setTimeout(() => location.reload(), 45000);
  const bump = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => location.reload(), 45000);
  };
  ["click", "keydown", "touchstart"].forEach(name => window.addEventListener(name, bump, { once: false }));
}

export function startUpdateChecks() {
  window.GANTRY_APP_VERSION = APP_VERSION;
  window.GANTRY_VERSION_CODE = VERSION_CODE;
  const run = () => {
    void checkAndroidUpdate().catch(() => {});
    void checkWebUpdate().catch(() => {});
  };
  run();
  document.addEventListener("resume", run);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) run();
  });
}

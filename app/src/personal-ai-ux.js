import { getVoiceControlCopy, getWorkspaceNavigationMode } from "../../shared/personal-ai-ux.mjs";

const VOICE_CONTROL_IDS = ["gantrySpeak", "gantryVoiceToggle", "gantryWakeToggle"];
let deferredInstallPrompt = null;

function isStandaloneApp() {
  return Boolean((window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone);
}

function enhanceVoiceControls(shell) {
  const chat = shell.querySelector("#gantryChatPanel");
  const heading = chat?.querySelector(".gantry-chat-heading");
  const status = shell.querySelector("#gantryVoiceStatus");
  const controls = VOICE_CONTROL_IDS.map(id => shell.querySelector("#" + id)).filter(Boolean);
  if (!heading || !status || !controls.length || shell.querySelector(".gantry-voice-toolbar")) return;

  const toolbar = document.createElement("section");
  toolbar.className = "gantry-voice-toolbar";
  toolbar.setAttribute("aria-label", "Voice assistant controls");
  const title = document.createElement("h3");
  title.textContent = "Voice assistant";
  const actions = document.createElement("div");
  actions.className = "gantry-voice-actions";
  controls.forEach(button => actions.appendChild(button));
  const description = document.createElement("p");
  description.className = "gantry-small";
  description.textContent = getVoiceControlCopy().wakeDescription;
  toolbar.append(title, actions, description);
  heading.insertAdjacentElement("afterend", toolbar);

  const speakButton = shell.querySelector("#gantrySpeak");
  if (speakButton) {
    speakButton.textContent = "🎙 Press to talk";
    speakButton.setAttribute("aria-label", "Press to talk to GANTRY");
  }
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.setAttribute("aria-atomic", "true");
  status.dataset.voiceState = "ready";

  const wakeButton = shell.querySelector("#gantryWakeToggle");
  if (wakeButton) {
    const syncWakeState = () => {
      const enabled = /disable hey gantry/i.test(wakeButton.textContent || "");
      wakeButton.setAttribute("aria-pressed", String(enabled));
      const copy = getVoiceControlCopy({ wakeEnabled: enabled, wakePaused: /paused because the app is in the background/i.test(status.textContent || "") });
      wakeButton.dataset.wakeState = copy.wakeState;
      wakeButton.setAttribute("aria-label", copy.wakeLabel + ". " + copy.wakeDescription);
    };
    syncWakeState();
    new MutationObserver(syncWakeState).observe(wakeButton, { childList: true, characterData: true, subtree: true });
  }

  new MutationObserver(() => {
    const message = (status.textContent || "").toLowerCase();
    status.dataset.voiceState = message.includes("listening") || message.includes("activated")
      ? "listening"
      : message.includes("paused") ? "paused"
      : message.includes("issue") || message.includes("required") || message.includes("not supported") ? "error"
      : "ready";
  }).observe(status, { childList: true, characterData: true, subtree: true });
}

function enhanceNavigation(shell) {
  const nav = shell.querySelector(".gantry-tabs");
  if (!nav || nav.dataset.uxEnhanced === "true") return;
  nav.dataset.uxEnhanced = "true";
  nav.setAttribute("role", "group");
  nav.setAttribute("aria-label", "Personal AI workspaces");
  const sync = () => {
    nav.querySelectorAll("[data-gantry-tab]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.classList.contains("active")));
    });
  };
  sync();
  new MutationObserver(sync).observe(nav, { subtree: true, attributes: true, attributeFilter: ["class"] });
  nav.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const buttons = [...nav.querySelectorAll("button:not([disabled])")];
    const index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    event.preventDefault();
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const next = buttons[(index + delta + buttons.length) % buttons.length];
    next.focus();
    next.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
  const applyLayout = () => {
    nav.dataset.layout = getWorkspaceNavigationMode(window.innerWidth);
  };
  applyLayout();
  window.addEventListener("resize", applyLayout, { passive: true });
}

function enhanceInstallExperience(shell) {
  if (isStandaloneApp() || (window.Capacitor?.isNativePlatform?.())) return;
  const actions = shell.querySelector(".gantry-header-actions");
  if (!actions || actions.querySelector("#gantryInstallApp")) return;
  const button = document.createElement("button");
  button.id = "gantryInstallApp";
  button.type = "button";
  button.textContent = "Install GANTRY";
  button.hidden = true;
  button.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    button.disabled = true;
    try {
      await deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      button.hidden = true;
    } finally {
      button.disabled = false;
    }
  });
  actions.appendChild(button);
  if (deferredInstallPrompt) button.hidden = false;
}

function enhance(shell) {
  if (shell.dataset.personalAiUxEnhanced === "true") return;
  shell.dataset.personalAiUxEnhanced = "true";
  enhanceVoiceControls(shell);
  enhanceNavigation(shell);
  enhanceInstallExperience(shell);
}

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  document.querySelector("#gantryInstallApp")?.removeAttribute("hidden");
});
window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  document.querySelector("#gantryInstallApp")?.setAttribute("hidden", "");
});

function scan() {
  document.querySelectorAll(".gantry-shell").forEach(enhance);
}
const observer = new MutationObserver(scan);
if (document.body) observer.observe(document.body, { childList: true, subtree: true });
scan();

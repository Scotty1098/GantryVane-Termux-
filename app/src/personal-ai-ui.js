import { createTimerController, prepareTimerAlerts } from "./timer.js";
import { bindBluetoothPanel, bluetoothPanelHtml } from "./bluetooth.js";
import { bindMakerPanels, makerPanelsHtml, handlePrinterVoiceCommand } from "./maker-tools.js";
import { isAuthFailure, redirectToSignIn } from "./session-redirect.js";

const TOKEN_KEY = "gv_session_token";

function token() {
  return localStorage.getItem(TOKEN_KEY);
}

async function api(path, options = {}) {
  const headers = {
    ...(options.headers || {}),
    Authorization: "Bearer " + token()
  };
  if (options.body && !(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  let response;
  try {
    response = await fetch(path, { ...options, headers });
  } catch {
    throw new Error("Could not reach GANTRY. Check the connection and try again.");
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = result.error || "Personal AI request failed.";
    if (isAuthFailure(response.status, message)) {
      redirectToSignIn();
      throw new Error("Please sign in again");
    }
    throw new Error(message);
  }
  return result;
}

async function loadConfig() {
  try {
    const response = await fetch("/api/config");
    const result = await response.json();
    return result;
  } catch {
    return {
      aiWorldUrl: "/world/#/world",
      aiWorldNote: "AI World and every studio tab are part of this free GANTRY Personal AI app."
    };
  }
}

async function openExternal(url) {
  const native = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
  if (native) {
    try {
      const { Browser } = await import("@capacitor/browser");
      await Browser.open({ url });
      return;
    } catch {
      window.open(url, "_system");
      return;
    }
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

function speak(text, enabled) {
  if (!enabled || !("speechSynthesis" in window) || !text) return;
  window.speechSynthesis.cancel();
  const avatar = document.querySelector("#gantryTvAvatar");
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = navigator.language || "en-US";
  utterance.onstart = () => avatar?.classList.add("speaking");
  utterance.onend = () => avatar?.classList.remove("speaking");
  utterance.onerror = () => avatar?.classList.remove("speaking");
  window.speechSynthesis.speak(utterance);
}

async function requestMicPermission() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return true;
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  stream.getTracks().forEach(track => track.stop());
  return true;
}

async function listenOnce() {
  const native = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
  if (native) {
    const { SpeechRecognition } = await import("@capacitor-community/speech-recognition");
    const permission = await SpeechRecognition.requestPermissions();
    if (permission.speechRecognition !== "granted") {
      throw new Error("Microphone permission is required for speech input.");
    }
    const result = await SpeechRecognition.start({
      language: navigator.language || "en-US",
      maxResults: 1,
      popup: false,
      partialResults: false
    });
    return (result.matches && result.matches[0]) || "";
  }

  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    throw new Error("Speech recognition is not supported in this browser. Try Chrome.");
  }

  await requestMicPermission();

  return new Promise((resolve, reject) => {
    const recognition = new Recognition();
    recognition.lang = navigator.language || "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = event => resolve(event.results[0][0].transcript);
    recognition.onerror = event => reject(new Error("Voice input issue: " + event.error));
    recognition.onend = () => {};
    recognition.start();
  });
}

export async function renderPersonalAI(app, profile = {}) {
  const aiName = profile.name || "GANTRY";
  const config = await loadConfig();

  app.innerHTML = `
    <section class="gantry-shell">
      <header class="gantry-header">
        <div>
          <h1>GANTRY</h1>
          <p>Your Personal AI Assistant · Free</p>
        </div>
        <div class="gantry-header-actions">
          <button id="enterAIWorld" type="button">Enter AI World</button>
          <button data-route="home">← Main Dashboard</button>
        </div>
      </header>

      <div class="gantry-status">
        <span class="gantry-dot"></span>
        <span id="gantryConnectionStatus">Connecting to ${aiName}...</span>
      </div>

      <nav class="gantry-tabs" aria-label="GANTRY sections">
        <button type="button" data-gantry-tab="chat" class="active">Chat</button>
        <button type="button" data-gantry-tab="tv">📺 GANTRY TV</button>
        <button type="button" data-gantry-tab="timer">Timer</button>
        <button type="button" data-gantry-tab="bluetooth">Bluetooth</button>
        <button type="button" data-gantry-tab="math">Math</button>
        <button type="button" data-gantry-tab="code">Code</button>
        <button type="button" data-gantry-tab="terminal">Terminal</button>
        <button type="button" data-gantry-tab="print">Print</button>
        <button type="button" data-gantry-tab="tools">Tools</button>
      </nav>
      <p id="gantryTimerAlert" class="gantry-timer-alert" hidden></p>

      <section class="gantry-world-command" aria-label="AI World Command Center">
        <div class="gantry-world-command-heading">
          <div>
            <h2>AI World Command Center</h2>
            <p>Give instructions to the simulation. Commands are sent to your AI World session below.</p>
          </div>
          <span id="gantryWorldLinkStatus" class="gantry-small">Connecting to AI World…</span>
        </div>
        <form id="gantryWorldCommandForm" class="gantry-world-command-form">
          <input id="gantryWorldCommandInput" maxlength="240" placeholder="Try: pause movement, resume movement, speed up, or slow down" autocomplete="off">
          <button type="submit">Send order</button>
        </form>
        <p id="gantryWorldCommandStatus" class="gantry-small" aria-live="polite">World simulation controls are ready when the preview connects.</p>
        <div class="gantry-world-preview-heading">
          <h3>Inside GANTRY AI World</h3>
          <button id="gantryWorldOpenFull" type="button">Open full AI World ↗</button>
        </div>
        <iframe id="gantryWorldPreview" title="Live GANTRY AI World simulation" src="/world/#/world?section=home3d&embedded=personal-ai" loading="lazy" allow="fullscreen; autoplay"></iframe>
        <p class="gantry-small">Simulation view · AI residents and activity are virtual and run inside AI World.</p>
      </section>

      <section id="gantryOnboarding" class="workspace-card" hidden>
        <h2>Welcome to GANTRY Personal AI</h2>
        <p>This app is free. Every signed-in user gets chat, memory, notes, files, goals, translation, and voice.</p>
        <ol>
          <li>Talk in the chat box, or press Speak to dictate.</li>
          <li>Say “Remember this: …” to save a personal memory.</li>
          <li>Use Coding, Research, Writing, or Translation modes when you want a focused reply.</li>
          <li>Turn on spoken replies if you want GANTRY to talk back.</li>
          <li>Hey Gantry is optional and only listens while this app is open.</li>
          <li>Open Timer for countdowns and a stopwatch, or say “set a timer for 10 minutes”.</li>
        </ol>
        <button id="gantryOnboardingDone" type="button">Got it</button>
      </section>

      <div class="gantry-layout">
        <aside class="gantry-sidebar">
          <h2>Command Center</h2>
          <button id="gantryOpenTimer" type="button">⏱ Timer</button>
          <button id="gantryNewChat" type="button">＋ New Conversation</button>
          <button id="gantrySpeak" type="button">🎙 Speak</button>
          <button id="gantryVoiceToggle" type="button">🔊 Voice replies: On</button>
          <button id="gantryWakeToggle" type="button">🗣 Enable Hey Gantry</button>
          <button id="gantryClear" type="button">Clear Conversation View</button>
          <button id="enterAIWorldSide" type="button">Enter AI World</button>
          <p class="gantry-small">${config.aiWorldNote || "AI World and every studio tab are part of this free GANTRY Personal AI app."}</p>

          <h3>Assistant mode</h3>
          <label class="gantry-small" for="gantryMode">Preset</label>
          <select id="gantryMode">
            <option value="default"> everyday assistant</option>
            <option value="coding">Coding</option>
            <option value="research">Research</option>
            <option value="writing">Writing</option>
            <option value="translation">Translation</option>
          </select>
          <input id="gantryLanguage" type="text" maxlength="80" placeholder="Target language, e.g. Spanish">

          <h3>Personal Systems</h3>
          <div class="gantry-panel">
            <strong>Personal Memory</strong>
            <p>Say “Remember this: …” or save a memory below.</p>
            <form id="gantryMemoryForm">
              <input id="gantryMemoryInput" maxlength="1000" placeholder="Remember this..." required>
              <button type="submit">Save memory</button>
            </form>
            <div id="gantryMemoryList" class="gantry-small">Loading memories...</div>
          </div>
          <div class="gantry-panel">
            <strong>Notes</strong>
            <form id="gantryNoteForm">
              <input id="gantryNoteTitle" maxlength="120" placeholder="Note title" required>
              <textarea id="gantryNoteBody" maxlength="8000" rows="3" placeholder="Note text" required></textarea>
              <button type="submit">Save note</button>
            </form>
            <div id="gantryNoteList" class="gantry-small">Loading notes...</div>
          </div>
          <div class="gantry-panel">
            <strong>Small files</strong>
            <input id="gantryFileInput" type="file">
            <div id="gantryFileList" class="gantry-small">Loading files...</div>
          </div>
          <div class="gantry-panel">
            <strong>Goals and progress</strong>
            <form id="gantryGoalForm">
              <input id="gantryGoalTitle" maxlength="120" placeholder="Goal title" required>
              <button type="submit">Add goal</button>
            </form>
            <div id="gantryGoalList" class="gantry-small">Loading goals...</div>
          </div>
          <div class="gantry-panel">
            <strong>Your data</strong>
            <button id="gantryExport" type="button">Export JSON</button>
            <input id="gantryImport" type="file" accept="application/json">
            <button id="gantryTranslateBtn" type="button">Translate typed message</button>
          </div>
          <div class="gantry-panel">
            <strong>Account</strong>
            <p><a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/delete-account">Delete account</a></p>
            <button id="gantryDeleteAccount" type="button">Delete my account</button>
            <button id="gantrySignOut" type="button">Sign out</button>
          </div>
        </aside>

        <main class="gantry-chat" id="gantryChatPanel">
          <div class="gantry-chat-heading">
            <h2>Talk to ${aiName}</h2>
            <p>Your private Personal AI conversation. GANTRY Personal AI is free.</p>
          </div>
          <div id="gantryMessages" class="gantry-messages"></div>
          <form id="gantryChatForm" class="gantry-input-area">
            <input id="gantryMessageInput" type="text"
              placeholder="Tell ${aiName} what you need..."
              autocomplete="off">
            <button id="gantrySendButton" type="submit">Send</button>
          </form>
          <p id="gantryChatError" class="gantry-chat-error" role="alert" hidden></p>
          <p id="gantryVoiceStatus" class="gantry-small">
            Voice input starts only when you press Speak. Hey Gantry listens only while this app is open and you have turned it on.
          </p>
        </main>

        <main class="gantry-chat gantry-tv-panel" id="gantryTvPanel" hidden>
        <div class="gantry-tv-heading"><div><span class="gantry-tv-kicker">GANTRY ENTERTAINMENT NETWORK</span><h2>GANTRY TV</h2><p>Your AI presenter is ready to talk with you.</p></div><span class="gantry-tv-online"><i></i> ONLINE</span></div>
        <section class="gantry-tv-frame" aria-label="GANTRY TV built-in screen">
          <div class="gantry-tv-world-view" id="gantryTvWorldView" hidden>
            <div class="gantry-tv-world-toolbar"><strong>GANTRY AI WORLD</strong><span>LIVE INTEGRATED VIEW</span><button type="button" id="gantryTvBackToPresenter">Back to presenter</button></div>
            <iframe id="gantryTvWorldFrame" title="GANTRY AI World displayed inside GANTRY TV" src="about:blank" allow="fullscreen; autoplay; gamepad" loading="lazy"></iframe>
          </div>
          <div id="gantryTvPresenterView">
          <div class="gantry-tv-screen-top"><span>GANTRY / LIVE</span><span>CONSOLE MODE · CONNECTED</span></div>
          <div class="gantry-tv-stage">
            <div class="gantry-tv-avatar" id="gantryTvAvatar" role="img" aria-label="Animated human-style AI presenter">
              <div class="gantry-tv-halo"></div>
              <svg viewBox="0 0 320 340" aria-hidden="true" class="gantry-tv-portrait">
                <defs><linearGradient id="tvSkin" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#f1c6a5"/><stop offset=".55" stop-color="#c88e70"/><stop offset="1" stop-color="#805344"/></linearGradient><linearGradient id="tvHair" x1="0" x2="1"><stop stop-color="#17232d"/><stop offset=".5" stop-color="#46505a"/><stop offset="1" stop-color="#111923"/></linearGradient><linearGradient id="tvJacket" x1="0" x2="1"><stop stop-color="#17394a"/><stop offset=".5" stop-color="#2d6570"/><stop offset="1" stop-color="#102b3c"/></linearGradient><radialGradient id="tvLight"><stop stop-color="#83e6e1" stop-opacity=".45"/><stop offset="1" stop-color="#83e6e1" stop-opacity="0"/></radialGradient></defs>
                <ellipse cx="160" cy="335" rx="132" ry="110" fill="url(#tvJacket)"/><path d="M83 143 Q70 38 160 35 Q255 36 239 153 L222 202 L96 202Z" fill="url(#tvHair)"/><path d="M116 202 L111 252 Q160 284 209 252 L204 199Z" fill="url(#tvSkin)"/>
                <path d="M85 132 Q82 72 126 52 Q186 20 228 76 Q248 102 235 157 L224 194 Q213 154 210 111 Q168 130 111 107 Q108 150 96 183Z" fill="url(#tvHair)"/><path d="M105 120 Q105 89 130 79 Q178 60 211 91 Q226 106 220 166 Q217 226 161 242 Q112 227 104 173Z" fill="url(#tvSkin)"/>
                <path d="M105 119 Q109 77 147 72 Q192 60 218 100 Q191 93 169 105 Q135 120 105 119Z" fill="url(#tvHair)"/><path d="M111 143 Q130 132 146 143 M177 143 Q195 132 211 143" fill="none" stroke="#49352f" stroke-width="5" stroke-linecap="round"/>
                <ellipse cx="132" cy="154" rx="8" ry="5" fill="#19232b"/><ellipse cx="192" cy="154" rx="8" ry="5" fill="#19232b"/><circle cx="134" cy="152" r="2" fill="#e8ffff"/><circle cx="194" cy="152" r="2" fill="#e8ffff"/>
                <path d="M161 154 Q151 181 161 184 Q171 186 176 180" fill="none" stroke="#986a59" stroke-width="4" stroke-linecap="round"/><path d="M139 204 Q160 212 183 202" fill="none" stroke="#75453e" stroke-width="3" stroke-linecap="round"/><path class="gantry-tv-mouth" d="M143 205 Q160 214 178 204 Q160 228 143 205Z" fill="#5d2930"/>
                <path d="M105 255 Q160 282 215 255 L245 340 H75Z" fill="url(#tvJacket)"/><path d="M145 263 L160 289 L176 263" fill="none" stroke="#80d9d7" stroke-width="3" opacity=".8"/><ellipse cx="160" cy="173" rx="135" ry="155" fill="url(#tvLight)" opacity=".3"/>
              </svg><div class="gantry-tv-nameplate"><strong>GANTRY</strong><span>AI PRESENTER</span></div>
            </div>
            <div class="gantry-tv-side-info"><span class="gantry-tv-live-dot"></span><strong>LIVE AI PRESENTER</strong><p id="gantryTvCaption" aria-live="polite">Hello. I am GANTRY. What would you like to talk about?</p><span class="gantry-tv-audio">VOICE RESPONSE READY</span></div>
          </div>
          </div><div class="gantry-tv-screen-bottom"><span>PERSONAL AI · PRIVATE SESSION</span><span id="gantryTvScreenStatus">1080P INTERFACE</span></div>
        </section>
        <form id="gantryTvForm" class="gantry-tv-controls"><input id="gantryTvInput" maxlength="4000" placeholder="Talk to your AI presenter..." autocomplete="off"><button type="submit">Talk to GANTRY ↗</button></form>
        <div class="gantry-tv-console-note"><span>◉ CONSOLE INTERFACE ONLINE</span><span>PlayStation-inspired appearance · not connected to PlayStation Network</span></div>
      </main>

      <main class="gantry-chat" id="gantryTimerPanel" hidden>
          <div class="gantry-chat-heading">
            <h2>Timer</h2>
            <p>Countdown timers, a stopwatch, and alerts. You can also say “Hey Gantry, set a timer for 10 minutes”.</p>
          </div>
          <p id="gantryTimerAlertNote" class="gantry-small">Checking alert support...</p>
          <form id="gantryTimerForm" class="gantry-timer-form">
            <input id="gantryTimerName" maxlength="60" placeholder="Timer name">
            <div class="gantry-timer-fields">
              <label>Hours <input id="gantryTimerHours" type="number" min="0" max="23" value="0"></label>
              <label>Minutes <input id="gantryTimerMinutes" type="number" min="0" max="59" value="10"></label>
              <label>Seconds <input id="gantryTimerSeconds" type="number" min="0" max="59" value="0"></label>
            </div>
            <button type="submit">Start timer</button>
          </form>
          <div id="gantryTimerList"></div>
          <section class="gantry-panel">
            <strong>Stopwatch</strong>
            <p id="gantryStopwatchDisplay" class="gantry-stopwatch">00:00:00</p>
            <div class="gantry-timer-actions">
              <button id="gantryStopwatchStart" type="button">Start</button>
              <button id="gantryStopwatchPause" type="button">Pause</button>
              <button id="gantryStopwatchLap" type="button">Lap</button>
              <button id="gantryStopwatchReset" type="button">Reset</button>
            </div>
            <div id="gantryStopwatchLaps" class="gantry-small"></div>
          </section>
        </main>
        <div id="gantryBluetoothHost" hidden></div>
        ${makerPanelsHtml()}
      </div>
    </section>
  `;

  document.querySelector("#gantryBluetoothHost").innerHTML = bluetoothPanelHtml();

  const messages = document.querySelector("#gantryMessages");
  const input = document.querySelector("#gantryMessageInput");
  const form = document.querySelector("#gantryChatForm");
  const status = document.querySelector("#gantryVoiceStatus");
  const connectionStatus = document.querySelector("#gantryConnectionStatus");
  const modeSelect = document.querySelector("#gantryMode");
  const languageInput = document.querySelector("#gantryLanguage");

  let conversationId = null;
  let sending = false;
  let voiceReplies = localStorage.getItem("gv_voice_replies") !== "off";
  let wakeEnabled = false;
  let wakeTimer = null;
  let wakeBusy = false;

  const timerController = createTimerController({
    onChange: renderTimers
  });

  function showTab(tab) {
    const chat = document.querySelector("#gantryChatPanel");
    const timer = document.querySelector("#gantryTimerPanel");
    const bluetooth = document.querySelector("#gantryBluetoothHost");
    const tools = document.querySelector(".gantry-sidebar");
    const extra = {
      math: document.querySelector("#gantryMathPanel"),
      code: document.querySelector("#gantryCodePanel"),
      terminal: document.querySelector("#gantryTermPanel"),
      print: document.querySelector("#gantryPrintPanel"),
      tv: document.querySelector("#gantryTvPanel")
    };
    document.querySelectorAll("[data-gantry-tab]").forEach(button => {
      button.classList.toggle("active", button.dataset.gantryTab === tab);
    });
    chat.hidden = tab !== "chat";
    timer.hidden = tab !== "timer";
    if (bluetooth) bluetooth.hidden = tab !== "bluetooth";
    Object.entries(extra).forEach(([name, panel]) => {
      if (panel) panel.hidden = tab !== name;
    });
    const hideTools = tab !== "chat" && tab !== "tools";
    tools.hidden = hideTools && window.matchMedia("(max-width: 650px)").matches;
    if (tab === "tools") tools.hidden = false;
    if (tab === "chat" && window.matchMedia("(max-width: 650px)").matches) tools.hidden = true;
  }

  function renderTimers(snapshot = timerController.getSnapshot()) {
    const list = document.querySelector("#gantryTimerList");
    const display = document.querySelector("#gantryStopwatchDisplay");
    const laps = document.querySelector("#gantryStopwatchLaps");
    if (!list || !display || !laps) return;

    list.replaceChildren();
    if (!snapshot.timers.length) {
      const empty = document.createElement("p");
      empty.className = "gantry-small";
      empty.textContent = "No timers yet.";
      list.appendChild(empty);
    }

    for (const timer of snapshot.timers) {
      const card = document.createElement("article");
      card.className = "gantry-panel";
      card.innerHTML = `<strong></strong><p class="gantry-stopwatch"></p><p class="gantry-small"></p>
        <div class="gantry-timer-actions">
          <button type="button" data-timer-start>Start</button>
          <button type="button" data-timer-pause>Pause</button>
          <button type="button" data-timer-reset>Reset</button>
          <button type="button" data-timer-delete>Delete</button>
        </div>`;
      card.querySelector("strong").textContent = timer.name;
      card.querySelector(".gantry-stopwatch").textContent = timer.display;
      card.querySelector(".gantry-small").textContent = timer.status;
      card.querySelector("[data-timer-start]").onclick = () => timerController.startTimer(timer.id);
      card.querySelector("[data-timer-pause]").onclick = () => timerController.pauseTimer(timer.id);
      card.querySelector("[data-timer-reset]").onclick = () => timerController.resetTimer(timer.id);
      card.querySelector("[data-timer-delete]").onclick = () => timerController.deleteTimer(timer.id);
      list.appendChild(card);
    }

    display.textContent = snapshot.stopwatch.display;
    laps.textContent = snapshot.stopwatch.laps.length
      ? "Laps: " + snapshot.stopwatch.laps.join(", ")
      : "No laps yet.";
  }

  document.querySelector("#gantryVoiceToggle").textContent =
    voiceReplies ? "🔊 Voice replies: On" : "🔇 Voice replies: Off";

  if (!localStorage.getItem("gv_onboarding_done")) {
    document.querySelector("#gantryOnboarding").hidden = false;
  }

  function addMessage(role, content, speaker) {
    const item = document.createElement("div");
    item.className = "gantry-message " + (role === "user" ? "user" : "assistant");
    const heading = document.createElement("strong");
    heading.textContent = speaker || (role === "user" ? "YOU" : aiName);
    const paragraph = document.createElement("p");
    paragraph.textContent = content;
    item.append(heading, paragraph);
    if (role !== "user") {
      const report = document.createElement("button");
      report.type = "button";
      report.textContent = "Report this reply";
      report.addEventListener("click", async () => {
        const reason = prompt("Why are you reporting this reply?");
        if (!reason) return;
        try {
          await api("/api/ai/reports", {
            method: "POST",
            body: JSON.stringify({ source: "personal-ai", reply: content, reason })
          });
          report.textContent = "Reported";
          report.disabled = true;
        } catch (error) {
          status.textContent = error.message;
        }
      });
      item.appendChild(report);
    }
    messages.appendChild(item);
    messages.scrollTop = messages.scrollHeight;
  }

  async function createConversation() {
    const result = await api("/api/personal-ai/conversations", {
      method: "POST",
      body: JSON.stringify({ title: aiName + " Conversation" })
    });
    conversationId = result.conversation?.id;
    if (!conversationId) throw new Error("The server did not return a conversation ID.");
    messages.replaceChildren();
    addMessage("assistant", "Hello. I'm " + aiName + ". Your Personal AI is connected. What would you like to work on?");
  }

  async function loadConversationHistory() {
    const result = await api("/api/personal-ai/conversations/" + conversationId + "/messages");
    messages.replaceChildren();
    if (!result.messages || result.messages.length === 0) {
      addMessage("assistant", "Hello. I'm " + aiName + ". Your Personal AI is connected. What would you like to work on?");
      return;
    }
    for (const saved of result.messages) addMessage(saved.role, saved.content);
  }

  function showChatError(message) {
    const errorBox = document.querySelector("#gantryChatError");
    status.textContent = message;
    if (errorBox) {
      errorBox.hidden = !message;
      errorBox.textContent = message || "";
    }
  }

  async function sendMessage(value) {
    if (sending) return;
    sending = true;
    if (!value) {
      sending = false;
      showChatError("Type a message, then press Send.");
      return;
    }
    showChatError("");
    if (!conversationId) {
      try {
        await createConversation();
      } catch (error) {
        sending = false;
        showChatError(error.message || "Could not start a conversation.");
        addMessage("assistant", error.message || "Could not start a conversation.");
        return;
      }
    }
    sending = true;
    const sendButton = form.querySelector("button[type='submit']");
    sendButton.disabled = true;
    addMessage("user", value);
    input.value = "";
    status.textContent = aiName + " is thinking...";

    try {
      if (/\b(ai world|gantry world)\b/i.test(value) && /\b(show|open|display|watch|bring up|put on|view)\b/i.test(value)) {
        showTab("tv");
        const worldView = document.querySelector("#gantryTvWorldView");
        const presenterView = document.querySelector("#gantryTvPresenterView");
        const worldFrame = document.querySelector("#gantryTvWorldFrame");
        if (worldView && presenterView && worldFrame) {
          presenterView.hidden = true;
          worldView.hidden = false;
          if (worldFrame.getAttribute("src") === "about:blank") worldFrame.src = "/world/#/world?section=home3d";
          document.querySelector("#gantryTvScreenStatus").textContent = "AI WORLD · IN TV";
          const reply = "Displaying GANTRY AI World on your built-in TV. You're still inside GANTRY Personal AI.";
          addMessage("assistant", reply, aiName);
          const caption = document.querySelector("#gantryTvCaption");
          if (caption) caption.textContent = reply;
          status.textContent = "AI World is playing inside GANTRY TV.";
        }
        return;
      }

      const printerReply = await handlePrinterVoiceCommand(value);
      if (printerReply) {
        addMessage("assistant", printerReply, aiName);
        speak(printerReply, voiceReplies);
        status.textContent = printerReply;
        showTab("print");
        return;
      }

      const timerReply = await timerController.handleVoiceOrChat(value);
      if (timerReply) {
        addMessage("assistant", timerReply, aiName);
        speak(timerReply, voiceReplies);
        status.textContent = timerReply;
        showTab("timer");
        return;
      }

      const result = await api(
        "/api/personal-ai/conversations/" + conversationId + "/messages",
        {
          method: "POST",
          body: JSON.stringify({
            message: value,
            mode: modeSelect.value,
            targetLanguage: languageInput.value.trim()
          })
        }
      );
      const answer = result.message || "The assistant returned no text.";
      addMessage("assistant", answer, result.aiName || aiName);
      const tvCaption = document.querySelector("#gantryTvCaption");
      if (tvCaption) tvCaption.textContent = answer;
      speak(answer, voiceReplies);
      status.textContent = result.memorySaved
        ? "Saved to personal memory. Conversation saved."
        : "Connected. Your conversation is saved.";
      if (result.memorySaved) await refreshMemories();
    } catch (error) {
      const message = error.message || "The assistant could not answer. Try again.";
      showChatError(message);
      addMessage("assistant", message);
    } finally {
      sending = false;
      sendButton.disabled = false;
      input.focus();
    }
  }

  async function refreshMemories() {
    const list = document.querySelector("#gantryMemoryList");
    const result = await api("/api/personal-ai/memories");
    list.replaceChildren();
    if (!result.memories.length) {
      list.textContent = "No saved memories yet.";
      return;
    }
    for (const memory of result.memories) {
      const row = document.createElement("p");
      row.textContent = memory.content + " ";
      const del = document.createElement("button");
      del.type = "button";
      del.textContent = "Delete";
      del.addEventListener("click", async () => {
        await api("/api/personal-ai/memories/" + memory.id, { method: "DELETE" });
        await refreshMemories();
      });
      row.appendChild(del);
      list.appendChild(row);
    }
  }

  async function refreshNotes() {
    const list = document.querySelector("#gantryNoteList");
    const result = await api("/api/personal-ai/notes");
    list.replaceChildren();
    if (!result.notes.length) {
      list.textContent = "No notes yet.";
      return;
    }
    for (const note of result.notes) {
      const row = document.createElement("p");
      row.textContent = note.title + ": " + note.body + " ";
      const del = document.createElement("button");
      del.type = "button";
      del.textContent = "Delete";
      del.addEventListener("click", async () => {
        await api("/api/personal-ai/notes/" + note.id, { method: "DELETE" });
        await refreshNotes();
      });
      row.appendChild(del);
      list.appendChild(row);
    }
  }

  async function refreshFiles() {
    const list = document.querySelector("#gantryFileList");
    const result = await api("/api/personal-ai/files");
    list.replaceChildren();
    if (!result.files.length) {
      list.textContent = "No files yet.";
      return;
    }
    for (const file of result.files) {
      const row = document.createElement("p");
      row.textContent = file.filename + " (" + file.size_bytes + " bytes) ";
      const del = document.createElement("button");
      del.type = "button";
      del.textContent = "Delete";
      del.addEventListener("click", async () => {
        await api("/api/personal-ai/files/" + file.id, { method: "DELETE" });
        await refreshFiles();
      });
      row.appendChild(del);
      list.appendChild(row);
    }
  }

  async function refreshGoals() {
    const list = document.querySelector("#gantryGoalList");
    const result = await api("/api/personal-ai/goals");
    list.replaceChildren();
    if (!result.goals.length) {
      list.textContent = "No goals yet.";
      return;
    }
    for (const goal of result.goals) {
      const wrap = document.createElement("div");
      wrap.className = "gantry-goal";
      const title = document.createElement("p");
      title.textContent = goal.title + " — " + goal.progress + "% (" + goal.status + ")";
      const bar = document.createElement("progress");
      bar.max = 100;
      bar.value = goal.progress;
      const check = document.createElement("form");
      check.innerHTML = `<input type="number" min="0" max="100" value="${goal.progress}" required>
        <input maxlength="500" placeholder="Check-in note">
        <button type="submit">Check in</button>`;
      check.addEventListener("submit", async event => {
        event.preventDefault();
        const progress = Number(check.querySelector("input[type=number]").value);
        const note = check.querySelector("input[maxlength]").value;
        await api("/api/personal-ai/goals/" + goal.id + "/checkins", {
          method: "POST",
          body: JSON.stringify({ progress, note })
        });
        await refreshGoals();
      });
      wrap.append(title, bar, check);
      list.appendChild(wrap);
    }
  }

  function stopWake() {
    wakeEnabled = false;
    wakeBusy = false;
    if (wakeTimer) clearTimeout(wakeTimer);
    wakeTimer = null;
    document.querySelector("#gantryWakeToggle").textContent = "🗣 Enable Hey Gantry";
  }

  async function wakeLoop() {
    if (!wakeEnabled || document.hidden || sending || wakeBusy) return;
    wakeBusy = true;
    status.textContent = 'Hey Gantry is listening. Say "Hey Gantry" to activate.';
    try {
      const phrase = (await listenOnce()).toLowerCase();
      if (!wakeEnabled) return;
      if (phrase.includes("hey gantry")) {
        status.textContent = "GANTRY activated. Speak your command now.";
        const command = (await listenOnce()).trim();
        if (command) await sendMessage(command);
      }
    } catch (error) {
      status.textContent = error.message;
      if (/not-allowed|permission/i.test(error.message)) stopWake();
    } finally {
      wakeBusy = false;
      if (wakeEnabled && !document.hidden) {
        wakeTimer = setTimeout(wakeLoop, 600);
      }
    }
  }

  function submitChat(event) {
    if (event) event.preventDefault();
    sendMessage(input.value.trim());
  }
  form.addEventListener("submit", submitChat);
  document.querySelector("#gantrySendButton").addEventListener("click", submitChat);
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.keyCode === 13) {
      submitChat(event);
    }
  });

  document.querySelectorAll("[data-gantry-tab]").forEach(button => {
    button.addEventListener("click", () => showTab(button.dataset.gantryTab));
  });
  document.querySelector("#gantryOpenTimer").addEventListener("click", () => showTab("timer"));

  const worldFrame = document.querySelector("#gantryWorldPreview");
  const worldStatus = document.querySelector("#gantryWorldCommandStatus");
  const worldLinkStatus = document.querySelector("#gantryWorldLinkStatus");
  const worldCommandForm = document.querySelector("#gantryWorldCommandForm");
  const worldCommandInput = document.querySelector("#gantryWorldCommandInput");

  worldFrame.addEventListener("load", () => {
    worldLinkStatus.textContent = "AI World connected";
    worldStatus.textContent = "Connected. Enter a simulation order above.";
  });
  worldFrame.addEventListener("error", () => {
    worldLinkStatus.textContent = "AI World unavailable";
    worldStatus.textContent = "The live preview could not load. Use Open full AI World to retry.";
  });

  function sendWorldOrder(order) {
    const normalized = order.toLowerCase().trim();
    let action = "";
    if (/^(pause|stop|freeze)( ai )?(world )?(movement|simulation|residents)?[.! ]*$/.test(normalized)) action = "pause";
    else if (/^(resume|start|continue)( ai )?(world )?(movement|simulation|residents)?[.! ]*$/.test(normalized)) action = "resume";
    else if (/^(speed up|faster|increase speed)[.! ]*$/.test(normalized)) action = "faster";
    else if (/^(slow down|slower|decrease speed)[.! ]*$/.test(normalized)) action = "slower";
    else {
      try {
        const printerReply = await handlePrinterVoiceCommand(order);
        if (printerReply) {
          worldStatus.textContent = printerReply;
          addMessage("assistant", printerReply, aiName);
          speak(printerReply, voiceReplies);
          return;
        }
      } catch (error) {
        worldStatus.textContent = error.message || "Printer command failed.";
        return;
      }
      worldStatus.textContent = "I can carry out printer commands (check my printer, start the print, pause the print, cancel the print) and simulation commands.";
      return;
    }
    if (!worldFrame.contentWindow) {
      worldStatus.textContent = "AI World is still loading. Try again in a moment.";
      return;
    }
    worldFrame.contentWindow.postMessage({ source: "gantry-personal-ai", type: "world-order", action }, window.location.origin);
    worldStatus.textContent = "Order sent: " + order.trim() + ". Waiting for AI World confirmation…";
  }

  worldCommandForm.addEventListener("submit", event => {
    event.preventDefault();
    const order = worldCommandInput.value.trim();
    if (!order) return;
    sendWorldOrder(order);
    worldCommandInput.value = "";
  });
  document.querySelector("#gantryWorldOpenFull").addEventListener("click", () => {
    window.location.href = "/world/#/world?section=home3d";
  });

  window.addEventListener("message", event => {
    if (event.origin !== window.location.origin || event.source !== worldFrame.contentWindow) return;
    if (event.data?.source !== "gantry-ai-world" || event.data?.type !== "world-order-result") return;
    worldStatus.textContent = event.data.message || "AI World updated.";
  });

  document.querySelector("#gantryTimerForm").addEventListener("submit", async event => {
    event.preventDefault();
    try {
      await timerController.addTimer({
        name: document.querySelector("#gantryTimerName").value,
        hours: document.querySelector("#gantryTimerHours").value,
        minutes: document.querySelector("#gantryTimerMinutes").value,
        seconds: document.querySelector("#gantryTimerSeconds").value,
        autoStart: true
      });
    } catch (error) {
      status.textContent = error.message;
    }
  });

  document.querySelector("#gantryStopwatchStart").addEventListener("click", () => timerController.startStopwatch());
  document.querySelector("#gantryStopwatchPause").addEventListener("click", () => timerController.pauseStopwatch());
  document.querySelector("#gantryStopwatchLap").addEventListener("click", () => timerController.lapStopwatch());
  document.querySelector("#gantryStopwatchReset").addEventListener("click", () => timerController.resetStopwatch());

  bindBluetoothPanel();
  await bindMakerPanels();
  prepareTimerAlerts().then(result => {
    const note = document.querySelector("#gantryTimerAlertNote");
    if (note) note.textContent = result.message;
  });
  renderTimers();
  showTab("chat");

  document.querySelector("#gantryTvBackToPresenter").addEventListener("click", () => {
    document.querySelector("#gantryTvWorldView").hidden = true;
    document.querySelector("#gantryTvPresenterView").hidden = false;
    document.querySelector("#gantryTvScreenStatus").textContent = "1080P INTERFACE";
  });

  document.querySelector("#gantryTvForm").addEventListener("submit", async event => {
    event.preventDefault();
    const tvInput = document.querySelector("#gantryTvInput");
    const message = tvInput.value.trim();
    if (!message) return;
    tvInput.value = "";
    input.value = message;
    showTab("tv");
    await sendMessage(message);
  });

  document.querySelector("#gantryNewChat").addEventListener("click", async () => {
    try {
      status.textContent = "Starting a new conversation...";
      await createConversation();
      status.textContent = "New conversation ready.";
    } catch (error) {
      status.textContent = error.message;
    }
  });

  document.querySelector("#gantryClear").addEventListener("click", async () => {
    try {
      await createConversation();
      status.textContent = "Fresh conversation ready. Previous conversations remain saved.";
    } catch (error) {
      status.textContent = error.message;
    }
  });

  document.querySelector("#gantrySpeak").addEventListener("click", async () => {
    try {
      status.textContent = "Listening... Speak now.";
      const transcript = await listenOnce();
      if (transcript) {
        input.value = transcript;
        await sendMessage(transcript);
      }
    } catch (error) {
      status.textContent = error.message;
    }
  });

  document.querySelector("#gantryVoiceToggle").addEventListener("click", () => {
    voiceReplies = !voiceReplies;
    localStorage.setItem("gv_voice_replies", voiceReplies ? "on" : "off");
    document.querySelector("#gantryVoiceToggle").textContent =
      voiceReplies ? "🔊 Voice replies: On" : "🔇 Voice replies: Off";
    if (!voiceReplies && "speechSynthesis" in window) window.speechSynthesis.cancel();
  });

  document.querySelector("#gantryWakeToggle").addEventListener("click", async () => {
    if (wakeEnabled) {
      stopWake();
      status.textContent = "Hey Gantry wake phrase disabled.";
      return;
    }
    try {
      await requestMicPermission();
      wakeEnabled = true;
      document.querySelector("#gantryWakeToggle").textContent = "⏹ Disable Hey Gantry";
      wakeLoop();
    } catch (error) {
      status.textContent = "Microphone permission is required for Hey Gantry.";
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && wakeEnabled) {
      status.textContent = "Hey Gantry paused because the app is in the background.";
    } else if (!document.hidden && wakeEnabled && !wakeBusy) {
      wakeLoop();
    }
  });

  document.querySelector("#gantryOnboardingDone").addEventListener("click", () => {
    localStorage.setItem("gv_onboarding_done", "1");
    document.querySelector("#gantryOnboarding").hidden = true;
  });

  document.querySelector("#gantryMemoryForm").addEventListener("submit", async event => {
    event.preventDefault();
    try {
      const content = document.querySelector("#gantryMemoryInput").value.trim();
      await api("/api/personal-ai/memories", {
        method: "POST",
        body: JSON.stringify({ content, category: "general" })
      });
      document.querySelector("#gantryMemoryInput").value = "";
      await refreshMemories();
      status.textContent = "Memory saved.";
    } catch (error) {
      status.textContent = error.message;
    }
  });

  document.querySelector("#gantryNoteForm").addEventListener("submit", async event => {
    event.preventDefault();
    try {
      await api("/api/personal-ai/notes", {
        method: "POST",
        body: JSON.stringify({
          title: document.querySelector("#gantryNoteTitle").value,
          body: document.querySelector("#gantryNoteBody").value
        })
      });
      event.target.reset();
      await refreshNotes();
      status.textContent = "Note saved.";
    } catch (error) {
      status.textContent = error.message;
    }
  });

  document.querySelector("#gantryFileInput").addEventListener("change", async event => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = "";
    bytes.forEach(b => { binary += String.fromCharCode(b); });
    await api("/api/personal-ai/files", {
      method: "POST",
      body: JSON.stringify({
        filename: file.name,
        mimeType: file.type || "text/plain",
        contentBase64: btoa(binary)
      })
    });
    event.target.value = "";
    await refreshFiles();
  });

  document.querySelector("#gantryGoalForm").addEventListener("submit", async event => {
    event.preventDefault();
    try {
      await api("/api/personal-ai/goals", {
        method: "POST",
        body: JSON.stringify({ title: document.querySelector("#gantryGoalTitle").value })
      });
      event.target.reset();
      await refreshGoals();
      status.textContent = "Goal saved.";
    } catch (error) {
      status.textContent = error.message;
    }
  });

  document.querySelector("#gantryExport").addEventListener("click", async () => {
    const result = await api("/api/personal-ai/export");
    const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "gantry-personal-ai-export.json";
    link.click();
    URL.revokeObjectURL(url);
  });

  document.querySelector("#gantryImport").addEventListener("change", async event => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const data = JSON.parse(await file.text());
    await api("/api/personal-ai/import", {
      method: "POST",
      body: JSON.stringify({ data })
    });
    await Promise.all([refreshMemories(), refreshNotes(), refreshGoals()]);
  });

  document.querySelector("#gantryTranslateBtn").addEventListener("click", async () => {
    try {
      const text = input.value.trim();
      const targetLanguage = languageInput.value.trim() || "Spanish";
      if (!text) throw new Error("Type the text to translate first.");
      status.textContent = "Translating...";
      const result = await api("/api/personal-ai/translate", {
        method: "POST",
        body: JSON.stringify({ text, targetLanguage })
      });
      addMessage("assistant", result.translatedText);
      speak(result.translatedText, voiceReplies);
      status.textContent = "Translation ready.";
    } catch (error) {
      status.textContent = error.message;
      addMessage("assistant", error.message);
    }
  });

  async function enterAIWorld() {
    window.location.href = "/world/#/world?section=home3d";
  }
  document.querySelector("#enterAIWorld").addEventListener("click", enterAIWorld);
  document.querySelector("#enterAIWorldSide").addEventListener("click", enterAIWorld);

  document.querySelector("#gantrySignOut").addEventListener("click", async () => {
    try { await api("/api/auth/logout", { method: "POST" }); } catch {}
    localStorage.removeItem(TOKEN_KEY);
    location.hash = "login-gantry";
  });

  document.querySelector("#gantryDeleteAccount").addEventListener("click", async () => {
    const password = prompt("Enter your password to delete this account.");
    if (!password) return;
    const confirmText = prompt("Type DELETE to confirm account deletion.");
    try {
      await api("/api/auth/delete-account", {
        method: "POST",
        body: JSON.stringify({ password, confirm: confirmText })
      });
      localStorage.removeItem(TOKEN_KEY);
      location.hash = "home";
      alert("Your account has been deleted.");
    } catch (error) {
      alert(error.message);
    }
  });

  try {
    const result = await api("/api/personal-ai/conversations");
    if (result.conversations && result.conversations.length > 0) {
      conversationId = result.conversations[0].id;
      await loadConversationHistory();
    } else {
      await createConversation();
    }
    connectionStatus.textContent = aiName + " connected";
    status.textContent = "Connected. Your conversation is saved.";
    await Promise.all([refreshMemories(), refreshNotes(), refreshFiles(), refreshGoals()]);
  } catch (error) {
    connectionStatus.textContent = "Personal AI connection issue";
    showChatError(error.message);
    addMessage("assistant", error.message);
  }
}

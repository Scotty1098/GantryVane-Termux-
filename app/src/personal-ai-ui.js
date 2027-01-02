import { createTimerController, prepareTimerAlerts } from "./timer.js";
import { bindBluetoothPanel, bluetoothPanelHtml } from "./bluetooth.js";
import { bindMakerPanels, makerPanelsHtml } from "./maker-tools.js";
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
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = navigator.language || "en-US";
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
        <button type="button" data-gantry-tab="chat" class="active">Assistant</button>
        <button type="button" data-gantry-tab="collaboration">AI Collaboration</button>
        <button type="button" data-gantry-tab="timer">Timer</button>
        <button type="button" data-gantry-tab="bluetooth">Bluetooth</button>
        <button type="button" data-gantry-tab="phone">Phone</button>
        <button type="button" data-gantry-tab="music">Music Center</button>
        <button type="button" data-gantry-tab="world">AI World</button>
        <button type="button" data-gantry-tab="tools">Tools</button>
      </nav>
      <p id="gantryTimerAlert" class="gantry-timer-alert" hidden></p>



      <section id="gantryWelcomeVideo" class="gantry-welcome-video" data-variant="0" hidden role="dialog" aria-modal="true" aria-labelledby="gantryWelcomeTitle">
        <div class="gantry-welcome-stage">
          <div class="gantry-welcome-topline"><span>GANTRY PERSONAL AI</span><span>YOUR PRIVATE AI TEAM</span></div>
          <p class="gantry-welcome-eyebrow">PERSONALIZED ACCOUNT INTRODUCTION</p>
          <h2 id="gantryWelcomeTitle">Welcome. Your AI team is here.</h2>
          <p id="gantryWelcomeCaption" class="gantry-welcome-caption" aria-live="polite">Meet your personal AI agent.</p>
          <div id="gantryWelcomeAvatars" class="gantry-welcome-avatars"><div class="gantry-welcome-avatar primary"><div class="gantry-avatar-orb">AI</div><strong>${aiName}</strong><span>Your personal agent</span></div></div>
          <div class="gantry-welcome-progress"><span id="gantryWelcomeProgress"></span></div>
          <p class="gantry-welcome-note">Voice narration uses your device’s available speech voice. You can skip or replay this introduction.</p>
          <div class="gantry-welcome-actions"><button id="gantryWelcomeReplay" type="button">Replay introduction</button><button id="gantryWelcomeSkip" type="button">Enter GANTRY</button></div>
        </div>
      </section>

      <section id="gantryOnboarding" class="workspace-card" hidden>
        <h2>Welcome to GANTRY Personal AI</h2>
        <p>Your personal workspace is ready. Start a conversation, explore your tools, and meet your assigned AI collaborators.</p>
        <ol>
          <li>Talk in the chat box, or press Speak to dictate.</li>
          <li>Say “Remember this: …” to save a personal memory.</li>
          <li>Use Coding, Research, Writing, or Translation modes for focused help.</li>
          <li>Hey Gantry is optional and only listens while this app is open.</li>
        </ol>
        <button id="gantryOnboardingDone" type="button">Got it</button>
      </section>

            <section id="gantryWorldPanel" class="gantry-world-command" hidden aria-label="AI World Command Center">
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

      <section id="gantryPhonePanel" class="gantry-service-panel" hidden aria-label="GANTRY Phone">
        <div class="gantry-world-command-heading">
          <div><h2>GANTRY Phone</h2><p>Place calls and prepare messages from your GANTRY workspace.</p></div>
          <span class="gantry-small">You confirm every call or message</span>
        </div>
        <div class="gantry-panel">
          <h3>Make a phone call</h3>
          <label for="gantryCallNumber">Phone number</label>
          <input id="gantryCallNumber" type="tel" inputmode="tel" autocomplete="tel" placeholder="+1 555 555 0123">
          <button id="gantryStartCall" type="button">Continue to call</button>
          <p id="gantryCallStatus" class="gantry-small" aria-live="polite">GANTRY will open your phone dialer. Review the number and press Call on your device.</p>
        </div>
        <div class="gantry-panel">
          <h3>Send a text</h3>
          <label for="gantryTextNumber">Phone number</label>
          <input id="gantryTextNumber" type="tel" inputmode="tel" placeholder="Recipient number">
          <label for="gantryTextMessage">Message</label>
          <textarea id="gantryTextMessage" rows="4" maxlength="1000" placeholder="Write your message"></textarea>
          <button id="gantryOpenText" type="button">Review in Messages</button>
          <p id="gantryTextStatus" class="gantry-small" aria-live="polite">GANTRY opens your device's messaging app; you press Send.</p>
        </div>
        <p class="gantry-small">Direct in-app calling, call answering and background call handling need a dedicated voice/telephony provider and additional Android integration. This version uses your phone's own dialer and messaging app.</p>
      </section>

      <section id="gantryMusicPanel" class="gantry-service-panel" hidden aria-label="GANTRY Music Center">
        <div class="gantry-world-command-heading">
          <div><h2>GANTRY Music Center</h2><p>Choose a music service to open on this device.</p></div>
          <span class="gantry-small">Service sign-in stays with the provider</span>
        </div>
        <div class="gantry-panel">
          <h3>Connected music services</h3>
          <p>Open a provider below. Playback, playlists and subscriptions are managed by that service.</p>
          <div class="gantry-service-grid">
            <button type="button" data-music-url="https://open.spotify.com/">Spotify</button>
            <button type="button" data-music-url="https://music.youtube.com/">YouTube Music</button>
            <button type="button" data-music-url="https://music.apple.com/">Apple Music</button>
            <button type="button" data-music-url="https://music.amazon.com/">Amazon Music</button>
            <button type="button" data-music-url="https://www.deezer.com/">Deezer</button>
            <button type="button" data-music-url="https://www.tidal.com/">TIDAL</button>
            <button type="button" data-music-url="https://soundcloud.com/">SoundCloud</button>
          </div>
          <p id="gantryMusicStatus" class="gantry-small" aria-live="polite">Choose a service to continue.</p>
        </div>
        <div class="gantry-panel">
          <h3>GANTRY voice control</h3>
          <p>Ask GANTRY to open Spotify, YouTube Music, Apple Music, Amazon Music, Deezer, TIDAL or SoundCloud. Playback commands inside those services require their supported integrations.</p>
        </div>
        <p class="gantry-small">This first version launches supported service websites/apps. It does not claim to control playback across providers until their official APIs and user authorization are configured.</p>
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
            <option value="jarvis" selected>JARVIS · Personal command assistant</option>
            <option value="default">Everyday assistant</option>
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
            <p>Authenticated GANTRY Personal AI · Connected AI provider when configured.</p>
            <button id="gantryNewChatTop" type="button">＋ New Conversation</button>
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

        <main class="gantry-chat gantry-collaboration" id="gantryCollaborationPanel" hidden>
          <div class="gantry-chat-heading">
            <h2>VANE · AI Collaboration</h2>
            <p>Give a task to your configured agents. VANE will combine their proposals and identify possible disagreements for your review.</p>
          </div>
          <section class="gantry-panel">
            <strong>Agent availability</strong>
            <p class="gantry-small">Provider credentials stay on the server. Use Test connection to make a live request to an assigned provider. A successful test verifies that request only; it does not guarantee future availability.</p>
            <div id="gantryCollaborationAgents" class="gantry-collab-agent-list" aria-live="polite">Loading agent registry…</div>
          </section>
          <form id="gantryCollaborationForm" class="gantry-collab-form">
            <label for="gantryCollaborationTask">What should the agents work on?</label>
            <textarea id="gantryCollaborationTask" rows="4" maxlength="4000" required placeholder="Describe the task, desired outcome, and constraints…"></textarea>
            <button id="gantryCollaborationRun" type="submit">Start agent collaboration</button>
          </form>
          <p id="gantryCollaborationStatus" class="gantry-small" aria-live="polite">Agent outputs are proposals only. No external actions are performed.</p>
          <section class="gantry-panel gantry-collab-history">
            <div class="gantry-collab-history-heading">
              <strong>Previous collaboration tasks</strong>
              <button id="gantryCollaborationRefresh" type="button">Refresh history</button>
            </div>
            <div id="gantryCollaborationHistory" class="gantry-collab-history-list" aria-live="polite">Loading saved tasks…</div>
          </section>
          <section id="gantryCollaborationResult" class="gantry-collab-result" hidden aria-live="polite">
            <h3>VANE synthesis</h3>
            <p id="gantryCollaborationConfidence" class="gantry-collab-confidence"></p>
            <div id="gantryCollaborationAnswer" class="gantry-collab-answer"></div>
            <div id="gantryCollaborationDetails"></div>
            <h3>Agent contributions</h3>
            <div id="gantryCollaborationRuns"></div>
            <form id="gantryCollaborationReviewForm" class="gantry-collab-review">
              <label for="gantryCollaborationReviewNotes">Review notes (optional)</label>
              <textarea id="gantryCollaborationReviewNotes" rows="2" maxlength="1000" placeholder="Add your review notes…"></textarea>
              <div class="gantry-timer-actions">
                <button type="submit" data-review-decision="approved">Approve result</button>
                <button type="button" id="gantryCollaborationReject">Reject result</button>
              </div>
            </form>
            <p id="gantryCollaborationReviewStatus" class="gantry-small" aria-live="polite"></p>
          </section>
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
      <section id="gantryWorkshops" class="gantry-workshops" hidden aria-label="Workshops">
        <div class="gantry-workshops-heading">
          <div>
            <h2>Workshops</h2>
            <p>Open a built-in workspace. More specialist labs can be added as their tools are ready.</p>
          </div>
          <span class="gantry-small">Build · Learn · Create</span>
        </div>
        <div class="gantry-workshop-grid">
          <button type="button" class="gantry-workshop-card" data-workshop="research">
            <span class="gantry-workshop-icon" aria-hidden="true">⌕</span>
            <strong>Research Lab</strong><small>Open Research mode in Personal AI</small>
          </button>
          <button type="button" class="gantry-workshop-card" data-workshop="code">
            <span class="gantry-workshop-icon" aria-hidden="true">⌘</span>
            <strong>Coding Lab</strong><small>Run JavaScript, Python and Lua</small>
          </button>
          <button type="button" class="gantry-workshop-card" data-workshop="math">
            <span class="gantry-workshop-icon" aria-hidden="true">∑</span>
            <strong>Math Lab</strong><small>Calculate and solve equations</small>
          </button>
          <button type="button" class="gantry-workshop-card" data-workshop="terminal">
            <span class="gantry-workshop-icon" aria-hidden="true">›_</span>
            <strong>Terminal</strong><small>Use the safe virtual shell</small>
          </button>
          <button type="button" class="gantry-workshop-card" data-workshop="print">
            <span class="gantry-workshop-icon" aria-hidden="true">▧</span>
            <strong>Maker &amp; 3D Print</strong><small>Create and review blueprints</small>
          </button>
        </div>
      </section>
      <nav class="gantry-bottom-nav" aria-label="Main workspace navigation">
        <button type="button" data-gantry-tab="workshops" aria-label="Open Workshops">
          <span aria-hidden="true">▦</span>
          <strong>Workshops</strong>
        </button>
      </nav>
    </section>
  `;

  // AI World is founder-only while the shared world is still in development.
  if (profile.role !== "founder") {
    document.querySelector("#enterAIWorld")?.remove();
    document.querySelector('[data-gantry-tab="world"]')?.remove();
    document.querySelector("#gantryWorldPanel")?.remove();
  }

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
    const world = document.querySelector("#gantryWorldPanel");
    const phone = document.querySelector("#gantryPhonePanel");
    const music = document.querySelector("#gantryMusicPanel");
    const workshops = document.querySelector("#gantryWorkshops");
    const extra = {
      collaboration: document.querySelector("#gantryCollaborationPanel"),
      math: document.querySelector("#gantryMathPanel"),
      code: document.querySelector("#gantryCodePanel"),
      terminal: document.querySelector("#gantryTermPanel"),
      print: document.querySelector("#gantryPrintPanel")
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
    if (world) world.hidden = tab !== "world";
    if (phone) phone.hidden = tab !== "phone";
    if (music) music.hidden = tab !== "music";
    if (workshops) workshops.hidden = tab !== "workshops";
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
    sending = true;
    const sendButton = form.querySelector("button[type='submit']");
    sendButton.disabled = true;
    addMessage("user", value);
    input.value = "";
    status.textContent = aiName + " is thinking...";

    try {
      if (/time travel|take me to|enter ai world/i.test(value)) {
        sessionStorage.setItem("gv_world_intent", value);
        addMessage("assistant", "Opening AI World. Aria will take you there.", aiName);
        window.location.href = "/world/#/world?section=home3d";
        return;
      }

      // Route explicit SMS requests into GANTRY Phone; the user reviews and sends.
      const smsRequest = value.match(/\b(?:text|sms|message)\s+(?:to\s+)?(\+?[0-9][0-9(). -]{5,}[0-9])\s+(?:saying|that says|:|,)?\s*(.+)$/i);
      if (smsRequest) {
        const recipient = smsRequest[1].trim();
        const draft = smsRequest[2].trim();
        if (/^[+0-9() .-]{7,24}$/.test(recipient) && draft) {
          document.querySelector("#gantryTextNumber").value = recipient;
          document.querySelector("#gantryTextMessage").value = draft;
          document.querySelector("#gantryTextStatus").textContent = "Draft prepared from your chat request. Review it and tap Review in Messages; you must press Send there.";
          const reply = "I've prepared that text in GANTRY Phone. Please review the recipient and message, then tap Review in Messages and press Send on your device.";
          addMessage("assistant", reply, aiName);
          speak(reply, voiceReplies);
          status.textContent = "Text draft ready for your review.";
          showTab("phone");
          return;
        }
      }

      const timerReply = await timerController.handleVoiceOrChat(value);
      if (timerReply) {
        addMessage("assistant", timerReply, aiName);
        speak(timerReply, voiceReplies);
        status.textContent = timerReply;
        showTab("timer");
        return;
      }

      if (!conversationId) await createConversation();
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
      const answer = result.message || "GANTRY returned no response.";
      addMessage("assistant", answer, result.aiName || aiName);
      speak(answer, voiceReplies);
      status.textContent = result.aiUnavailable
        ? "AI provider unavailable. Check the server's provider configuration."
        : "Connected. Your conversation is saved.";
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

  let collaborationTaskId = null;
  let collaborationBusy = false;

  function appendCollabText(parent, heading, value) {
    const section = document.createElement("section");
    section.className = "gantry-panel";
    const title = document.createElement("strong");
    title.textContent = heading;
    const body = document.createElement("p");
    body.textContent = Array.isArray(value) ? (value.length ? value.join("\\n") : "None reported.") : String(value || "Not provided.");
    section.append(title, body);
    parent.appendChild(section);
  }

  async function loadCollaborationAgents() {
    const host = document.querySelector("#gantryCollaborationAgents");
    try {
      const result = await api("/api/personal-ai/collaboration/agents");
      host.replaceChildren();
      result.agents.forEach(agent => {
        const item = document.createElement("div");
        item.className = "gantry-collab-agent";
        const details = document.createElement("div");
        details.className = "gantry-collab-agent-details";
        const name = document.createElement("strong");
        name.textContent = agent.name + " · " + agent.role;
        const state = document.createElement("span");
        const statusLabels = {
          configured_unverified: "Configured · connection not yet verified",
          not_configured: "Not configured · add provider credentials on the server",
          unavailable: "Unavailable · provider adapter unavailable",
          connected: "Connected · verified"
        };
        state.textContent = (agent.assigned ? "Assigned to your account" : "Not assigned") +
          " · " + (statusLabels[agent.status] || agent.status) +
          " · " + (agent.adapter || "provider adapter");
        details.append(name, state);

        const actions = document.createElement("div");
        actions.className = "gantry-collab-agent-actions";
        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "gantry-collab-agent-toggle";
        toggle.textContent = agent.assigned ? "Remove" : "Assign";
        toggle.setAttribute("aria-pressed", String(Boolean(agent.assigned)));
        toggle.setAttribute("aria-label", (agent.assigned ? "Remove " : "Assign ") + agent.name + " for this account");
        toggle.addEventListener("click", async () => {
          toggle.disabled = true;
          const previousLabel = toggle.textContent;
          toggle.textContent = "Saving…";
          try {
            await api("/api/personal-ai/collaboration/agents/" + encodeURIComponent(agent.id) + "/assignment", {
              method: "POST",
              body: JSON.stringify({ enabled: !agent.assigned })
            });
            await loadCollaborationAgents();
          } catch (error) {
            toggle.disabled = false;
            toggle.textContent = previousLabel;
            state.textContent += " · Could not save: " + error.message;
          }
        });
        actions.appendChild(toggle);

        const test = document.createElement("button");
        test.type = "button";
        test.className = "gantry-collab-agent-test";
        test.textContent = "Test connection";
        test.disabled = !agent.configured;
        test.setAttribute("aria-label", "Test " + agent.name + " provider connection");
        test.addEventListener("click", async () => {
          test.disabled = true;
          toggle.disabled = true;
          const previousLabel = test.textContent;
          test.textContent = "Testing…";
          state.textContent = agent.name + " · Sending a live connection test…";
          try {
            const checked = await api("/api/personal-ai/collaboration/agents/" + encodeURIComponent(agent.id) + "/test", {
              method: "POST",
              body: JSON.stringify({})
            });
            state.textContent = checked.status === "verified_for_this_request"
              ? agent.name + " · Live connection test passed (this request only)."
              : agent.name + " · " + (checked.message || checked.status);
            test.textContent = checked.success ? "Test passed" : "Test again";
          } catch (error) {
            state.textContent = agent.name + " · Connection test failed: " + error.message;
            test.textContent = "Retry test";
          } finally {
            test.disabled = !agent.configured;
            toggle.disabled = false;
          }
        });
        actions.appendChild(test);
        item.append(details, actions);
        host.appendChild(item);
      });
      if (!result.agents.length) host.textContent = "No valid agents are registered.";
    } catch (error) {
      host.textContent = error.message;
    }
  }

  async function loadCollaborationHistory() {
    const host = document.querySelector("#gantryCollaborationHistory");
    try {
      const result = await api("/api/personal-ai/collaboration/tasks?limit=30");
      host.replaceChildren();
      if (!result.tasks?.length) {
        host.textContent = "No saved collaboration tasks yet.";
        return;
      }
      result.tasks.forEach(task => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "gantry-collab-history-item";
        const title = document.createElement("strong");
        title.textContent = "Task #" + task.id + " · " + task.status;
        const summary = document.createElement("span");
        summary.textContent = task.task;
        const date = document.createElement("small");
        date.textContent = task.created_at ? new Date(task.created_at).toLocaleString() : "";
        button.append(title, summary, date);
        button.addEventListener("click", () => openCollaborationTask(task.id));
        host.appendChild(button);
      });
    } catch (error) {
      host.textContent = "Could not load saved tasks: " + error.message;
    }
  }

  async function openCollaborationTask(taskId) {
    const status = document.querySelector("#gantryCollaborationStatus");
    status.textContent = "Loading saved task #" + taskId + "…";
    try {
      const saved = await api("/api/personal-ai/collaboration/tasks/" + taskId);
      collaborationTaskId = saved.task.id;
      document.querySelector("#gantryCollaborationTask").value = saved.task.task;
      const reviewRequired = ["completed", "partial"].includes(saved.task.status);
      renderCollaborationResult({
        taskId: saved.task.id,
        status: saved.task.status,
        runs: saved.runs || [],
        synthesis: saved.synthesis || {},
        reviewRequired
      });
      const reviewForm = document.querySelector("#gantryCollaborationReviewForm");
      const reviewStatus = document.querySelector("#gantryCollaborationReviewStatus");
      const review = (saved.reviews || [])[0];
      if (review) {
        reviewForm.querySelectorAll("button").forEach(button => { button.disabled = true; });
        reviewStatus.textContent = "Final review already recorded: " + review.decision +
          (review.notes ? " · " + review.notes : "") + ".";
      } else {
        reviewForm.querySelectorAll("button").forEach(button => { button.disabled = false; });
        reviewStatus.textContent = reviewRequired
          ? "Human review required. Approval records your decision only; it does not authorize an external action."
          : "This task has no reviewable agent output.";
      }
      status.textContent = "Restored saved collaboration task #" + saved.task.id + ".";
      document.querySelector("#gantryCollaborationResult").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      status.textContent = "Could not open saved task: " + error.message;
    }
  }

  function renderCollaborationResult(result) {
    const host = document.querySelector("#gantryCollaborationResult");
    const synthesis = result.synthesis || {};
    host.hidden = false;
    document.querySelector("#gantryCollaborationConfidence").textContent =
      synthesis.confidence ? "Confidence: " + synthesis.confidence + " — " + (synthesis.confidenceReason || "") :
      "Synthesis method: " + (synthesis.method || "attributed fallback");
    const answer = document.querySelector("#gantryCollaborationAnswer");
    answer.replaceChildren();
    appendCollabText(answer, "VANE's proposed answer", synthesis.answer || synthesis.summary || "No synthesis answer was returned.");
    const details = document.querySelector("#gantryCollaborationDetails");
    details.replaceChildren();
    appendCollabText(details, "Agreements", synthesis.agreements || []);
    const disagreements = (synthesis.disagreements || []).map(item =>
      (item.claim || "Claim") + " — " + (Array.isArray(item.positions) ? item.positions.join(" / ") : String(item.positions || "")) +
      " · " + (item.resolution_status || "unresolved")
    );
    appendCollabText(details, "Disagreements", disagreements);
    appendCollabText(details, "Evidence gaps", synthesis.evidenceGaps || []);
    appendCollabText(details, "Potential conflict signals", (synthesis.potentialDisagreementSignals || []).map(item => item.agentName + ": " + item.signal));
    appendCollabText(details, "Provider availability", [
      ...(synthesis.unavailableAgents || []).map(name => name + " unavailable"),
      ...(synthesis.failedAgents || []).map(name => name + " failed")
    ]);
    const runsHost = document.querySelector("#gantryCollaborationRuns");
    runsHost.replaceChildren();
    (result.runs || []).forEach(run => {
      const card = document.createElement("article");
      card.className = "gantry-panel";
      const title = document.createElement("strong");
      title.textContent = run.agentName + " · " + run.status;
      const body = document.createElement("p");
      body.textContent = run.output || run.error || "No output.";
      card.append(title, body);
      runsHost.appendChild(card);
    });
    const reviewForm = document.querySelector("#gantryCollaborationReviewForm");
    reviewForm.querySelectorAll("button").forEach(button => { button.disabled = false; });
    document.querySelector("#gantryCollaborationReviewNotes").value = "";
    reviewForm.hidden = !result.reviewRequired;
    document.querySelector("#gantryCollaborationReviewStatus").textContent =
      synthesis.requiresHumanReview ? "Human review required. Approval records your decision only; it does not authorize an external action." : "";
  }

  async function submitCollaborationReview(decision) {
    if (!collaborationTaskId) return;
    const status = document.querySelector("#gantryCollaborationReviewStatus");
    try {
      const result = await api("/api/personal-ai/collaboration/tasks/" + collaborationTaskId + "/review", {
        method: "POST",
        body: JSON.stringify({
          decision,
          notes: document.querySelector("#gantryCollaborationReviewNotes").value.trim()
        })
      });
      status.textContent = "Your " + result.decision + " review was recorded. This is final for this task; no external action was performed.";
      document.querySelectorAll("#gantryCollaborationReviewForm button, #gantryCollaborationReject").forEach(button => {
        button.disabled = true;
      });
    } catch (error) {
      status.textContent = error.message;
    }
  }

  document.querySelector("#gantryCollaborationForm").addEventListener("submit", async event => {
    event.preventDefault();
    if (collaborationBusy) return;
    const task = document.querySelector("#gantryCollaborationTask").value.trim();
    if (!task) return;
    collaborationBusy = true;
    collaborationTaskId = null;
    const button = document.querySelector("#gantryCollaborationRun");
    const status = document.querySelector("#gantryCollaborationStatus");
    button.disabled = true;
    status.textContent = "Agents are working. This can take a little while…";
    document.querySelector("#gantryCollaborationResult").hidden = true;
    try {
      const result = await api("/api/personal-ai/collaboration/tasks", {
        method: "POST",
        body: JSON.stringify({ task })
      });
      collaborationTaskId = result.taskId;
      renderCollaborationResult(result);
      await loadCollaborationHistory();
      status.textContent = "Collaboration finished with status: " + result.status + ". Review the contributions below.";
    } catch (error) {
      status.textContent = error.message;
    } finally {
      collaborationBusy = false;
      button.disabled = false;
    }
  });

  document.querySelector("#gantryCollaborationReviewForm").addEventListener("submit", event => {
    event.preventDefault();
    submitCollaborationReview("approved");
  });
  document.querySelector("#gantryCollaborationReject").addEventListener("click", () => submitCollaborationReview("rejected"));
  document.querySelector("#gantryCollaborationRefresh").addEventListener("click", loadCollaborationHistory);
  loadCollaborationAgents();
  loadCollaborationHistory();
  document.querySelectorAll("[data-workshop]").forEach(button => {
    button.addEventListener("click", () => {
      const workshop = button.dataset.workshop;
      if (workshop === "research") {
        modeSelect.value = "research";
        showTab("chat");
        input.focus();
        return;
      }
      showTab(workshop);
    });
  });
  document.querySelector("#gantryOpenTimer").addEventListener("click", () => showTab("timer"));

  document.querySelector("#gantryStartCall").addEventListener("click", () => {
    const field = document.querySelector("#gantryCallNumber");
    const number = field.value.trim();
    const status = document.querySelector("#gantryCallStatus");
    if (!number || !/^[+0-9() .-]{7,24}$/.test(number)) {
      status.textContent = "Enter a valid phone number first.";
      field.focus();
      return;
    }
    status.textContent = "Opening your phone dialer. Confirm the number and press Call there.";
    window.location.href = "tel:" + number.replace(/[^+0-9]/g, "");
  });

  document.querySelector("#gantryOpenText").addEventListener("click", () => {
    const number = document.querySelector("#gantryTextNumber").value.trim();
    const message = document.querySelector("#gantryTextMessage").value.trim();
    const status = document.querySelector("#gantryTextStatus");
    if (!number || !/^[+0-9() .-]{7,24}$/.test(number)) {
      status.textContent = "Enter a valid recipient phone number.";
      return;
    }
    if (!message) {
      status.textContent = "Write a message before opening Messages.";
      return;
    }
    status.textContent = "Opening your messaging app. Review the message and press Send there.";
    window.location.href = "sms:" + number.replace(/[^+0-9]/g, "") + "?body=" + encodeURIComponent(message);
  });

  document.querySelectorAll("[data-music-url]").forEach(button => {
    button.addEventListener("click", async () => {
      const status = document.querySelector("#gantryMusicStatus");
      const url = button.dataset.musicUrl;
      status.textContent = "Opening " + button.textContent + "...";
      try {
        await openExternal(url);
        status.textContent = button.textContent + " opened. Sign in with the provider to listen.";
      } catch {
        status.textContent = "Could not open " + button.textContent + ". Try again.";
      }
    });
  });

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
      worldStatus.textContent = "I can currently carry out these orders: pause movement, resume movement, speed up, and slow down.";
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

  async function resetConversation() {
    try {
      status.textContent = "Starting a new conversation...";
      await createConversation();
      status.textContent = "New conversation ready.";
      input.focus();
    } catch (error) {
      showChatError(error.message);
    }
  }

  document.querySelector("#gantryNewChat").addEventListener("click", resetConversation);
  document.querySelector("#gantryNewChatTop").addEventListener("click", resetConversation);
  document.querySelector("#gantryClear").addEventListener("click", resetConversation);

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

  const welcomeVideo = document.querySelector("#gantryWelcomeVideo");
  const welcomeCaption = document.querySelector("#gantryWelcomeCaption");
  const welcomeAvatars = document.querySelector("#gantryWelcomeAvatars");
  const welcomeProgress = document.querySelector("#gantryWelcomeProgress");
  let welcomeTimer = null;
  let welcomeClosing = false;

  async function closeWelcomeVideo() {
    if (welcomeClosing || welcomeVideo.hidden) return;
    welcomeClosing = true;
    if (welcomeTimer) clearInterval(welcomeTimer);
    welcomeTimer = null;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    try {
      await api("/api/personal-ai/onboarding/intro-complete", { method: "POST" });
      profile.welcomeIntroSeen = true;
      localStorage.setItem("gv_welcome_video_seen_" + String(profile.userId || "account"), "1");
    } catch {
      // Keep this device from replaying during a temporary network outage.
      localStorage.setItem("gv_welcome_video_seen_" + String(profile.userId || "account"), "1");
    }
    welcomeVideo.hidden = true;
    document.querySelector("#gantryOnboarding").hidden = false;
    welcomeClosing = false;
  }

  function welcomeHash(value) {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  async function playWelcomeVideo() {
    if (welcomeTimer) clearInterval(welcomeTimer);
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    welcomeVideo.hidden = false;
    welcomeProgress.style.width = "0%";
    welcomeCaption.textContent = "Meet " + aiName + ", your personal AI agent.";
    welcomeAvatars.replaceChildren();
    const roster = [{ name: aiName, role: "Your personal AI agent", primary: true }];
    try {
      const result = await api("/api/personal-ai/collaboration/agents");
      for (const agent of (result.agents || []).filter(item => item.assigned).slice(0, 4)) {
        roster.push({ name: agent.name, role: agent.role || "AI collaborator" });
      }
    } catch { /* The personal agent introduction remains available offline. */ }

    const accountIdentity = String(profile.userId || profile.user_id || "account") + "|" + aiName;
    const rosterIdentity = roster.map(agent => agent.name + ":" + agent.role).join("|");
    const seed = welcomeHash(accountIdentity + "|" + rosterIdentity);
    const variant = seed % 6;
    welcomeVideo.dataset.variant = String(variant);
    welcomeVideo.dataset.motion = String((seed >>> 3) % 3);
    const sceneNames = ["Earthrise", "Neural constellation", "Orbital laboratory", "Deep-space horizon", "Digital garden", "Quantum observatory"];
    welcomeVideo.querySelector(".gantry-welcome-eyebrow").textContent = sceneNames[variant] + " · YOUR PERSONAL INTRODUCTION";

    const shuffledRoster = roster.slice();
    for (let index = shuffledRoster.length - 1; index > 0; index -= 1) {
      const swapIndex = (seed >>> (index % 16)) % (index + 1);
      [shuffledRoster[index], shuffledRoster[swapIndex]] = [shuffledRoster[swapIndex], shuffledRoster[index]];
    }
    shuffledRoster.forEach((agent, index) => {
      const card = document.createElement("div");
      card.className = "gantry-welcome-avatar" + (agent.primary ? " primary" : "");
      const orb = document.createElement("div");
      orb.className = "gantry-avatar-orb";
      orb.textContent = agent.name.slice(0, 2).toUpperCase();
      const name = document.createElement("strong");
      name.textContent = agent.name;
      const role = document.createElement("span");
      role.textContent = agent.role;
      card.append(orb, name, role);
      welcomeAvatars.appendChild(card);
      card.style.setProperty("--avatar-delay", (index * 120) + "ms");
    });

    const openers = [
      "Welcome, " + aiName + ". Your GANTRY workspace is your launch point for ideas, discovery, and practical progress.",
      "Your GANTRY journey begins here, " + aiName + ". Your personal assistant is ready to work alongside you.",
      aiName + ", welcome to a workspace built around your goals, your tools, and your own AI team.",
      "This is your GANTRY connection, " + aiName + ". A personal space to explore questions and turn plans into action.",
      "Welcome aboard, " + aiName + ". Your personal AI workspace brings your everyday tools and AI collaborators together.",
      aiName + ", your GANTRY experience is ready. Let's turn curiosity into useful work."
    ];
    const middle = [
      "Your assistant can help with research, writing, coding, translation, planning, notes, and memory.",
      "Ask questions, build software, translate conversations, organize projects, and keep useful notes together.",
      "From everyday questions to engineering ideas, your assistant can help you plan, create, and investigate.",
      "Use your workspace to think through problems, develop ideas, write, code, and organize your next steps.",
      "Your tools support communication, research, creation, translation, and keeping track of the things that matter.",
      "Bring your questions, projects, and plans here. Your assistant can help structure the work and move it forward."
    ];
    const teamLine = roster.length > 1
      ? "Your assigned collaborators are " + roster.slice(1).map(agent => agent.name).join(", ") + ". Their integrations must be available before they can perform live work."
      : "Your personal AI is ready. You can review available collaborators in the AI Collaboration workspace.";
    const lines = [
      openers[variant],
      middle[(variant + (seed % 5)) % middle.length],
      teamLine,
      "Your account has its own assigned AI roster. Your personal information stays scoped to your account, and important actions remain under your control.",
      "Explore GANTRY AI World whenever you're ready. Keep learning, building, and advancing ideas with your personal AI. Welcome to GANTRY."
    ];
    const totalMs = 26000;
    const started = Date.now();
    welcomeTimer = setInterval(() => {
      const pct = Math.min(100, ((Date.now() - started) / totalMs) * 100);
      welcomeProgress.style.width = pct + "%";
      if (pct >= 100) closeWelcomeVideo();
    }, 150);
    for (let index = 0; index < lines.length; index += 1) {
      welcomeCaption.textContent = lines[index];
      if ("speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance(lines[index]);
        utterance.rate = 0.96 + ((seed % 5) * 0.01);
        utterance.pitch = 0.94 + (((seed >>> 4) % 5) * 0.03);
        window.speechSynthesis.speak(utterance);
      }
      await new Promise(resolve => setTimeout(resolve, 5200));
      if (welcomeVideo.hidden) return;
    }
    closeWelcomeVideo();
  }

  document.querySelector("#gantryWelcomeSkip").addEventListener("click", closeWelcomeVideo);
  document.querySelector("#gantryWelcomeReplay").addEventListener("click", playWelcomeVideo);
  const localWelcomeSeen = localStorage.getItem("gv_welcome_video_seen_" + String(profile.userId || "account")) === "1";
  if (!profile.welcomeIntroSeen && !localWelcomeSeen) playWelcomeVideo();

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

  connectionStatus.textContent = "GANTRY Personal AI · Ready";
  status.textContent = "Ready. Send a message to connect to your configured AI provider.";
}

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
        <button type="button" data-gantry-tab="timer">Timer</button>
        <button type="button" data-gantry-tab="music">Music</button>
        <button type="button" data-gantry-tab="textnow">TextNow</button>
        <button type="button" data-gantry-tab="bluetooth">Bluetooth</button>
        <button type="button" data-gantry-tab="phone">Phone</button>
        <button type="button" data-gantry-tab="music">Music Center</button>
        <button type="button" data-gantry-tab="world">AI World</button>
        <button type="button" data-gantry-tab="tools">Tools</button>
      </nav>
      <p id="gantryTimerAlert" class="gantry-timer-alert" hidden></p>



      <section id="gantryMusicPanel" class="workspace-card" hidden aria-label="GANTRY Music">
        <h2>GANTRY Music</h2>
        <p>Choose a music service and search for a song, artist, album, or playlist. GANTRY opens the official service so playback stays under your account and its licensing rules.</p>
        <form id="gantryMusicSearchForm" class="gantry-input-area">
          <input id="gantryMusicQuery" type="search" maxlength="180" placeholder="Search songs, artists, albums, or playlists" aria-label="Music search">
          <button type="submit">Search Spotify</button>
        </form>
        <div class="gantry-panel">
          <strong>Your music library</strong>
          <p>Play audio files stored on this device. Your files stay on your device; GANTRY does not upload them.</p>
          <label for="gantryMusicFiles">Add audio files</label>
          <input id="gantryMusicFiles" type="file" accept="audio/*" multiple>
          <div id="gantryMusicPlayer" hidden>
            <p id="gantryMusicTrack" class="gantry-small" aria-live="polite">Choose a track</p>
            <audio id="gantryMusicAudio" controls preload="metadata" style="width:100%"></audio>
            <div id="gantryMusicPlaylist" class="gantry-music-playlist" aria-label="Music playlist"></div>
          </div>
          <p id="gantryMusicLibraryStatus" class="gantry-small" aria-live="polite">No local tracks loaded.</p>
        </div>
        <div class="gantry-music-services">
          <article class="gantry-panel">
            <strong>Spotify</strong>
            <p>Search Spotify and continue in its official app or website.</p>
            <button type="button" data-music-provider="spotify">Open Spotify</button>
          </article>
          <article class="gantry-panel">
            <strong>YouTube Music</strong>
            <p>Search YouTube Music and continue in its official app or website.</p>
            <button type="button" data-music-provider="youtube">Open YouTube Music</button>
          </article>
          <article class="gantry-panel">
            <strong>Apple Music</strong>
            <p>Search Apple Music and continue in its official app or website.</p>
            <button type="button" data-music-provider="apple">Open Apple Music</button>
          </article>
        </div>
        <p id="gantryMusicStatus" class="gantry-small" aria-live="polite">No music service needs to be connected to use GANTRY. Sign in with the provider when it opens.</p>
      </section>

      <section id="gantryTextNowPanel" class="workspace-card" hidden aria-label="TextNow calling and texting">
        <h2>TextNow · Free calling &amp; texting</h2>
        <p>Use TextNow as an optional second phone line. Its free plan supports calling and texting over Wi-Fi or data, subject to TextNow's availability, account rules, and supported regions.</p>
        <div class="gantry-panel">
          <strong>Connect through the official TextNow app</strong>
          <p>Install or open TextNow, create or sign in to your TextNow account, and choose your number there. GANTRY does not access your TextNow messages, calls, or account credentials.</p>
          <button id="gantryOpenTextNowApp" type="button">Get TextNow for Android</button>
          <button id="gantryOpenTextNowWeb" type="button">Open TextNow website</button>
        </div>
        <div class="gantry-panel">
          <strong>Prepare a message with GANTRY</strong>
          <p>Enter a recipient and message. GANTRY will copy the draft and open TextNow so you can review and send it there. This does not read your TextNow inbox or send messages automatically.</p>
          <form id="gantryTextNowDraftForm">
            <label for="gantryTextNowRecipient">Recipient phone number</label>
            <input id="gantryTextNowRecipient" type="tel" inputmode="tel" maxlength="32" placeholder="Enter recipient number" autocomplete="tel">
            <label for="gantryTextNowMessage">Message</label>
            <textarea id="gantryTextNowMessage" rows="4" maxlength="2000" placeholder="Write your message..." required></textarea>
            <button type="submit">Copy draft and open TextNow</button>
          </form>
          <p id="gantryTextNowDraftStatus" class="gantry-small" aria-live="polite">You review and send every message inside TextNow.</p>
        </div>
        <p class="gantry-small">TextNow is a separate service. The free plan is supported by ads; wireless data, international calling, and some features may cost extra. GANTRY currently provides message drafting and handoff, not inbox access or in-app SMS/call control.</p>
        <p class="gantry-small"><a href="https://www.textnow.com/terms" target="_blank" rel="noopener noreferrer">TextNow terms</a> · <a href="https://www.textnow.com/privacy" target="_blank" rel="noopener noreferrer">Privacy policy</a></p>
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
            <strong>Your name</strong>
            <p>Set the name you want your Personal AI to use. It is saved to your account and shared with your own assistant only.</p>
            <form id="gantryNameForm">
              <input id="gantryDisplayName" maxlength="80" autocomplete="name" placeholder="What should GANTRY call you?" required>
              <button type="submit">Save my name</button>
            </form>
            <p id="gantryNameStatus" class="gantry-small" aria-live="polite"></p>
          </div>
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

  document.querySelector("#gantryBluetoothHost").innerHTML = bluetoothPanelHtml();

  const messages = document.querySelector("#gantryMessages");
  const input = document.querySelector("#gantryMessageInput");
  const form = document.querySelector("#gantryChatForm");
  const status = document.querySelector("#gantryVoiceStatus");
  const connectionStatus = document.querySelector("#gantryConnectionStatus");
  const modeSelect = document.querySelector("#gantryMode");
  const languageInput = document.querySelector("#gantryLanguage");
  const displayNameInput = document.querySelector("#gantryDisplayName");
  displayNameInput.value = profile.displayName || "";
  document.querySelector("#gantryNameStatus").textContent = profile.displayName
    ? "Your name is saved. Your Personal AI will use it in future conversations."
    : "Your name has not been set yet.";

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
    const music = document.querySelector("#gantryMusicPanel");
    const textNow = document.querySelector("#gantryTextNowPanel");
    const bluetooth = document.querySelector("#gantryBluetoothHost");
    const tools = document.querySelector(".gantry-sidebar");
    const world = document.querySelector("#gantryWorldPanel");
    const phone = document.querySelector("#gantryPhonePanel");
    const music = document.querySelector("#gantryMusicPanel");
    const workshops = document.querySelector("#gantryWorkshops");
    const extra = {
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
    if (music) music.hidden = tab !== "music";
    if (textNow) textNow.hidden = tab !== "textnow";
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
    sending = true;
    const sendButton = form.querySelector("button[type='submit']");
    sendButton.disabled = true;
    addMessage("user", value);
    input.value = "";
    status.textContent = aiName + " is thinking...";

    try {
      if (/\\b(open|launch)\\s+textnow\\b/i.test(value)) {
        addMessage("assistant", "Opening TextNow. Sign in there to use your TextNow number.", aiName);
        showTab("textnow");
        await openExternal("https://www.textnow.com/");
        return;
      }
      const musicCommand = value.match(/^\\s*(?:hey gantry[, ]*)?(?:please\\s+)?(?:play|find|search for)\\s+(.+?)(?:\\s+on\\s+(spotify|youtube music|apple music))?\\s*$/i);
      if (musicCommand && (musicCommand[2] || /\\b(music|song|songs|artist|album|playlist)\\b/i.test(value))) {
        const requested = musicCommand[1].replace(/\\s+on\\s+(spotify|youtube music|apple music)\\s*$/i, "").trim();
        const providerText = (musicCommand[2] || "spotify").toLowerCase();
        const provider = providerText === "youtube music" ? "youtube" : providerText === "apple music" ? "apple" : "spotify";
        document.querySelector("#gantryMusicQuery").value = requested;
        const providerName = provider === "youtube" ? "YouTube Music" : provider === "apple" ? "Apple Music" : "Spotify";
        addMessage("assistant", "Opening " + providerName + " for " + requested + ". Playback and sign-in are handled by the music service.", aiName);
        showTab("music");
        await openMusicProvider(provider);
        return;
      }

      if (/time travel|take me to|enter ai world/i.test(value)) {
        sessionStorage.setItem("gv_world_intent", value);
        addMessage("assistant", "Opening AI World. Aria will take you there.", aiName);
        window.location.href = "/world/#/world?section=home3d";
        return;
      }

      // Route explicit SMS requests with a phone number into the Phone workspace.
      // The user still reviews the draft and presses Send in their messaging app.
      const smsRequest = value.match(/\\b(?:text|sms|message)\\s+(?:to\\s+)?(\\+?[0-9][0-9(). -]{5,}[0-9])\\s+(?:saying|that says|:|,)?\\s*(.+)$/i);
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

  function musicUrl(provider, query) {
    const term = encodeURIComponent(String(query || "").trim());
    const urls = {
      spotify: "https://open.spotify.com/search/" + term,
      youtube: "https://music.youtube.com/search?q=" + term,
      apple: "https://music.apple.com/us/search?term=" + term
    };
    return urls[provider] || "";
  }

  async function openMusicProvider(provider) {
    const query = document.querySelector("#gantryMusicQuery").value.trim();
    const status = document.querySelector("#gantryMusicStatus");
    const url = musicUrl(provider, query);
    if (!url) return;
    const names = { spotify: "Spotify", youtube: "YouTube Music", apple: "Apple Music" };
    status.textContent = "Opening " + names[provider] + ". Sign in there if prompted.";
    await openExternal(url);
  }

  document.querySelector("#gantryOpenTextNowApp").addEventListener("click", () => {
    openExternal("https://play.google.com/store/apps/details?id=com.enflick.android.TextNow");
  });
  document.querySelector("#gantryOpenTextNowWeb").addEventListener("click", () => {
    openExternal("https://www.textnow.com/");
  });

  document.querySelector("#gantryTextNowDraftForm").addEventListener("submit", async event => {
    event.preventDefault();
    const recipient = document.querySelector("#gantryTextNowRecipient").value.trim();
    const message = document.querySelector("#gantryTextNowMessage").value.trim();
    const draftStatus = document.querySelector("#gantryTextNowDraftStatus");
    if (!message) {
      draftStatus.textContent = "Write a message before continuing.";
      return;
    }
    const draft = (recipient ? "To: " + recipient + "\\n" : "") + message;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(draft);
        draftStatus.textContent = "Draft copied. TextNow is opening; review the recipient and message there before sending.";
      } else {
        const helper = document.createElement("textarea");
        helper.value = draft;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        const copied = document.execCommand("copy");
        helper.remove();
        if (!copied) throw new Error("Clipboard access is unavailable. Copy the draft manually.");
        draftStatus.textContent = "Draft copied. TextNow is opening; review the recipient and message there before sending.";
      }
      await openExternal("https://www.textnow.com/");
    } catch (error) {
      draftStatus.textContent = error.message || "Could not copy the draft. Please copy it manually.";
    }
  });

  const musicFilesInput = document.querySelector("#gantryMusicFiles");
  const musicAudio = document.querySelector("#gantryMusicAudio");
  const musicPlayer = document.querySelector("#gantryMusicPlayer");
  const musicTrackLabel = document.querySelector("#gantryMusicTrack");
  const musicPlaylist = document.querySelector("#gantryMusicPlaylist");
  const musicLibraryStatus = document.querySelector("#gantryMusicLibraryStatus");
  let localMusicTracks = [];
  let activeMusicIndex = -1;

  function playLocalTrack(index) {
    const track = localMusicTracks[index];
    if (!track) return;
    activeMusicIndex = index;
    musicAudio.src = track.url;
    musicTrackLabel.textContent = track.name;
    musicPlayer.hidden = false;
    musicPlaylist.querySelectorAll("button").forEach((button, i) => {
      button.classList.toggle("active", i === index);
      button.setAttribute("aria-current", i === index ? "true" : "false");
    });
    musicAudio.play().catch(() => {
      musicLibraryStatus.textContent = "Press Play to start this track.";
    });
  }

  musicFilesInput.addEventListener("change", () => {
    localMusicTracks.forEach(track => URL.revokeObjectURL(track.url));
    localMusicTracks = Array.from(musicFilesInput.files || [])
      .filter(file => file.type.startsWith("audio/"))
      .map(file => ({ name: file.name, url: URL.createObjectURL(file) }));
    musicPlaylist.replaceChildren();
    localMusicTracks.forEach((track, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = track.name;
      button.addEventListener("click", () => playLocalTrack(index));
      musicPlaylist.appendChild(button);
    });
    musicLibraryStatus.textContent = localMusicTracks.length
      ? localMusicTracks.length + " track(s) ready on this device."
      : "No supported audio files selected.";
    if (localMusicTracks.length) playLocalTrack(0);
    else musicPlayer.hidden = true;
  });

  musicAudio.addEventListener("ended", () => {
    if (activeMusicIndex + 1 < localMusicTracks.length) playLocalTrack(activeMusicIndex + 1);
  });

  document.querySelector("#gantryMusicSearchForm").addEventListener("submit", event => {
    event.preventDefault();
    const query = document.querySelector("#gantryMusicQuery").value.trim();
    if (!query) {
      document.querySelector("#gantryMusicStatus").textContent = "Enter a song, artist, album, or playlist first.";
      return;
    }
    openMusicProvider("spotify");
  });

  document.querySelectorAll("[data-music-provider]").forEach(button => {
    button.addEventListener("click", () => openMusicProvider(button.dataset.musicProvider));
  });

  document.querySelectorAll("[data-gantry-tab]").forEach(button => {
    button.addEventListener("click", () => showTab(button.dataset.gantryTab));
  });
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

  document.querySelector("#gantryOnboardingDone").addEventListener("click", () => {
    localStorage.setItem("gv_onboarding_done", "1");
    document.querySelector("#gantryOnboarding").hidden = true;
  });

  document.querySelector("#gantryNameForm").addEventListener("submit", async event => {
    event.preventDefault();
    const name = displayNameInput.value.trim();
    const nameStatus = document.querySelector("#gantryNameStatus");
    try {
      const result = await api("/api/personal-ai/me/name", {
        method: "PUT",
        body: JSON.stringify({ displayName: name })
      });
      displayNameInput.value = result.displayName;
      nameStatus.textContent = "Saved. Your Personal AI will remember to call you " + result.displayName + ".";
    } catch (error) {
      nameStatus.textContent = error.message;
    }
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

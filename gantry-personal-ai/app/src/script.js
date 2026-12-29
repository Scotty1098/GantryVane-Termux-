const API = "/api";
const TOKEN_KEY = "gantry_personal_ai_token";
const app = document.getElementById("app");

let conversationId = null;
let aiName = "Sol-A6B1";
let sending = false;
let voiceEnabled = true;
let handsFreeEnabled = false;
let handsFreeRecognition = null;
let handsFreeSpeaking = false;
let wakePhraseEnabled = false;
let wakePhraseRecognition = null;
let wakePhraseTriggered = false;
let wakeCommandRecognition = null;
let wakeCommandsPaused = false;

function token() {
  return localStorage.getItem(TOKEN_KEY);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function api(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };

  if (token()) headers.Authorization = `Bearer ${token()}`;

  const response = await fetch(API + path, { ...options, headers });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

function showLogin(message = "") {
  app.innerHTML = `
    <header class="brand">
      <div class="brand-mark">G</div>
      <h1>GANTRY</h1>
      <p>Personal Artificial Intelligence</p>
    </header>
    <section class="panel">
      <h2>Welcome back</h2>
      <p class="muted">Sign in to connect with your personal AI assistant.</p>
      <form id="login-form">
        <label class="field">
          <span>Email address</span>
          <input id="email" type="email" autocomplete="username" required>
        </label>
        <label class="field">
          <span>Password</span>
          <input id="password" type="password" autocomplete="current-password" required>
        </label>
        <button class="primary" id="login-button" type="submit">Sign in</button>
        <div class="status" id="login-status" role="status">${message}</div>
      </form>
    </section>`;

  document.getElementById("login-form").addEventListener("submit", login);
}

async function login(event) {
  event.preventDefault();
  const button = document.getElementById("login-button");
  const status = document.getElementById("login-status");
  button.disabled = true;
  status.textContent = "Signing in...";

  try {
    const result = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("password").value
      })
    });

    if (!result.token) throw new Error("No session was returned.");
    localStorage.setItem(TOKEN_KEY, result.token);
    await loadDashboard();
  } catch (error) {
    status.textContent = error.message;
    button.disabled = false;
  }
}

function roadmap() {
  const items = [
    ["Voice & Communication", "Hey Gantry, speech recognition, spoken responses, multilingual translation."],
    ["Personal Memory", "Private saved memories, recall, preferences, and conversation history."],
    ["Education Academy", "Personalized teaching, tutoring, training, assignments, and progress."],
    ["Psychology Intelligence", "Evidence-based learning, communication, motivation, and emotional intelligence."],
    ["Health & Wellness", "Opt-in health records, activity, sleep, nutrition, and wellness insights."],
    ["Medical Records Connection", "Supported provider connections, including Renown MyChart where available."],
    ["Emergency Assistance", "Emergency guidance, emergency contacts, and supported phone dialer integration."],
    ["Device Connections", "Phone features, notifications, and supported smart-device integrations."],
    ["Files & Research", "Personal files, notes, project information, and research assistance."],
    ["Progress Center", "Personal goals, skill development, coaching, and progress tracking."],
    ["Security & Privacy", "Account protection, permissions, consent, and private personal data."],
    ["Gantry Telepathy", "Founder-only Level 5 research into supported EEG and brain-computer interfaces."]
  ];

  return items.map(([name, description]) => `
    <article class="roadmap-item">
      <strong>${name}</strong>
      <p class="muted">${description}</p>
      <span class="roadmap-status">Planned / in development</span>
    </article>
  `).join("");
}

function renderDashboard() {
  app.innerHTML = `
    <header class="dashboard-header">
      <div>
        <div class="muted">GANTRY PERSONAL AI</div>
        <h2>Command Center</h2>
      </div>
      <button class="secondary" id="logout-button">Sign out</button>
    </header>

    <section class="assistant-card">
      <div class="assistant-orb"></div>
      <div class="muted">YOUR ASSIGNED PERSONAL AI</div>
      <h2 id="assistant-name"></h2>
      <p class="muted">Your guide, trainer, research assistant, and personal AI.</p>
      <div class="status" id="connection-status">Connecting...</div>
    </section>

    <section class="panel" style="margin-top:18px">
      <div class="dashboard-header">
        <h2>Talk to GANTRY</h2>
        <button class="secondary" id="new-chat">＋ New chat</button>
      </div>
      <div id="messages" class="gantry-messages"
        style="height:310px;overflow-y:auto;padding:8px"></div>
      <form id="chat-form" style="display:flex;gap:8px;margin-top:14px">
        <input id="message-input" aria-label="Your message"
          placeholder="Talk to your Personal AI..." required
          style="min-width:0;flex:1;padding:13px;border-radius:10px;
          color:white;background:#071523;border:1px solid #31506c">
        <button class="primary" style="width:auto;padding:12px 16px">Send</button>
      </form>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="secondary" id="microphone-button">🎙 Speak</button>
          <button class="secondary" id="hands-free-button">🎧 Start Hands-Free</button>
            <button class="secondary" id="wake-phrase-button">🗣 Enable Hey Gantry</button>
        <button class="secondary" id="voice-toggle">🔊 Voice replies: On</button>
      </div>
      <p class="status" id="chat-status" aria-live="polite">
        Your private conversation is ready.
      </p>
    </section>

    <section class="panel" style="margin-top:18px">
      <h2>Personal Systems</h2>
      <p class="muted">Your private assistant services and development areas.</p>
      <div class="system-grid">
        <div class="system-item">🧠 Personal Memory</div>
        <div class="system-item">🎓 Education Academy</div>
        <div class="system-item">❤️ Health & Wellness</div>
        <div class="system-item">📱 Device Connections</div>
        <div class="system-item">🔬 Research & Learning</div>
        <div class="system-item">🛡️ Security & Privacy</div>
      </div>
    </section>

    <section class="panel" style="margin-top:18px">
      <h2>Personal AI Development Roadmap</h2>
      <p class="muted">Our planned capabilities and ongoing development areas.</p>
      <div class="roadmap-list">${roadmap()}</div>
    </section>

    <p class="muted" style="text-align:center;padding:20px">
      GANTRY Personal AI is a separate product from GantryVane AI World.
    </p>
  `;

  document.getElementById("assistant-name").textContent = aiName;
  document.getElementById("logout-button").onclick = logout;
  document.getElementById("new-chat").onclick = createConversation;
  document.getElementById("chat-form").onsubmit = sendMessage;
  document.getElementById("microphone-button").onclick = listen;
  document.getElementById("hands-free-button").onclick = toggleHandsFree;
  document.getElementById("wake-phrase-button").onclick = toggleWakePhrase;
  document.getElementById("voice-toggle").onclick = toggleVoice;
}

function addMessage(role, content, speaker) {
  const messages = document.getElementById("messages");
  const item = document.createElement("div");
  item.style.cssText = "padding:12px;margin:8px 0;border-radius:12px;" +
    (role === "user"
      ? "background:#123b5b;margin-left:28px"
      : "background:#10243a;margin-right:20px");

  const heading = document.createElement("strong");
  heading.textContent = speaker || (role === "user" ? "YOU" : aiName);
  const paragraph = document.createElement("p");
  paragraph.style.whiteSpace = "pre-wrap";
  paragraph.textContent = content;
  item.append(heading, paragraph);
  messages.appendChild(item);
  messages.scrollTop = messages.scrollHeight;
}

async function createConversation() {
  const status = document.getElementById("chat-status");
  status.textContent = "Starting a new conversation...";

  try {
    const result = await api("/personal-ai/conversations", {
      method: "POST",
      body: JSON.stringify({ title: aiName + " Conversation" })
    });

    conversationId = result.conversation?.id;
    if (!conversationId) throw new Error("No conversation ID returned.");

    document.getElementById("messages").replaceChildren();
    addMessage("assistant",
      `Hello! I'm ${aiName}. Your Personal AI is ready. What would you like to work on?`);
    status.textContent = "New conversation ready.";
  } catch (error) {
    status.textContent = error.message;
  }
}

async function loadConversation() {
  const result = await api("/personal-ai/conversations");
  const conversations = result.conversations || [];

  if (!conversations.length) {
    await createConversation();
    return;
  }

  conversationId = conversations[0].id;
  const history = await api(
    `/personal-ai/conversations/${conversationId}/messages`
  );

  document.getElementById("messages").replaceChildren();
  for (const message of history.messages || []) {
    addMessage(message.role, message.content);
  }
}

async function sendMessage(event) {
  event.preventDefault();
  const input = document.getElementById("message-input");
  const status = document.getElementById("chat-status");
  const value = input.value.trim();

  if (!value || sending || !conversationId) return;

  sending = true;
  const button = document.querySelector("#chat-form button");
  button.disabled = true;
  input.value = "";
  addMessage("user", value);
  status.textContent = aiName + " is thinking...";

  try {
    const result = await api(
      `/personal-ai/conversations/${conversationId}/messages`,
      {
        method: "POST",
        body: JSON.stringify({ message: value })
      }
    );

    const answer = result.message || "No response text returned.";
    addMessage("assistant", answer, result.aiName || aiName);
    status.textContent = "Response received. Conversation saved.";

    if (voiceEnabled && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const spoken = new SpeechSynthesisUtterance(answer);
      spoken.lang = navigator.language || "en-US";
      handsFreeSpeaking = handsFreeEnabled || wakePhraseEnabled;
      spoken.onend = () => {
        handsFreeSpeaking = false;
        resumeHandsFreeListening();
        resumeWakePhraseListening();
      };
      spoken.onerror = () => {
        handsFreeSpeaking = false;
        resumeHandsFreeListening();
        resumeWakePhraseListening();
      };
      window.speechSynthesis.speak(spoken);
    }
  } catch (error) {
    addMessage("assistant", error.message);
    status.textContent = "Message could not be sent.";
  } finally {
    sending = false;
    button.disabled = false;
    input.focus();
    if (handsFreeEnabled && !handsFreeSpeaking) {
      resumeHandsFreeListening();
    }
    if (wakePhraseEnabled) {
      resumeWakePhraseListening();
    }
  }
}

function listen() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const status = document.getElementById("chat-status");

  if (!Recognition) {
    status.textContent = "Speech recognition is unavailable in this browser.";
    return;
  }

  const recognition = new Recognition();
  recognition.lang = navigator.language || "en-US";
  recognition.continuous = false;
  recognition.interimResults = false;
  status.textContent = "Listening. Speak now.";

  recognition.onresult = event => {
    document.getElementById("message-input").value =
      event.results[0][0].transcript;
    document.getElementById("chat-form").requestSubmit();
  };
  recognition.onerror = event => {
    status.textContent = "Microphone issue: " + event.error;
  };

  try {
    recognition.start();
  } catch (error) {
    status.textContent = error.message;
  }
}


function toggleWakePhrase() {
  wakePhraseEnabled = !wakePhraseEnabled;
  const button = document.getElementById("wake-phrase-button");

  if (!wakePhraseEnabled) {
    if (wakePhraseRecognition) wakePhraseRecognition.stop();
    if (wakeCommandRecognition) wakeCommandRecognition.stop();
    wakePhraseRecognition = null;
    wakeCommandRecognition = null;
    button.textContent = "🗣 Enable Hey Gantry";
    document.getElementById("chat-status").textContent = "Hey Gantry wake phrase disabled.";
    return;
  }

  if (handsFreeEnabled) toggleHandsFree();

  button.textContent = "⏹ Disable Hey Gantry";
  startWakePhraseListening();
}

function startWakePhraseListening() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!wakePhraseEnabled || sending || handsFreeEnabled ||
      handsFreeSpeaking || wakePhraseRecognition || wakeCommandRecognition) return;

  if (!Recognition) {
    wakePhraseEnabled = false;
    document.getElementById("wake-phrase-button").textContent = "🗣 Enable Hey Gantry";
    document.getElementById("chat-status").textContent = "Speech recognition unavailable.";
    return;
  }

  const recognition = new Recognition();
  wakePhraseRecognition = recognition;
  recognition.lang = navigator.language || "en-US";
  recognition.continuous = false;
  recognition.interimResults = false;

  document.getElementById("chat-status").textContent =
    'Hey Gantry is listening. Say "Hey Gantry" to activate.';

  recognition.onresult = event => {
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const phrase = event.results[i][0].transcript.toLowerCase();
      if (phrase.includes("hey gantry")) {
        wakePhraseTriggered = true;
        recognition.stop();
        return;
      }
    }
  };

  recognition.onerror = event => {
    document.getElementById("chat-status").textContent =
      "Wake phrase microphone issue: " + event.error;

    if (["not-allowed", "service-not-allowed", "audio-capture"].includes(event.error)) {
      wakePhraseEnabled = false;
      document.getElementById("wake-phrase-button").textContent = "🗣 Enable Hey Gantry";
    }
  };

  recognition.onend = () => {
    if (wakePhraseRecognition === recognition) wakePhraseRecognition = null;
    if (!wakePhraseEnabled) return;

    if (wakePhraseTriggered) {
      wakePhraseTriggered = false;
      listenForWakeCommand();
    } else {
      resumeWakePhraseListening();
    }
  };

  try {
    recognition.start();
  } catch (error) {
    wakePhraseRecognition = null;
    document.getElementById("chat-status").textContent = error.message;
  }
}

function listenForWakeCommand() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!wakePhraseEnabled || !Recognition) return;

  const recognition = new Recognition();
  wakeCommandRecognition = recognition;
  recognition.lang = navigator.language || "en-US";
  recognition.continuous = false;
  recognition.interimResults = false;

  document.getElementById("chat-status").textContent =
    "GANTRY activated. Speak your command now.";

  recognition.onresult = event => {
    const command = event.results[0][0].transcript.trim();
    if (command && wakePhraseEnabled) {
      const normalized = command.toLowerCase().replace(/[.,!?]/g, "").trim();

      if (normalized.includes("pause listening")) {
        wakeCommandsPaused = true;
        document.getElementById("chat-status").textContent =
          "Wake phrase on standby. Say Hey Gantry, resume listening to reactivate commands.";
        return;
      }

      if (normalized.includes("resume listening")) {
        wakeCommandsPaused = false;
        document.getElementById("chat-status").textContent =
          "Hey Gantry listening is active again.";
        return;
      }

      if (normalized.includes("mute voice replies") ||
          normalized.includes("mute voice controls") ||
          normalized.includes("mute voice") ||
          normalized.includes("turn voice replies off") ||
          normalized.includes("turn voice controls off") ||
          normalized.includes("voice replies off")) {
        if (voiceEnabled) toggleVoice();
        document.getElementById("chat-status").textContent =
          "Voice replies are off.";
        return;
      }

      if (normalized.includes("turn voice replies on") ||
          normalized.includes("turn voice controls on") ||
          normalized.includes("turn voice on") ||
          normalized.includes("unmute voice replies") ||
          normalized.includes("unmute voice controls") ||
          normalized.includes("unmute voice") ||
          normalized.includes("voice controls on") ||
          normalized.includes("voice replies on")) {
        if (!voiceEnabled) toggleVoice();
        document.getElementById("chat-status").textContent =
          "Voice replies are on.";
        return;
      }

      if (wakeCommandsPaused) {
        document.getElementById("chat-status").textContent =
          "Listening is paused. Say Hey Gantry, resume listening.";
        return;
      }

      document.getElementById("message-input").value = command;
      document.getElementById("chat-form").requestSubmit();
    }
  };

  recognition.onerror = event => {
    document.getElementById("chat-status").textContent =
      "Command microphone issue: " + event.error;

    if (["not-allowed", "service-not-allowed", "audio-capture"].includes(event.error)) {
      wakePhraseEnabled = false;
      document.getElementById("wake-phrase-button").textContent = "🗣 Enable Hey Gantry";
    }
  };

  recognition.onend = () => {
    if (wakeCommandRecognition === recognition) wakeCommandRecognition = null;
    if (wakePhraseEnabled && !sending) resumeWakePhraseListening();
  };

  try {
    recognition.start();
  } catch (error) {
    wakeCommandRecognition = null;
    document.getElementById("chat-status").textContent = error.message;
  }
}

function resumeWakePhraseListening() {
  if (!wakePhraseEnabled || sending || handsFreeSpeaking ||
      wakePhraseRecognition || wakeCommandRecognition) return;

  setTimeout(startWakePhraseListening, 800);
}

function toggleHandsFree() {
  handsFreeEnabled = !handsFreeEnabled;
  const button = document.getElementById('hands-free-button');
  if (!handsFreeEnabled) {
    if (handsFreeRecognition) handsFreeRecognition.stop();
    handsFreeRecognition = null;
    button.textContent = '🎧 Start Hands-Free';
    document.getElementById('chat-status').textContent = 'Hands-free conversation stopped.';
    return;
  }
  button.textContent = '⏹ Stop Hands-Free';
  startHandsFreeListening();
}

function startHandsFreeListening() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!handsFreeEnabled || sending || handsFreeSpeaking || handsFreeRecognition) return;
  if (!Recognition) {
    handsFreeEnabled = false;
    document.getElementById('hands-free-button').textContent = '🎧 Start Hands-Free';
    document.getElementById('chat-status').textContent = 'Speech recognition unavailable.';
    return;
  }
  const recognition = new Recognition();
  handsFreeRecognition = recognition;
  recognition.lang = navigator.language || 'en-US';
  recognition.continuous = false;
  recognition.interimResults = false;
  document.getElementById('chat-status').textContent = 'Hands-free mode: listening. Speak now.';
  recognition.onresult = event => {
    const transcript = event.results[0][0].transcript.trim();
    if (transcript && handsFreeEnabled) {
      document.getElementById('message-input').value = transcript;
      document.getElementById('chat-form').requestSubmit();
    }
  };
  recognition.onerror = event => {
    const status = document.getElementById('chat-status');
    status.textContent = 'Microphone issue: ' + event.error;

    if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(event.error)) {
      handsFreeEnabled = false;
      document.getElementById('hands-free-button').textContent = '🎧 Start Hands-Free';
    }
  };
  recognition.onend = () => {
    if (handsFreeRecognition === recognition) handsFreeRecognition = null;
    resumeHandsFreeListening();
  };
  try { recognition.start(); }
  catch (error) {
    handsFreeRecognition = null;
    document.getElementById('chat-status').textContent = error.message;
  }
}

function resumeHandsFreeListening() {
  if (!handsFreeEnabled || sending || handsFreeSpeaking || handsFreeRecognition) return;
  setTimeout(startHandsFreeListening, 700);
}
function toggleVoice() {
  voiceEnabled = !voiceEnabled;
  document.getElementById("voice-toggle").textContent =
    voiceEnabled ? "🔊 Voice replies: On" : "🔇 Voice replies: Off";
  if (!voiceEnabled && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    handsFreeSpeaking = false;
    resumeHandsFreeListening();
    resumeWakePhraseListening();
  }
}

async function loadDashboard() {
  app.innerHTML = `<header class="brand"><div class="brand-mark">G</div>
    <h1>GANTRY</h1><p>Connecting Personal AI...</p></header>`;

  try {
    const result = await api("/personal-ai/me");
    const profile = result.personalAI || result.profile || result;
    aiName = profile.name || profile.ai_name || profile.aiName || aiName;

    renderDashboard();
    await loadConversation();
    document.getElementById("connection-status").textContent =
      aiName + " connected";
  } catch (error) {
    clearToken();
    showLogin("Personal AI connection: " + error.message);
  }
}

async function logout() {
  try {
    await api("/auth/logout", { method: "POST" });
  } catch {}
  clearToken();
  conversationId = null;
  showLogin("You have signed out.");
}

if (token()) loadDashboard();
else showLogin();

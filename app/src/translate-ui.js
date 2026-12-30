import { LANGUAGES, languageByNameOrId, languageOptionsHtml } from "../../shared/languages.mjs";
import { listenOnce, speakText, speechLang } from "./voice.js";

function token() {
  return localStorage.getItem("gv_session_token") || "";
}

export function translatePanelHtml() {
  const reply = localStorage.getItem("gv_reply_language") || "English";
  return `
    <main class="gantry-chat" id="gantryTranslatePanel" hidden>
      <div class="gantry-chat-heading">
        <h2>Translate</h2>
        <p>Pick your language for AI replies, or translate live between two languages. Gemini runs on the server.</p>
      </div>
      <label class="gantry-small">My language
        <select id="gantryReplyLanguage">${languageOptionsHtml(reply)}</select>
      </label>
      <div class="gantry-timer-fields">
        <label>From <select id="gantryTranslateFrom">${languageOptionsHtml("English")}</select></label>
        <label>To <select id="gantryTranslateTo">${languageOptionsHtml("Spanish")}</select></label>
      </div>
      <textarea id="gantryTranslateInput" rows="4" maxlength="4000" placeholder="Type or dictate text"></textarea>
      <div class="gantry-timer-actions">
        <button id="gantryTranslateGo" type="button">Translate</button>
        <button id="gantryTranslateSpeakIn" type="button">Speak input</button>
        <button id="gantryTranslateSpeakOut" type="button">Read translation</button>
        <button id="gantryTranslateSwap" type="button">Swap languages</button>
        <button id="gantryTranslateConvo" type="button">Start conversation mode</button>
      </div>
      <p id="gantryTranslateStatus" class="gantry-small">Conversation mode uses one phone and two languages, taking turns.</p>
      <div id="gantryTranslateOut" class="gantry-code-out">No translation yet.</div>
    </main>
  `;
}

async function translateText(text, sourceLanguage, targetLanguage) {
  const response = await fetch("/api/personal-ai/translate", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token(),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ text, sourceLanguage, targetLanguage })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Translation failed.");
  return data.translatedText;
}

export function bindTranslatePanel() {
  const from = document.querySelector("#gantryTranslateFrom");
  const to = document.querySelector("#gantryTranslateTo");
  const input = document.querySelector("#gantryTranslateInput");
  const out = document.querySelector("#gantryTranslateOut");
  const status = document.querySelector("#gantryTranslateStatus");
  const reply = document.querySelector("#gantryReplyLanguage");
  if (!from || !to || !input || !out) return;

  let conversation = false;
  let turn = 0;

  reply.addEventListener("change", () => {
    localStorage.setItem("gv_reply_language", reply.value);
    status.textContent = "AI replies will use " + reply.value + ".";
  });

  async function runTranslate() {
    const text = input.value.trim();
    if (!text) {
      status.textContent = "Type or dictate text first.";
      return;
    }
    status.textContent = "Translating…";
    try {
      const translated = await translateText(text, from.value, to.value);
      out.textContent = translated;
      status.textContent = "Translation ready.";
      await speakText(translated, true);
    } catch (error) {
      out.textContent = error.message;
      status.textContent = error.message;
    }
  }

  document.querySelector("#gantryTranslateGo").addEventListener("click", () => { void runTranslate(); });
  document.querySelector("#gantryTranslateSpeakIn").addEventListener("click", async () => {
    try {
      status.textContent = "Listening…";
      const spoken = await listenOnce({ lang: (languageByNameOrId(from.value) || LANGUAGES[0]).speech });
      if (spoken) input.value = spoken;
      await runTranslate();
    } catch (error) {
      status.textContent = error.message;
    }
  });
  document.querySelector("#gantryTranslateSpeakOut").addEventListener("click", () => {
    void speakText(out.textContent, true);
  });
  document.querySelector("#gantryTranslateSwap").addEventListener("click", () => {
    const current = from.value;
    from.value = to.value;
    to.value = current;
  });
  document.querySelector("#gantryTranslateConvo").addEventListener("click", async () => {
    conversation = !conversation;
    document.querySelector("#gantryTranslateConvo").textContent = conversation
      ? "Stop conversation mode"
      : "Start conversation mode";
    if (!conversation) {
      status.textContent = "Conversation mode stopped.";
      return;
    }
    status.textContent = "Conversation mode: person " + (turn % 2 === 0 ? "1" : "2") + " speaks.";
    while (conversation) {
      const source = turn % 2 === 0 ? from.value : to.value;
      const target = turn % 2 === 0 ? to.value : from.value;
      try {
        const spoken = await listenOnce({ lang: (languageByNameOrId(source) || LANGUAGES[0]).speech });
        if (!conversation) break;
        if (/^stop$/i.test(spoken)) {
          conversation = false;
          break;
        }
        input.value = spoken;
        const translated = await translateText(spoken, source, target);
        out.textContent = translated;
        await speakText(translated, true);
        turn += 1;
        status.textContent = "Next: person " + (turn % 2 === 0 ? "1" : "2") + " speaks in " + (turn % 2 === 0 ? from.value : to.value) + ".";
      } catch (error) {
        status.textContent = error.message;
        conversation = false;
      }
    }
    document.querySelector("#gantryTranslateConvo").textContent = "Start conversation mode";
  });

  void speechLang;
}

import { languageByNameOrId } from "../../shared/languages.mjs";

const VOICE_KEY = "gv_voice_name";
const RATE_KEY = "gv_voice_rate";
const LANG_KEY = "gv_reply_language";

function nativePlatform() {
  return Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
}

export function replyLanguage() {
  return localStorage.getItem(LANG_KEY) || "English";
}

export function setReplyLanguage(name) {
  localStorage.setItem(LANG_KEY, name || "English");
}

export function speechLang() {
  const language = languageByNameOrId(replyLanguage());
  return language ? language.speech : "en-US";
}

export function voiceRate() {
  const rate = Number(localStorage.getItem(RATE_KEY) || "1");
  return Number.isFinite(rate) ? Math.min(1.6, Math.max(0.6, rate)) : 1;
}

export function setVoiceRate(rate) {
  localStorage.setItem(RATE_KEY, String(rate));
}

export function voiceName() {
  return localStorage.getItem(VOICE_KEY) || "";
}

export function setVoiceName(name) {
  localStorage.setItem(VOICE_KEY, name || "");
}

export async function requestMicPermission() {
  if (nativePlatform()) {
    const { SpeechRecognition } = await import("@capacitor-community/speech-recognition");
    const permission = await SpeechRecognition.requestPermissions();
    if (permission.speechRecognition !== "granted") {
      throw new Error("Microphone permission is required. GANTRY listens only while the app is open.");
    }
    return true;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return true;
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  stream.getTracks().forEach(track => track.stop());
  return true;
}

export async function listVoices() {
  if (nativePlatform()) {
    try {
      const { TextToSpeech } = await import("@capacitor-community/text-to-speech");
      const result = await TextToSpeech.getSupportedVoices();
      return (result.voices || []).map(voice => ({
        name: voice.name || voice.voiceURI || "Android voice",
        lang: voice.lang || speechLang()
      }));
    } catch {
      return [];
    }
  }
  if (!("speechSynthesis" in window)) return [];
  return window.speechSynthesis.getVoices().map(voice => ({ name: voice.name, lang: voice.lang }));
}

export async function stopSpeaking() {
  if (nativePlatform()) {
    try {
      const { TextToSpeech } = await import("@capacitor-community/text-to-speech");
      await TextToSpeech.stop();
    } catch {
      // Ignore stop failures.
    }
  }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

export async function speakText(text, enabled = true) {
  if (!enabled || !text) return;
  await stopSpeaking();
  const lang = speechLang();
  const rate = voiceRate();
  if (nativePlatform()) {
    const { TextToSpeech } = await import("@capacitor-community/text-to-speech");
    await TextToSpeech.speak({
      text,
      lang,
      rate,
      pitch: 1,
      volume: 1,
      category: "ambient"
    });
    return;
  }
  if (!("speechSynthesis" in window)) return;
  await new Promise(resolve => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    const chosen = window.speechSynthesis.getVoices().find(voice => voice.name === voiceName());
    if (chosen) utterance.voice = chosen;
    utterance.onend = resolve;
    utterance.onerror = resolve;
    window.speechSynthesis.speak(utterance);
  });
}

export async function listenOnce({ lang = speechLang(), onPartial } = {}) {
  await requestMicPermission();
  if (nativePlatform()) {
    const { SpeechRecognition } = await import("@capacitor-community/speech-recognition");
    let latest = "";
    const handle = await SpeechRecognition.addListener("partialResults", data => {
      latest = (data.matches && data.matches[0]) || latest;
      if (onPartial) onPartial(latest);
    });
    try {
      const result = await SpeechRecognition.start({
        language: lang,
        maxResults: 1,
        popup: false,
        partialResults: true
      });
      return ((result && result.matches && result.matches[0]) || latest || "").trim();
    } finally {
      if (handle && handle.remove) await handle.remove();
      await SpeechRecognition.stop().catch(() => {});
    }
  }

  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) throw new Error("Speech recognition is not supported in this browser. Try Chrome.");
  return new Promise((resolve, reject) => {
    const recognition = new Recognition();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = true;
    let finalText = "";
    recognition.onresult = event => {
      const last = event.results[event.results.length - 1];
      const text = last && last[0] ? last[0].transcript : "";
      if (last && last.isFinal) finalText = text;
      else if (onPartial) onPartial(text);
    };
    recognition.onerror = event => reject(new Error("Voice input issue: " + event.error));
    recognition.onend = () => resolve(finalText.trim());
    recognition.start();
  });
}

export function createHandsFreeController({ onStatus, onUtterance, onListening }) {
  let active = false;
  let speaking = false;
  let silenceTimer = null;
  let recognition = null;

  function setListening(value) {
    if (onListening) onListening(value);
  }

  async function stopNative() {
    if (!nativePlatform()) return;
    try {
      const { SpeechRecognition } = await import("@capacitor-community/speech-recognition");
      await SpeechRecognition.stop();
    } catch {
      // Ignore.
    }
  }

  async function stop() {
    active = false;
    speaking = false;
    if (silenceTimer) clearTimeout(silenceTimer);
    silenceTimer = null;
    if (recognition) {
      try { recognition.stop(); } catch {}
      recognition = null;
    }
    await stopNative();
    await stopSpeaking();
    setListening(false);
    if (onStatus) onStatus("Hands-free talking stopped.");
  }

  async function handleHeard(text) {
    const heard = String(text || "").trim();
    if (!heard || !active) return;
    if (/^(stop|stop listening|stop talking)$/i.test(heard)) {
      await stop();
      return;
    }
    if (speaking) {
      await stopSpeaking();
      speaking = false;
    }
    if (onStatus) onStatus("Heard: " + heard);
    const reply = await onUtterance(heard);
    if (!active) return;
    if (reply) {
      speaking = true;
      if (onStatus) onStatus("Speaking the reply…");
      await speakText(reply, true);
      speaking = false;
    }
    if (active && !document.hidden) void listenLoop();
  }

  async function listenLoop() {
    if (!active || document.hidden) {
      if (document.hidden) await stop();
      return;
    }
    setListening(true);
    if (onStatus) onStatus("Listening… speak now. Say stop to end.");
    try {
      if (nativePlatform()) {
        const { SpeechRecognition } = await import("@capacitor-community/speech-recognition");
        let latest = "";
        const partial = await SpeechRecognition.addListener("partialResults", data => {
          latest = (data.matches && data.matches[0]) || latest;
          if (silenceTimer) clearTimeout(silenceTimer);
          silenceTimer = setTimeout(() => {
            SpeechRecognition.stop().catch(() => {});
          }, 1400);
        });
        await SpeechRecognition.start({
          language: speechLang(),
          maxResults: 1,
          popup: false,
          partialResults: true
        });
        await new Promise(resolve => setTimeout(resolve, 8000));
        await SpeechRecognition.stop().catch(() => {});
        if (partial && partial.remove) await partial.remove();
        await handleHeard(latest);
        return;
      }

      const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Recognition) throw new Error("Speech recognition is not supported in this browser.");
      recognition = new Recognition();
      recognition.lang = speechLang();
      recognition.continuous = true;
      recognition.interimResults = true;
      let latest = "";
      recognition.onresult = event => {
        const last = event.results[event.results.length - 1];
        latest = last && last[0] ? last[0].transcript : latest;
        if (speaking && latest.trim()) {
          void stopSpeaking();
          speaking = false;
        }
        if (silenceTimer) clearTimeout(silenceTimer);
        silenceTimer = setTimeout(() => {
          try { recognition.stop(); } catch {}
        }, 1400);
      };
      recognition.onerror = () => {};
      recognition.onend = () => {
        recognition = null;
        void handleHeard(latest);
      };
      recognition.start();
    } catch (error) {
      if (onStatus) onStatus(error.message);
      await stop();
    }
  }

  async function start() {
    if (document.hidden) {
      if (onStatus) onStatus("Hands-free talking works only while the app is open.");
      return;
    }
    await requestMicPermission();
    active = true;
    void listenLoop();
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && active) void stop();
  });

  return {
    start,
    stop,
    isActive: () => active
  };
}

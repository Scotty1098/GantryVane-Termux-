import { useEffect, useState } from 'react'
import { LANGUAGES, languageInfo, type LanguageCode } from '../lib/languages'
import { api } from '../lib/api'
import { listVoices, SERVER_SPEECH_LABEL, useVoicePrefs, voicesForLanguage } from '../lib/voice'

export function VoiceSettings({ compact = false }: { compact?: boolean }) {
  const [prefs, update] = useVoicePrefs()
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => listVoices())
  const [ttsConfigured, setTtsConfigured] = useState(false)
  const language = languageInfo(prefs.lang)
  const choices = voicesForLanguage(voices, prefs.lang)

  useEffect(() => {
    if (!('speechSynthesis' in window)) return
    const refresh = () => setVoices(window.speechSynthesis.getVoices())
    refresh()
    window.speechSynthesis.addEventListener('voiceschanged', refresh)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', refresh)
  }, [])

  useEffect(() => {
    let cancelled = false
    void api<{ ttsConfigured?: boolean }>('/api/ai/status').then((result) => {
      if (!cancelled && result.ok) setTtsConfigured(Boolean(result.data.ttsConfigured))
    })
    return () => { cancelled = true }
  }, [])

  return (
    <div className="stack voice-settings">
      <label className="field">
        Language
        <select
          value={prefs.lang}
          onChange={(event) => update({ lang: event.target.value as LanguageCode, voiceName: '' })}
        >
          {LANGUAGES.map((item) => (
            <option key={item.code} value={item.code}>
              {item.label} ({item.code})
            </option>
          ))}
        </select>
      </label>
      <p className="muted" dir={language.dir} style={{ margin: 0 }}>{language.greeting}</p>
      <label className="row">
        <input
          type="checkbox"
          checked={prefs.autoSpeak}
          onChange={(event) => update({ autoSpeak: event.target.checked })}
        />
        Auto-speak replies
      </label>
      <label className="row">
        <input
          type="checkbox"
          checked={prefs.serverVoice}
          onChange={(event) => update({ serverVoice: event.target.checked })}
        />
        Server voice when available
      </label>
      {ttsConfigured && prefs.serverVoice && (
        <p className="muted" style={{ margin: 0 }}>{SERVER_SPEECH_LABEL}. Text read aloud is sent to the xAI TTS API. This is not live human speech.</p>
      )}
      <label className="field">
        Voice
        <select
          value={choices.some((voice) => voice.name === prefs.voiceName) ? prefs.voiceName : ''}
          onChange={(event) => update({ voiceName: event.target.value })}
        >
          <option value="">Default voice for this language</option>
          {choices.map((voice) => (
            <option key={`${voice.name}-${voice.lang}`} value={voice.name}>
              {voice.name} ({voice.lang})
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        Speaking rate {prefs.rate.toFixed(1)}
        <input
          type="range"
          min="0.6"
          max="1.6"
          step="0.1"
          value={prefs.rate}
          onChange={(event) => update({ rate: Number(event.target.value) })}
        />
      </label>
      {!compact && (
        <p className="muted" style={{ margin: 0 }}>
          Auto-speak stays off until you turn it on. Browser voices stay available. When server voice is configured, signed-in Read Aloud can use AI-Generated Speech (xAI Custom Voice).
        </p>
      )}
      <p className="muted" style={{ margin: 0 }}>
        Read-aloud and dictation follow this language. Local chat answers stay in English. Full live multilingual answers and translation activate once an LLM API backend is wired in later.
      </p>
    </div>
  )
}

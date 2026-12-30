import { useEffect, useRef, useState } from 'react'
import { LANGUAGES, languageInfo, type LanguageCode } from '../lib/languages'
import { PHRASE_CATEGORIES, PHRASES, lookupPhrase, type PhraseCategory } from '../lib/phrasebook'
import { recognitionConstructor, speakAloud, stopSpeech, useVoicePrefs, type SpeechRecognitionLike } from '../lib/voice'

const UNMATCHED = 'Offline Phrasebook Mode — Connect a Translation or LLM API backend for full arbitrary-text translation'

export function TranslatePanel() {
  const [prefs] = useVoicePrefs()
  const [source, setSource] = useState<LanguageCode>('en-US')
  const [target, setTarget] = useState<LanguageCode>('es-ES')
  const [input, setInput] = useState('')
  const [category, setCategory] = useState<PhraseCategory | 'all'>('all')
  const [listening, setListening] = useState(false)
  const [note, setNote] = useState('')
  const [speaking, setSpeaking] = useState(false)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const result = lookupPhrase(input, source, target)
  const targetInfo = languageInfo(target)
  const micReady = recognitionConstructor() !== null

  useEffect(() => () => {
    recognitionRef.current?.abort()
    stopSpeech()
  }, [])

  const swap = () => {
    setSource(target)
    setTarget(source)
    if (result.matched) setInput(result.translated)
  }

  const copy = async () => {
    if (!result.matched) {
      setNote('Nothing was translated, so there is no translation to copy.')
      return
    }
    try {
      await navigator.clipboard.writeText(result.translated)
      setNote('Copied the phrasebook translation.')
    } catch {
      setNote('Copy failed. Select the translation and copy it manually.')
    }
  }

  const speak = () => {
    if (!result.matched) {
      setNote(UNMATCHED)
      return
    }
    void speakAloud(result.translated, prefs, target, () => setSpeaking(false)).then((started) => {
      setSpeaking(Boolean(started))
      if (!started) setNote('This browser does not support read-aloud.')
    })
  }

  const dictate = () => {
    const Ctor = recognitionConstructor()
    if (!Ctor) {
      setNote('Dictation is not supported in this browser.')
      return
    }
    if (listening) {
      recognitionRef.current?.stop()
      setListening(false)
      return
    }
    const recognition = new Ctor()
    recognition.lang = source
    recognition.interimResults = false
    recognition.continuous = false
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? ''
      if (transcript) setInput(transcript)
    }
    recognition.onerror = (event) => {
      setNote(event.error === 'not-allowed' ? 'Microphone permission was not granted.' : 'Dictation stopped.')
      setListening(false)
    }
    recognition.onend = () => setListening(false)
    recognitionRef.current = recognition
    setListening(true)
    setNote(languageInfo(source).listening)
    recognition.start()
  }

  const visible = PHRASES.filter((item) => category === 'all' || item.category === category)

  return (
    <section className="panel stack translate-panel">
      <h2 style={{ margin: 0 }}>Translate</h2>
      <p className="muted" style={{ margin: 0 }}>
        Offline phrasebook for everyday, engineering, workplace, and safety phrases. {UNMATCHED}.
      </p>
      <div className="grid-2">
        <label className="field">
          Source
          <select value={source} onChange={(event) => setSource(event.target.value as LanguageCode)}>
            {LANGUAGES.map((item) => (
              <option key={item.code} value={item.code}>{item.label}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Target
          <select value={target} onChange={(event) => setTarget(event.target.value as LanguageCode)}>
            {LANGUAGES.map((item) => (
              <option key={item.code} value={item.code}>{item.label}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="row">
        <button className="ghost" type="button" onClick={swap}>Swap</button>
        <button className="ghost" type="button" onClick={() => void copy()}>Copy</button>
        <button className="ghost" type="button" onClick={dictate} disabled={!micReady}>
          {listening ? 'Stop dictation' : 'Dictate'}
        </button>
        <button className="ghost" type="button" onClick={speaking ? () => { stopSpeech(); setSpeaking(false) } : speak}>
          {speaking ? 'Stop' : 'Speak translation'}
        </button>
      </div>
      {!micReady && <p className="muted" style={{ margin: 0 }}>Dictation is not supported in this browser. You can still type a phrase.</p>}
      <label className="field">
        Phrase
        <textarea value={input} onChange={(event) => setInput(event.target.value)} placeholder="Type or dictate a phrasebook line" />
      </label>
      {input.trim() && result.matched && (
        <div className="banner stack">
          <strong>Phrasebook match</strong>
          <p dir={targetInfo.dir} style={{ margin: 0 }}>{result.translated}</p>
        </div>
      )}
      {input.trim() && !result.matched && (
        <div className="banner warn">
          <strong>{UNMATCHED}</strong>
          <p className="muted" style={{ margin: '6px 0 0' }}>This text was not translated. Try a listed phrase, or connect a translation service later.</p>
        </div>
      )}
      {note && <p className="muted" style={{ margin: 0 }}>{note}</p>}
      <div className="row">
        <button className={`chip ${category === 'all' ? 'active' : ''}`} type="button" onClick={() => setCategory('all')}>All</button>
        {PHRASE_CATEGORIES.map((item) => (
          <button key={item.id} className={`chip ${category === item.id ? 'active' : ''}`} type="button" onClick={() => setCategory(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="phrase-list">
        {visible.map((item) => (
          <button
            key={item.id}
            className="ghost phrase-btn"
            type="button"
            onClick={() => setInput(item.text[source])}
          >
            {item.text[source]}
          </button>
        ))}
      </div>
    </section>
  )
}

import { useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { localReply } from '../lib/chatEngine'
import { announcementPrompt } from '../lib/announcements'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import { lessonPackPrompt } from '../lib/lessonPacks'
import { importSmartJson, previewSmartJson, type SmartPreview } from '../lib/smartImport'
import { findPii, redactPii } from '../lib/pii'
import {
  EMPTY_GROK_DRAFT,
  GROK_BANNER,
  GROK_CONTEXTS,
  buildGrokJson,
  buildGrokMarkdown,
  grokPiiWarning,
  type GrokDraft,
} from '../lib/grokBridge'
import { loadJson, saveJson, uid } from '../lib/storage'
import { loadVoicePrefs, recognitionConstructor, speakAloud, stopSpeech } from '../lib/voice'
import { ServerAiStatus } from '../components/ServerAiStatus'
import { api, refreshSession } from '../lib/api'

type BridgeMessage = { id: string; role: 'user' | 'assistant'; text: string }

const DRAFT_KEY = 'fl-grok-bridge'
const CHAT_KEY = 'fl-grok-chat'
const SAVED_KEY = 'fl-grok-handoffs'

export function GrokBridgeHub() {
  const [messages, setMessages] = useState<BridgeMessage[]>(() => loadJson(CHAT_KEY, []))
  const [draft, setDraft] = useState('')
  const [handoff, setHandoff] = useState<GrokDraft>(() => loadJson(DRAFT_KEY, EMPTY_GROK_DRAFT))
  const [markdown, setMarkdown] = useState('')
  const [json, setJson] = useState('')
  const [paste, setPaste] = useState('')
  const [saved, setSaved] = useState<string[]>(() => loadJson(SAVED_KEY, []))
  const [status, setStatus] = useState('')
  const [piiWarning, setPiiWarning] = useState('')
  const [listening, setListening] = useState(false)
  const [handoffTopic, setHandoffTopic] = useState('classroom lesson pack or local announcement')
  const [handoffKind, setHandoffKind] = useState<'lesson' | 'announcement'>('lesson')
  const [handoffPrompt, setHandoffPrompt] = useState('')
  const [smartPaste, setSmartPaste] = useState('')
  const [smartPreview, setSmartPreview] = useState<SmartPreview | null>(null)
  const recognitionRef = useRef<{ stop: () => void } | null>(null)

  const persistDraft = (next: GrokDraft) => {
    setHandoff(next)
    saveJson(DRAFT_KEY, next)
  }

  const send = (allowRedacted = false) => {
    void sendAsync(allowRedacted)
  }

  const sendAsync = async (allowRedacted = false) => {
    const text = draft.trim()
    if (!text) return
    const hits = findPii(text)
    if ((hits.length || grokPiiWarning(text)) && !allowRedacted) {
      setPiiWarning(grokPiiWarning(text) || 'This looks like private information. Edit the message, or send a redacted copy.')
      return
    }
    const safe = hits.length || grokPiiWarning(text) ? redactPii(text) : text
    const session = await refreshSession()
    let reply = localReply('general', safe)
    if (session) {
      const remote = await api<{ reply: string }>('/api/ai/chat', { method: 'POST', body: { message: safe } })
      if (remote.ok) reply = remote.data.reply
    }
    const next = [...messages, { id: uid('u'), role: 'user' as const, text: safe }, { id: uid('a'), role: 'assistant' as const, text: reply }].slice(-40)
    setMessages(next)
    saveJson(CHAT_KEY, next)
    setDraft('')
    setPiiWarning('')
    recordEvent('Chat', 'Grok Bridge', 'Answered with local prototype logic. Not live Grok.')
  }

  const generate = (redact = false) => {
    const combined = `${handoff.goal}\n${handoff.customNote}`
    const warning = grokPiiWarning(combined)
    if (warning && !redact) {
      setPiiWarning(warning)
      return
    }
    if (!handoff.goal.trim()) {
      setStatus('Enter a question or goal before generating the handoff.')
      return
    }
    const nextMarkdown = buildGrokMarkdown(handoff, redact)
    const nextJson = buildGrokJson(handoff, redact)
    setMarkdown(nextMarkdown)
    setJson(nextJson)
    const nextSaved = [nextMarkdown, ...saved].slice(0, 12)
    setSaved(nextSaved)
    saveJson(SAVED_KEY, nextSaved)
    setPiiWarning('')
    setStatus('Handoff generated locally. Nothing was sent to Grok or any other external AI.')
  }

  const copy = async (text: string, label: string) => {
    if (!text) {
      setStatus(`Generate the ${label} first.`)
      return
    }
    try {
      await navigator.clipboard.writeText(text)
      setStatus(`${label} copied.`)
    } catch {
      setStatus(`Copy failed. Select the ${label} text and copy it manually.`)
    }
  }

  const dictate = () => {
    const Ctor = recognitionConstructor()
    if (!Ctor) {
      setStatus('Dictation is not supported in this browser. You can still type your message.')
      return
    }
    if (listening) {
      recognitionRef.current?.stop()
      setListening(false)
      return
    }
    stopSpeech()
    const recognition = new Ctor()
    recognition.lang = loadVoicePrefs().lang
    recognition.interimResults = false
    recognition.continuous = false
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? ''
      if (transcript) setDraft((current) => (current ? `${current} ${transcript}` : transcript))
    }
    recognition.onerror = () => setListening(false)
    recognition.onend = () => setListening(false)
    recognitionRef.current = recognition
    setListening(true)
    recognition.start()
  }

  return (
    <div className="stack">
      <div className="banner warn"><strong>{GROK_BANNER}</strong></div>
      <p className="evidence-badge">Manual Handoff Mode — Browser-Only Prototype</p>
      <div className="row"><ServerAiStatus /></div>
      <p className="muted">No API key or token is stored in this browser. Signed-in company accounts can use the server AI. Manual handoff stays local.</p>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/learn?section=packs' }}>Open Lesson Packs</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/messages?section=announcements' }}>Open Announcements</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/watch-ai-code' }}>Open Watch AI Code</button>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Manual handoff in 3 steps</h2>
        <p>1. Generate a Lesson Pack or Announcement prompt.</p>
        <p>2. Copy and ask Grok Bot yourself. This tab does not send the prompt.</p>
        <p>3. Paste the returned JSON back here for a strict local import.</p>
        <label className="field">Topic<input value={handoffTopic} onChange={(event) => setHandoffTopic(event.target.value.slice(0, 120))} /></label>
        <div className="row">
          <button className={`chip ${handoffKind === 'lesson' ? 'active' : ''}`} onClick={() => setHandoffKind('lesson')}>Lesson Pack</button>
          <button className={`chip ${handoffKind === 'announcement' ? 'active' : ''}`} onClick={() => setHandoffKind('announcement')}>Announcement</button>
          <button className="primary" onClick={() => setHandoffPrompt(handoffKind === 'lesson' ? lessonPackPrompt(handoffTopic) : announcementPrompt(handoffTopic))}>Generate prompt</button>
          <button className="ghost" onClick={() => {
            if (!handoffPrompt) { setStatus('Generate a prompt first.'); return }
            void navigator.clipboard.writeText(handoffPrompt).then(() => setStatus('Handoff prompt copied.')).catch(() => setStatus('Copy failed. Select the prompt and copy it manually.'))
          }}>Copy prompt</button>
        </div>
        {handoffPrompt && <pre className="console">{handoffPrompt}</pre>}
        <h3 style={{ margin: 0 }}>Smart JSON Importer</h3>
        <p className="muted">Uses JSON.parse and a schema check. It auto-detects lesson_pack or announcement_feed.</p>
        <textarea value={smartPaste} onChange={(event) => { setSmartPaste(event.target.value); setSmartPreview(null) }} placeholder="Paste lesson pack or announcement feed JSON" />
        <div className="row">
          <button className="ghost" onClick={() => {
            const preview = previewSmartJson(smartPaste)
            setSmartPreview(preview)
            setStatus(preview.kind === 'error' ? preview.error : `Preview: ${preview.count} ${preview.kind === 'lesson_pack' ? 'lessons' : 'announcements'} in ${preview.title}.`)
          }}>Preview JSON</button>
          <button className="primary" onClick={() => {
            const preview = smartPreview && smartPreview.kind !== 'error' ? smartPreview : previewSmartJson(smartPaste)
            setSmartPreview(preview)
            if (preview.kind === 'error') { setStatus(preview.error); return }
            const result = importSmartJson(smartPaste)
            if (!result.ok) { setStatus(result.error); return }
            recordEvent('Learning', 'Grok Bridge', result.message)
            const savedNote = saveNote({ title: 'Smart JSON import', body: result.message, category: 'Learning', author: 'User', pinned: false, sourceRef: 'grok-chat' })
            setStatus(typeof savedNote === 'string' ? `${result.message} ${savedNote}` : `${result.message} Logged to AI Log & Notes.`)
          }}>Import detected JSON</button>
        </div>
        {smartPreview && smartPreview.kind !== 'error' && <p>Safe preview: {smartPreview.count} items · {smartPreview.kind}</p>}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Local Chat Mode</h2>
        <p>Replies use GantryVane local logic and taught memory. They are not live Grok answers.</p>
        {messages.map((message) => (
          <article className="card stack" key={message.id}>
            <strong>{message.role === 'assistant' ? 'GantryVane local reply' : 'You'}</strong>
            {message.role === 'assistant' && <span className="evidence-badge">Local Prototype — Not Live Grok</span>}
            <p style={{ margin: 0 }}>{message.text}</p>
            {message.role === 'assistant' && <button className="ghost" onClick={() => speakAloud(message.text, loadVoicePrefs())}>Read Aloud</button>}
          </article>
        ))}
        <textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask the local prototype" />
        {piiWarning && !markdown && <div className="banner danger">{piiWarning}</div>}
        <div className="row">
          <button className="primary" onClick={() => send()}>Send</button>
          <button className="ghost" onClick={() => send(true)}>Send redacted copy</button>
          <button className="ghost" onClick={dictate}>{listening ? 'Stop dictation' : 'Start dictation'}</button>
          <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Copy-Ready Prompt & Context Handoff</h2>
        <select value={handoff.contextId} onChange={(event) => persistDraft({ ...handoff, contextId: event.target.value })}>
          {GROK_CONTEXTS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
        {handoff.contextId === 'custom' && <textarea value={handoff.customNote} onChange={(event) => persistDraft({ ...handoff, customNote: event.target.value })} placeholder="Custom note" />}
        <textarea value={handoff.goal} onChange={(event) => persistDraft({ ...handoff, goal: event.target.value })} placeholder="Question or goal" />
        {piiWarning && <div className="banner danger stack"><span>{piiWarning}</span><button className="ghost" onClick={() => generate(true)}>Generate redacted copy</button></div>}
        <div className="row">
          <button className="primary" onClick={() => generate()}>Generate handoff</button>
          <button className="ghost" onClick={() => void copy(markdown, 'Markdown handoff')}>Copy Markdown</button>
          <button className="ghost" onClick={() => void copy(json, 'JSON handoff')}>Copy JSON</button>
          <a className="ghost" href="https://grok.com" target="_blank" rel="noreferrer">Open Grok in the browser (external)</a>
        </div>
        {markdown && <pre className="console">{markdown}</pre>}
        {markdown && <textarea className="handoff-output" readOnly value={markdown} />}
        {json && <textarea className="handoff-output" readOnly value={json} />}
        {saved.length > 0 && <p className="muted">{saved.length} handoff draft{saved.length === 1 ? '' : 's'} saved locally.</p>}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Paste-Back Reply Importer</h2>
        <p className="muted">Local only. Paste a reply you already have. This tab does not fetch it.</p>
        <textarea value={paste} onChange={(event) => setPaste(event.target.value)} placeholder="Paste a reply to save locally" />
        <div className="row">
          <button className="ghost" onClick={() => {
            const savedNote = saveNote({ title: 'Pasted reply', body: paste.slice(0, 2000), category: 'Ideas', author: 'User', pinned: false, sourceRef: 'grok-chat' })
            setStatus(typeof savedNote === 'string' ? savedNote : 'Saved to AI Notes.')
          }}>Save to AI Notes</button>
          <button className="ghost" onClick={() => {
            const lesson = { title: handoff.goal.trim().slice(0, 80) || 'Pasted reply', keywords: parseKeywords(handoff.goal || 'pasted reply'), answer: paste.slice(0, 2000), category: 'General' as const, source: 'Grok Bridge', enabled: true }
            const problem = learnedProblem(lesson)
            if (problem) { setStatus(problem); return }
            const existing = loadLearned().find((entry) => entry.title === lesson.title)
            upsertLearned(existing ? { ...lesson, id: existing.id } : lesson)
            setStatus('Added a Q&A lesson to Teach GantryVane.')
          }}>Add Q&A to Teach GantryVane</button>
          <button className="ghost" onClick={() => {
            if (!paste.trim()) { setStatus('Paste a reply first.'); return }
            saveJson('fl-grok-relay-task', paste.trim().slice(0, 2000))
            window.location.hash = '#/relay'
          }}>Route into AI-to-AI Relay</button>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Live API Integration Roadmap (Not Connected)</h2>
        <p>A real API integration would run server-side with environment secrets, never inside client-side browser code. That later service would need rate limiting, PII filtering, and human review. This prototype does none of that and stores no API keys.</p>
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { SUGGESTIONS, localReply } from '../lib/chatEngine'
import { recordEvent, saveNote } from '../lib/aiLog'
import { takeChatPrefill } from '../lib/study'
import { loadWorldSave } from '../lib/worldModel'
import { MOOD_NOTE } from '../lib/mood'
import { languageInfo } from '../lib/languages'
import { LEARN_CATEGORIES, learnedProblem, loadFeedback, loadLearned, parseKeywords, recordFeedback, upsertLearned, type LearnCategory } from '../lib/learning'
import { addLibraryItem, categoryFromMode } from '../lib/library'
import { findPii, redactPii } from '../lib/pii'
import { DEFENSIVE_ONLY_NOTE, OWNER_POLICY_SHORT, TRANSPARENCY_NOTE } from '../lib/policy'
import { loadJson, saveJson, uid } from '../lib/storage'
import {
  recognitionConstructor,
  recognitionSupported,
  speakAloud,
  SERVER_SPEECH_LABEL,
  speechSupported,
  stopSpeech,
  useVoicePrefs,
  type SpeechRecognitionLike,
} from '../lib/voice'
import { buildReviewText } from '../lib/reviewer'
import type { AgentMode, ChatMessage, ChatMode } from '../types'
import { TranslatePanel } from './TranslatePanel'
import { VoiceSettings } from './VoiceSettings'
import { ServerAiStatus } from './ServerAiStatus'
import { api, refreshSession, SESSION_EVENT } from '../lib/api'

const AGENT_MODES: { id: AgentMode; label: string }[] = [
  { id: 'gantryvane', label: 'GantryVane AI' },
  { id: 'reviewer', label: 'Vane Reviewer' },
  { id: 'pair', label: 'Pair Mode (Both)' },
]

const MODES: { id: ChatMode; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'coding', label: 'Coding & Languages' },
  { id: 'simulations', label: 'Simulations' },
  { id: 'robotics', label: 'Robotics & EVs/Hover' },
  { id: 'knowledge', label: 'Knowledge' },
  { id: 'business', label: 'Business' },
  { id: 'security', label: 'Defensive Security' },
  { id: 'finance', label: 'Finance' },
]

type Props = {
  compact?: boolean
  onOpenPolicy: () => void
}

export function ChatWorkspace({ compact = false, onOpenPolicy }: Props) {
  const [mode, setMode] = useState<ChatMode>(() => loadJson<ChatMode>('fl-chat-mode', 'general'))
  const [agentMode, setAgentMode] = useState<AgentMode>(() => loadJson<AgentMode>('gv-agent-mode', 'gantryvane'))
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadJson<ChatMessage[]>('fl-chat', []))
  const [draft, setDraft] = useState('')
  const [showPolicy, setShowPolicy] = useState(false)
  const [piiWarning, setPiiWarning] = useState('')
  const [savedNote, setSavedNote] = useState('')
  const [voiceOpen, setVoiceOpen] = useState(false)
  const [translateOpen, setTranslateOpen] = useState(false)
  const [speakingId, setSpeakingId] = useState('')
  const [listening, setListening] = useState(false)
  const [voiceNote, setVoiceNote] = useState('')
  const [feedback, setFeedback] = useState(() => loadFeedback())
  const [teachId, setTeachId] = useState('')
  const [teachForm, setTeachForm] = useState({ title: '', keywords: '', answer: '', category: 'General' as LearnCategory })
  const [teachNote, setTeachNote] = useState('')
  const [llmNotice, setLlmNotice] = useState('')
  const [signedIn, setSignedIn] = useState(false)
  const [availableProviders, setAvailableProviders] = useState<Array<'xai' | 'openai'>>([])
  const [llmProvider, setLlmProvider] = useState<'xai' | 'openai' | ''>(() => loadJson<'xai' | 'openai' | ''>('gv-llm-provider', ''))
  const [prefs] = useVoicePrefs()
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const messagesRef = useRef<HTMLDivElement | null>(null)
  const language = languageInfo(prefs.lang)
  const worldMood = loadWorldSave().mood

  useEffect(() => {
    const node = messagesRef.current
    const last = node?.lastElementChild as HTMLElement | null
    if (node && last) node.scrollTop += last.getBoundingClientRect().top - node.getBoundingClientRect().top
    else if (node) node.scrollTop = node.scrollHeight
  }, [messages])

  useEffect(() => {
    const prefill = takeChatPrefill()
    if (prefill) setDraft(prefill)
  }, [])

  useEffect(() => {
    let cancelled = false
    const syncSession = () => {
      void refreshSession().then((session) => {
        if (!cancelled) setSignedIn(Boolean(session))
      })
    }
    syncSession()
    window.addEventListener(SESSION_EVENT, syncSession)
    void api<{ liveExternalLlm?: boolean; forwardingNotice?: string; availableProviders?: Array<'xai' | 'openai'>; llmProvider?: string }>('/api/ai/status').then((result) => {
      if (cancelled || !result.ok) return
      const providers = Array.isArray(result.data.availableProviders) ? result.data.availableProviders.filter((item) => item === 'xai' || item === 'openai') : []
      const saved = loadJson<'xai' | 'openai' | ''>('gv-llm-provider', '')
      const selected = saved && providers.includes(saved)
        ? saved
        : result.data.llmProvider === 'OpenAI' && providers.includes('openai')
          ? 'openai'
          : result.data.llmProvider === 'xAI' && providers.includes('xai')
            ? 'xai'
            : providers[0] || ''
      setAvailableProviders(providers)
      setLlmProvider(selected)
      if (result.data.liveExternalLlm && selected) {
        const name = selected === 'openai' ? 'OpenAI' : 'xAI'
        setLlmNotice(`A server-side ${name} key is configured. This turn may send your question and the grounded notes used for the reply to ${name}. The browser never receives the API key.`)
      } else {
        setLlmNotice('')
      }
    })
    return () => {
      cancelled = true
      window.removeEventListener(SESSION_EVENT, syncSession)
    }
  }, [])

  const suggestions = useMemo(() => SUGGESTIONS[mode], [mode])

  useEffect(() => {
    const stop = () => {
      stopSpeech()
      recognitionRef.current?.abort()
      setSpeakingId('')
      setListening(false)
    }
    const onHide = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      stop()
    }
  }, [])

  const persist = (next: ChatMessage[], nextMode = mode) => {
    setMessages(next)
    saveJson('fl-chat', next.slice(-40))
    saveJson('fl-chat-mode', nextMode)
  }

  const speakMessage = (message: ChatMessage) => {
    if (speakingId === message.id) {
      stopSpeech()
      setSpeakingId('')
      setVoiceNote(language.stopped)
      return
    }
    void speakAloud(message.text, prefs, prefs.lang, () => setSpeakingId('')).then((started) => {
      if (!started) {
        setVoiceNote('Read-aloud is not supported in this browser.')
        return
      }
      setSpeakingId(message.id)
      setVoiceNote(started === 'server' ? SERVER_SPEECH_LABEL : language.speaking)
    })
  }

  const send = (text: string, allowRedacted = false) => {
    void sendAsync(text, allowRedacted)
  }

  const sendAsync = async (text: string, allowRedacted = false) => {
    const trimmed = text.trim()
    if (!trimmed) return
    const hits = findPii(trimmed)
    if (hits.length && !allowRedacted) {
      setPiiWarning(`This looks like ${hits.map((hit) => hit.kind).join(', ')}. GantryVane will not save those values. Edit the message, or send a redacted copy.`)
      return
    }
    const safeText = hits.length ? redactPii(trimmed) : trimmed
    setPiiWarning('')
    const user: ChatMessage = { id: uid('u'), role: 'user', text: safeText, mode, createdAt: Date.now() }
    const session = await refreshSession()
    const localPrimary = localReply(mode, safeText)
    const localReview = buildReviewText(safeText, agentMode === 'pair' ? localPrimary : '').text
    let turns: { speaker: 'gantryvane' | 'reviewer'; text: string }[] = agentMode === 'reviewer'
      ? [{ speaker: 'reviewer', text: localReview }]
      : agentMode === 'pair'
        ? [{ speaker: 'gantryvane', text: localPrimary }, { speaker: 'reviewer', text: localReview }]
        : [{ speaker: 'gantryvane', text: localPrimary }]
    if (session) {
      const remote = await api<{ reply: string; turns?: { speaker: 'gantryvane' | 'reviewer'; reply: string }[] }>('/api/ai/chat', { method: 'POST', body: { message: safeText, agentMode, provider: llmProvider || undefined, replyLanguage: localStorage.getItem('gv_reply_language') || 'English' } })
      if (remote.ok && remote.data.turns?.length) {
        turns = remote.data.turns.map((turn) => ({ speaker: turn.speaker, text: turn.reply }))
      } else if (remote.ok) {
        turns = [{ speaker: agentMode === 'reviewer' ? 'reviewer' : 'gantryvane', text: remote.data.reply }]
      } else {
        setLlmNotice(remote.error || 'The AI reply failed. A local reply is shown instead.')
      }
    }
    const assistants: ChatMessage[] = turns.map((turn) => {
      const marker = '\n\nLearned from your local memory: '
      const learnedAt = turn.text.lastIndexOf(marker)
      return {
        id: uid('a'),
        role: 'assistant',
        text: turn.text,
        mode,
        createdAt: Date.now(),
        learnedTitle: learnedAt >= 0 ? turn.text.slice(learnedAt + marker.length) : undefined,
        speaker: turn.speaker,
      }
    })
    persist([...messages, user, ...assistants])
    setDraft('')
    const spoken = assistants[assistants.length - 1]
    if (prefs.autoSpeak && spoken) {
      void speakAloud(spoken.text, prefs, prefs.lang, () => setSpeakingId('')).then((started) => {
        if (!started) return
        setSpeakingId(spoken.id)
        setVoiceNote(started === 'server' ? SERVER_SPEECH_LABEL : language.speaking)
      })
    }
  }

  const dictate = () => {
    const Ctor = recognitionConstructor()
    if (!Ctor) {
      setVoiceNote('Dictation is not supported in this browser. You can still type your message.')
      return
    }
    if (listening) {
      recognitionRef.current?.stop()
      setListening(false)
      return
    }
    stopSpeech()
    setSpeakingId('')
    const recognition = new Ctor()
    recognition.lang = prefs.lang
    recognition.interimResults = false
    recognition.continuous = false
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? ''
      if (transcript) setDraft((current) => (current ? `${current} ${transcript}` : transcript))
    }
    recognition.onerror = (event) => {
      setVoiceNote(event.error === 'not-allowed' ? 'Microphone permission was not granted.' : 'Dictation stopped.')
      setListening(false)
    }
    recognition.onend = () => setListening(false)
    recognitionRef.current = recognition
    setListening(true)
    setVoiceNote(language.listening)
    recognition.start()
  }

  return (
    <div className={compact ? 'stack' : 'chat-layout'}>
      <section className="panel stack chat-panel">
        <div className="row agent-select" role="radiogroup" aria-label="AI collaborator">
          {AGENT_MODES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={agentMode === item.id}
              className={`chip ${agentMode === item.id ? 'active' : ''}`}
              onClick={() => {
                setAgentMode(item.id)
                saveJson('gv-agent-mode', item.id)
              }}
            >
              {item.label}
            </button>
          ))}
          <button className="chip" type="button" onClick={() => { window.location.hash = '#/relay' }}>AI-to-AI Relay</button>
          <button className="chip" type="button" onClick={() => { window.location.hash = '#/watch-ai-code?section=pair' }}>Watch AI Code Pair Mode</button>
        </div>
        <div className="chat-chrome stack">
        <p className="muted agent-note">
          GantryVane AI builds and cites. Vane Reviewer checks defensive security and QA. Signed-in chat can choose xAI or OpenAI when both server keys are set.
        </p>
        <label className="field mode-select">
          Context mode
          <select
            value={mode}
            onChange={(event) => {
              const next = event.target.value as ChatMode
              setMode(next)
              saveJson('fl-chat-mode', next)
            }}
          >
            {MODES.map((item) => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
        </label>
        <div className="row mode-chips">
          {MODES.map((item) => (
            <button
              key={item.id}
              className={`chip ${mode === item.id ? 'active' : ''}`}
              onClick={() => {
                setMode(item.id)
                saveJson('fl-chat-mode', item.id)
              }}
            >
              {item.label}
            </button>
          ))}
          <button className={`chip ${showPolicy ? 'active' : ''}`} onClick={() => setShowPolicy((value) => !value)}>
            Policy
          </button>
        </div>

        <div className="row"><ServerAiStatus /></div>
        <div className="row voice-bar">
          <button className={`chip ${voiceOpen ? 'active' : ''}`} type="button" onClick={() => setVoiceOpen((value) => !value)}>
            Voice
          </button>
          <button className={`chip ${translateOpen ? 'active' : ''}`} type="button" onClick={() => setTranslateOpen((value) => !value)}>
            Translate
          </button>
          <span className="muted">{language.label}</span>
        </div>
        {voiceOpen && (
          <div className={compact ? undefined : 'translate-inline'}>
            <VoiceSettings compact={compact} />
          </div>
        )}
        {translateOpen && (
          <div className={compact ? undefined : 'translate-inline'}>
            <TranslatePanel />
          </div>
        )}

        <div className="banner warn stack">
          <strong>Assistant rules and transparency</strong>
          <p className="muted" style={{ margin: 0 }}>
            {compact
              ? 'Local v1 logic. Not a frontier model. Owner rule: U.S. law enforcement and U.S. military only, not foreign agencies or non-authorized entities. Not a government product.'
              : 'Local v1 logic in the browser. Not a self-training frontier model. If the server has an optional OpenAI or xAI key, signed-in chat may send the question and grounded notes to that provider.'}
          </p>
          {!compact && <p className="muted" style={{ margin: 0 }}>{OWNER_POLICY_SHORT}</p>}
          {worldMood.enabled && <p className="muted" style={{ margin: 0 }}>Simulated mood: {worldMood.gantry}. {MOOD_NOTE}</p>}
          {showPolicy && (
            <>
              <p className="muted" style={{ margin: 0 }}>{TRANSPARENCY_NOTE}</p>
              <p className="muted" style={{ margin: 0 }}>{DEFENSIVE_ONLY_NOTE}</p>
              <p className="muted" style={{ margin: 0 }}>
                This is the app owner&apos;s stated policy. GantryVane is not a government, law enforcement, or military product.
              </p>
            </>
          )}
          <div className="row">
            <button className="ghost" onClick={() => setShowPolicy((value) => !value)}>{showPolicy ? 'Hide policy details' : 'Policy details'}</button>
            <button className="ghost" onClick={onOpenPolicy}>Open full compliance policy</button>
          </div>
        </div>
        </div>

        {signedIn && availableProviders.length > 0 && (
          <div className="row" role="radiogroup" aria-label="Signed-in chat provider">
            {availableProviders.includes('xai') && (
              <button
                type="button"
                role="radio"
                aria-checked={llmProvider === 'xai'}
                className={`chip ${llmProvider === 'xai' ? 'active' : ''}`}
                onClick={() => {
                  setLlmProvider('xai')
                  saveJson('gv-llm-provider', 'xai')
                  setLlmNotice('A server-side xAI key is configured. This turn may send your question and the grounded notes used for the reply to xAI. The browser never receives the API key.')
                }}
              >
                xAI
              </button>
            )}
            {availableProviders.includes('openai') && (
              <button
                type="button"
                role="radio"
                aria-checked={llmProvider === 'openai'}
                className={`chip ${llmProvider === 'openai' ? 'active' : ''}`}
                onClick={() => {
                  setLlmProvider('openai')
                  saveJson('gv-llm-provider', 'openai')
                  setLlmNotice('A server-side OpenAI key is configured. This turn may send your question and the grounded notes used for the reply to OpenAI. The browser never receives the API key.')
                }}
              >
                OpenAI
              </button>
            )}
          </div>
        )}
        {signedIn && llmNotice ? <p className="muted llm-disclosure">{llmNotice}</p> : null}

        <div className="messages" ref={messagesRef}>
          {messages.length === 0 && (
            <div className="bubble assistant">
              Ask a question in the current mode. Replies come from local studio logic, calculators, and module guides.
              <p className="muted" dir={language.dir} style={{ margin: '8px 0 0' }}>{language.greeting}</p>
            </div>
          )}
          {messages.map((message, index) => {
            const learnedTitle = message.learnedTitle
            const marker = '\n\nLearned from your local memory: '
            const learnedAt = learnedTitle ? message.text.lastIndexOf(marker) : -1
            const body = learnedAt >= 0 ? message.text.slice(0, learnedAt) : message.text
            const counts = feedback[message.id]
            return (
            <div key={message.id} className={`bubble ${message.role}${message.speaker === 'reviewer' ? ' reviewer' : ''}`}>
              {message.role === 'assistant' && (
                <div className={`speaker-badge ${message.speaker === 'reviewer' ? 'reviewer' : 'gantryvane'}`} aria-label={message.speaker === 'reviewer' ? 'Vane Reviewer reply' : 'GantryVane AI reply'}>
                  {message.speaker === 'reviewer' ? 'Vane Reviewer' : 'GantryVane AI'}
                </div>
              )}
              {body}
              {learnedTitle && <div className="learned-badge">Learned from your local memory: {learnedTitle}</div>}
              <div className="row" style={{ marginTop: 8 }}>
                <button className="ghost" type="button" onClick={() => speakMessage(message)}>
                  {speakingId === message.id ? 'Stop' : 'Play'}
                </button>
                {message.role === 'assistant' && (
                  <>
                  <button
                    className="ghost"
                    type="button"
                    onClick={() => {
                      addLibraryItem({
                        title: message.text.slice(0, 48),
                        body: message.text,
                        category: categoryFromMode(message.mode),
                        source: 'chat',
                      })
                      setSavedNote('Saved this answer to the library.')
                    }}
                  >
                    Save to library
                  </button>
                  <button
                    className="ghost"
                    type="button"
                    onClick={() => {
                      const saved = saveNote({ title: message.text.slice(0, 48), body: message.text.slice(0, 2000), category: 'Ideas', author: 'AI', pinned: false, sourceRef: 'chat' })
                      recordEvent('Chat', 'Notes', 'Saved a chat reply as a note.')
                      setSavedNote(typeof saved === 'string' ? saved : 'Saved this answer to AI Notes.')
                    }}
                  >
                    Save as Note
                  </button>
                  <button
                    className="ghost"
                    type="button"
                    onClick={() => {
                      setFeedback(recordFeedback(message.id, 'helpful'))
                      setTeachNote('Marked helpful in this browser.')
                    }}
                  >
                    👍 Helpful{counts?.helpful ? ` (${counts.helpful})` : ''}
                  </button>
                  <button
                    className="ghost"
                    type="button"
                    onClick={() => {
                      const prior = messages[index - 1]
                      const question = prior?.role === 'user' ? prior.text : ''
                      setFeedback(recordFeedback(message.id, 'teach'))
                      setTeachId(message.id)
                      setTeachForm({
                        title: learnedTitle || question.slice(0, 80) || 'Improved answer',
                        keywords: question || learnedTitle || '',
                        answer: body,
                        category: 'General',
                      })
                      setTeachNote('')
                    }}
                  >
                    👎 Teach better answer{counts?.teach ? ` (${counts.teach})` : ''}
                  </button>
                  </>
                )}
              </div>
              {teachId === message.id && (
                <form
                  className="stack teach-editor"
                  onSubmit={(event) => {
                    event.preventDefault()
                    const keywords = parseKeywords(teachForm.keywords)
                    const problem = learnedProblem({ title: teachForm.title, keywords, answer: teachForm.answer, source: 'Chat feedback' })
                    if (problem) {
                      setTeachNote(problem)
                      return
                    }
                    const existing = learnedTitle ? loadLearned().find((entry) => entry.title === learnedTitle) : undefined
                    upsertLearned({
                      id: existing?.id,
                      title: teachForm.title.trim(),
                      keywords,
                      answer: teachForm.answer.trim(),
                      category: teachForm.category,
                      source: 'Chat feedback',
                      enabled: true,
                    })
                    setTeachId('')
                    setTeachNote('Saved the improved answer. Ask the same question again to see it.')
                  }}
                >
                  <strong>Teach a better answer</strong>
                  <label className="field">Title<input value={teachForm.title} onChange={(event) => setTeachForm((current) => ({ ...current, title: event.target.value }))} /></label>
                  <label className="field">Trigger Keywords / Phrases<input value={teachForm.keywords} onChange={(event) => setTeachForm((current) => ({ ...current, keywords: event.target.value }))} /></label>
                  <label className="field">Answer / Guidance<textarea value={teachForm.answer} onChange={(event) => setTeachForm((current) => ({ ...current, answer: event.target.value }))} /></label>
                  <label className="field">
                    Category
                    <select value={teachForm.category} onChange={(event) => setTeachForm((current) => ({ ...current, category: event.target.value as LearnCategory }))}>
                      {LEARN_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </label>
                  <div className="row">
                    <button className="primary" type="submit">Save improved answer</button>
                    <button className="ghost" type="button" onClick={() => setTeachId('')}>Cancel</button>
                  </div>
                </form>
              )}
            </div>
            )
          })}
          {savedNote && <p className="muted">{savedNote}</p>}
          {teachNote && <p className="muted">{teachNote}</p>}
          {voiceNote && <p className="muted">{voiceNote}</p>}
        </div>

        <div className="row suggestions">
          {suggestions.map((item) => (
            <button key={item} className="chip" onClick={() => send(item)}>{item}</button>
          ))}
        </div>

        {piiWarning && (
          <div className="banner danger stack">
            <strong>Personal information warning</strong>
            <p style={{ margin: 0 }}>{piiWarning}</p>
            <div className="row">
              <button className="ghost" type="button" onClick={() => setPiiWarning('')}>Edit message</button>
              <button className="primary" type="button" onClick={() => send(draft, true)}>Send redacted copy</button>
            </div>
          </div>
        )}

        <form
          className="composer"
          onSubmit={(event) => {
            event.preventDefault()
            send(draft)
          }}
        >
          <button
            className="ghost mic-btn"
            type="button"
            onClick={dictate}
            disabled={!recognitionSupported()}
            aria-label={listening ? 'Stop dictation' : 'Start dictation'}
          >
            {listening ? 'Stop mic' : 'Mic'}
          </button>
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={agentMode === 'reviewer' ? 'Ask Vane Reviewer to inspect a draft...' : agentMode === 'pair' ? 'Ask GantryVane AI and Vane Reviewer...' : 'Ask GantryVane...'}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                send(draft)
              }
            }}
          />
          <button className="primary" type="submit">Send</button>
        </form>
        {!recognitionSupported() && (
          <p className="muted" style={{ margin: 0 }}>Dictation is not supported in this browser. You can still type your message.</p>
        )}
        {!speechSupported() && (
          <p className="muted" style={{ margin: 0 }}>Browser read-aloud is not supported here. Signed-in server speech can still play when it is configured.</p>
        )}
        <button
          className="ghost clear-chat"
          type="button"
          onClick={() => {
            stopSpeech()
            setSpeakingId('')
            persist([])
          }}
        >
          Clear chat history
        </button>
      </section>

      {!compact && (voiceOpen || translateOpen) && (
        <aside className="translate-side stack">
          {voiceOpen && (
            <section className="panel">
              <VoiceSettings />
            </section>
          )}
          {translateOpen && <TranslatePanel />}
        </aside>
      )}

      {!compact && !voiceOpen && !translateOpen && (
        <aside className="panel stack">
          <h2 style={{ margin: 0 }}>Studio map</h2>
          <p className="muted">Each module is interactive. Chat can point you to the right workspace, and the modules do the calculations.</p>
          <div className="card">Code Lab: editors, templates, Bash, Python, JavaScript, TypeScript, C / C++, Rust, Go, Java, C#, SQL, Swift, Kotlin, and HTML/CSS builders, mini-language interpreter, and a Claude Code handoff brief.</div>
          <div className="card">AI-to-AI: local relay envelopes, approval gate, and hop guard. External AI connections are not connected.</div>
          <div className="card">Simulate: rover, EV, hover, and sandboxed code control.</div>
          <div className="card">Engineering: kinematics, EV range, hover physics.</div>
          <div className="card">Business: ideas, checklist, canvas, break-even.</div>
          <div className="card">Security: defensive scanner and checklists only.</div>
          <div className="card">Finance: sample balances and holdings only.</div>
          <div className="card">Connections: sample bank, brokerage, and phone hubs. No real credentials.</div>
          <div className="card">Teach GantryVane: local Q&A memory, not live neural-weight retraining.</div>
          <div className="card">Knowledge, Library, Devices, Plans, and Privacy are in the nav.</div>
        </aside>
      )}
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { tokenizeHighlight } from '../lib/highlight'
import { learnedProblem, parseKeywords, upsertLearned } from '../lib/learning'
import {
  PAIR_BANNER,
  PAIR_SESSIONS,
  WATCH_BANNER,
  WATCH_SESSIONS,
  lineDiff,
  pairRoleFor,
  sessionById,
} from '../lib/watchAiCode'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'

const SPEEDS = [0.5, 1, 2, 4] as const

function download(filename: string, text: string) {
  const blob = new Blob([text], { type: 'text/plain' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function WatchAiCodeHub() {
  const [pairMode, setPairMode] = useState(false)
  const sessions = pairMode ? PAIR_SESSIONS : WATCH_SESSIONS
  const [sessionId, setSessionId] = useState(WATCH_SESSIONS[0].id)
  const session = sessionById(sessionId, pairMode)
  const [stepIndex, setStepIndex] = useState(0)
  const [chars, setChars] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1)
  const [diffOn, setDiffOn] = useState(false)
  const [status, setStatus] = useState('')
  const step = session.steps[stepIndex] ?? session.steps[0]
  const role = pairRoleFor(step)
  const previous = stepIndex > 0 ? session.steps[stepIndex - 1].code : ''
  const shown = step.code.slice(0, chars)
  const lines = shown.split('\n')
  const activeLine = Math.max(0, lines.length - 1)
  const progress = session.steps.length <= 1 ? 0 : Math.round(((stepIndex + (step.code ? chars / Math.max(step.code.length, 1) : 1)) / session.steps.length) * 100)
  const finalCode = session.steps[session.steps.length - 1]?.code ?? ''
  const diffRows = useMemo(() => lineDiff(previous, step.code), [previous, step.code])

  useEffect(() => {
    setSessionId(pairMode ? PAIR_SESSIONS[0].id : WATCH_SESSIONS[0].id)
    setStepIndex(0)
    setChars(0)
    setPlaying(false)
    setStatus('')
  }, [pairMode])

  useEffect(() => {
    setStepIndex(0)
    setChars(0)
    setPlaying(false)
    setStatus('')
  }, [sessionId])

  useEffect(() => {
    if (!playing) return
    if (chars < step.code.length) {
      const timer = window.setTimeout(() => setChars((value) => Math.min(step.code.length, value + Math.max(1, Math.round(2 * speed)))), 40)
      return () => window.clearTimeout(timer)
    }
    if (stepIndex < session.steps.length - 1) {
      const timer = window.setTimeout(() => {
        setStepIndex((value) => value + 1)
        setChars(0)
      }, 700 / speed)
      return () => window.clearTimeout(timer)
    }
    setPlaying(false)
  }, [playing, chars, step.code.length, stepIndex, session.steps.length, speed])

  const jumpStep = (next: number) => {
    const index = Math.max(0, Math.min(session.steps.length - 1, next))
    setStepIndex(index)
    setChars(session.steps[index].code.length)
    setPlaying(false)
  }

  const saveWalkthrough = (pair: boolean) => {
    const body = session.steps.map((item, index) => `${index + 1}. ${pair ? `${pairRoleFor(item)} · ` : ''}${item.phase}: ${item.title}. ${item.explanation}`).join('\n')
    const saved = saveNote({
      title: `${pair ? 'Pair walkthrough' : 'Walkthrough'}: ${session.title}`.slice(0, 80),
      body: body.slice(0, 2000),
      category: 'Coding',
      author: 'User',
      pinned: false,
      sourceRef: 'watch-ai-code',
    })
    setStatus(typeof saved === 'string' ? saved : pair ? 'Saved pair walkthrough to AI Notes.' : 'Saved walkthrough to AI Notes.')
    recordEvent('Learning', 'Watch AI Code', `Saved ${pair ? 'pair ' : ''}walkthrough ${session.title}.`)
  }

  const teachStep = () => {
    const lesson = {
      title: `${session.title}: ${step.title}`.slice(0, 120),
      keywords: parseKeywords(`${session.language}, ${step.phase}, watch ai code`),
      answer: step.explanation.slice(0, 4000),
      category: 'Coding' as const,
      source: 'Watch AI Code',
      enabled: true,
    }
    const problem = learnedProblem(lesson)
    if (problem) {
      setStatus(problem)
      return
    }
    upsertLearned(lesson)
    setStatus('Added this step as a Q&A lesson in Teach GantryVane.')
    recordEvent('Learning', 'Watch AI Code', `Taught step ${step.title}.`)
  }

  return (
    <div className="stack">
      <div className="banner warn"><strong>{WATCH_BANNER}</strong></div>
      {pairMode && <div className="banner warn"><strong>{PAIR_BANNER}</strong></div>}
      <p className="muted">Free for Everyone — Open Independent Prototype. These replays are pre-authored classroom scripts. They do not stream a live model and they do not run a real shell.</p>
      <div className="row">
        <button className={`chip ${!pairMode ? 'active' : ''}`} onClick={() => setPairMode(false)}>Solo Walkthrough</button>
        <button className={`chip ${pairMode ? 'active' : ''}`} onClick={() => setPairMode(true)}>Pair Mode (Grok Prototype + GantryVane AI)</button>
      </div>
      <div className="row">
        {sessions.map((item) => (
          <button key={item.id} className={`chip ${session.id === item.id ? 'active' : ''}`} onClick={() => setSessionId(item.id)}>{pairMode ? item.title : item.language}</button>
        ))}
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>{session.title}</h2>
        <p>{session.summary}</p>
        {pairMode && <p className="evidence-badge">{role}</p>}
        <div className="row">
          <button className="primary" onClick={() => setPlaying((value) => !value)}>{playing ? 'Pause' : 'Play'}</button>
          <button className="ghost" onClick={() => jumpStep(stepIndex - 1)}>Step Back</button>
          <button className="ghost" onClick={() => jumpStep(stepIndex + 1)}>Step Forward</button>
          <button className="ghost" onClick={() => { setStepIndex(0); setChars(0); setPlaying(false) }}>Restart</button>
          {SPEEDS.map((item) => (
            <button key={item} className={`chip ${speed === item ? 'active' : ''}`} onClick={() => setSpeed(item)}>{item}×</button>
          ))}
          <button className={`chip ${diffOn ? 'active' : ''}`} onClick={() => setDiffOn((value) => !value)}>Diff {diffOn ? 'on' : 'off'}</button>
        </div>
        <label className="field">Progress scrubber
          <input type="range" min={0} max={session.steps.length - 1} value={stepIndex} onChange={(event) => jumpStep(Number(event.target.value))} />
        </label>
        <p className="muted">Step {stepIndex + 1} / {session.steps.length} · {progress}% · {step.phase}</p>
      </section>

      <div className="watch-grid">
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>{pairMode ? 'Pair Timeline' : 'Plan & Reasoning Stream'}</h2>
          {session.steps.map((item, index) => (
            <article className={`card stack ${index === stepIndex ? 'watch-active-card' : ''}`} key={`${session.id}-${item.phase}`}>
              {pairMode && <span className="evidence-badge">{pairRoleFor(item)}</span>}
              <strong>{item.phase}</strong>
              <span>{item.title}</span>
              <p style={{ margin: 0 }}>{item.explanation}</p>
              {index === stepIndex && (
                <button className="ghost" onClick={() => speakAloud(item.explanation, loadVoicePrefs())}>Read Aloud</button>
              )}
            </article>
          ))}
          <button className="ghost" onClick={() => stopSpeech()}>Stop reading</button>
        </section>

        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Live Typing Code Editor</h2>
          <p className="muted">{session.filename}</p>
          {pairMode && <p className="evidence-badge">Line attribution: {role}</p>}
          <div className="watch-editor" aria-label="Scripted code replay">
            {(diffOn ? diffRows : lines.map((text) => ({ text, kind: 'same' as const }))).map((row, index) => {
              const lineNumber = index + 1
              const fix = !diffOn && step.fixLines.includes(lineNumber)
              return (
                <div className={`watch-line ${!diffOn && index === activeLine ? 'active' : ''} ${row.kind === 'add' || fix ? 'diff-add' : ''} ${row.kind === 'del' ? 'diff-del' : ''}`} key={`${index}-${row.kind}-${row.text}`}>
                  <span className="watch-num">{lineNumber}</span>
                  <code>
                    {tokenizeHighlight(row.text).map((token, tokenIndex) => (
                      <span key={`${tokenIndex}-${token.kind}`} className={`tok-${token.kind}`}>{token.text}</span>
                    ))}
                    {!diffOn && index === activeLine && chars < step.code.length && <span className="watch-cursor">|</span>}
                  </code>
                </div>
              )
            })}
            {!shown && !diffOn && <div className="watch-line active"><span className="watch-num">1</span><code><span className="watch-cursor">|</span></code></div>}
          </div>
        </section>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Simulated Check / Test Console</h2>
        <p><span className="evidence-badge">{step.status}</span></p>
        <pre className="console">{step.console.join('\n')}</pre>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Interactive Actions</h2>
        <div className="row">
          <button className="primary" onClick={() => { download(session.filename, finalCode); setStatus('Downloaded the final scripted code.') }}>Download Final Code</button>
          <button className="ghost" onClick={() => saveWalkthrough(false)}>Save Walkthrough to AI Notes</button>
          {pairMode && <button className="ghost" onClick={() => saveWalkthrough(true)}>Save Pair Walkthrough to AI Notes</button>}
          <button className="ghost" onClick={() => speakAloud(step.explanation, loadVoicePrefs())}>Read Aloud</button>
          <button className="ghost" onClick={teachStep}>Add Step Q&A to Teach GantryVane</button>
          {pairMode && <button className="ghost" onClick={() => { window.location.hash = '#/grok-chat' }}>Open Handoff in Grok Bridge (#grok-chat)</button>}
        </div>
        <div className="row">
          <button className="ghost" onClick={() => { window.location.hash = '#/programming' }}>Open Programming</button>
          <button className="ghost" onClick={() => { window.location.hash = '#/machine-code' }}>Open Machine Code Lab</button>
          <button className="ghost" onClick={() => { window.location.hash = '#/grok-chat' }}>Open Grok Bridge</button>
          <button className="ghost" onClick={() => { window.location.hash = '#/programming?section=claude' }}>Open Claude Code handoff</button>
        </div>
        <p className="muted">Real live coding agents run outside this browser, on a developer machine or an approved external tool. This tab only replays scripted walkthroughs. The Claude Code handoff panel drafts a copy-ready brief and does not run that agent. Pair Mode is a labeled simulation, not a live Grok connection.</p>
        {status && <p className="muted">{status}</p>}
      </section>
    </div>
  )
}

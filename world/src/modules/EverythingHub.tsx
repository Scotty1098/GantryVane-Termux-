import { useEffect, useMemo, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import {
  EVERYTHING_GROUPS,
  EVERYTHING_NOTE,
  SIM_MODES,
  clamp,
  directoryRows,
  everythingCount,
  findSim,
  freshSim,
  stepSim,
  type EverythingGroup,
  type SimMode,
  type SimState,
} from '../lib/everythingHub'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Learning', author: 'User', pinned: false, sourceRef: 'everything' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

export function EverythingHub() {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<EverythingGroup | 'All'>('All')
  const [mode, setMode] = useState<SimMode>('wind')
  const [sliders, setSliders] = useState<[number, number, number]>([55, 40, 35])
  const [playing, setPlaying] = useState(false)
  const [hud, setHud] = useState('Ready')
  const [status, setStatus] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const playRef = useRef(false)
  const modeRef = useRef(mode)
  const sliderRef = useRef(sliders)
  const stateRef = useRef<SimState>(freshSim('wind'))
  const rows = useMemo(() => directoryRows(query, group), [query, group])
  const simHit = findSim(query)
  const active = SIM_MODES.find((item) => item.id === mode) ?? SIM_MODES[0]
  const snapshot = `${active.label}. ${hud}. ${EVERYTHING_NOTE}`

  useEffect(() => {
    playRef.current = playing
    modeRef.current = mode
    sliderRef.current = sliders
  }, [playing, mode, sliders])

  useEffect(() => {
    stateRef.current = freshSim(mode)
    setHud(stateRef.current.hud)
  }, [mode])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0
    let last = performance.now()
    let hudAt = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      if (playRef.current) stateRef.current = stepSim(modeRef.current, stateRef.current, sliderRef.current, dt)
      const ctx = canvas.getContext('2d')
      if (ctx) drawEverything(ctx, canvas, modeRef.current, stateRef.current, now)
      if (now - hudAt > 120) {
        hudAt = now
        setHud(stateRef.current.hud)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const jump = () => {
    if (simHit) {
      setMode(simHit.id)
      setStatus(`Opened simulator preset “${simHit.label}”.`)
      return
    }
    if (rows[0]) {
      window.location.hash = `#/${rows[0].tab.id}`
      return
    }
    setStatus('No matching tab or simulator yet. Save the topic idea if you want it noted.')
  }

  return (
    <div className="stack">
      <div className="banner warn"><strong>{EVERYTHING_NOTE}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. The Tab Library registry is the single source of truth for tabs.</p>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/tab-library' }}>Open Tab Library</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/notes' }}>Open Notes</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/learn?section=packs' }}>Open Lesson Packs</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/messages?section=announcements' }}>Open Announcements</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/watch-ai-code' }}>Open Watch AI Code</button>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Quick Topic Finder</h2>
        <label className="field">Search tabs or simulator presets
          <input value={query} onChange={(event) => setQuery(event.target.value.slice(0, 80))} placeholder="Search everything" />
        </label>
        <div className="row">
          <button className="primary" onClick={jump}>Jump to match</button>
          <button className="ghost" onClick={() => {
            const topic = query.trim()
            if (topic.length < 2) { setStatus('Enter a topic of at least 2 characters.'); return }
            setStatus(note('Everything Hub topic idea', `Topic idea: ${topic}. Saved because it was not opened as an existing match.`))
            recordEvent('Learning', 'Everything Hub', 'Saved a topic idea.')
          }}>Save New Topic Idea to AI Notes</button>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Master Directory</h2>
        <p>Total tabs: {everythingCount()} · Showing {rows.length}</p>
        <div className="row">
          <button className={`chip ${group === 'All' ? 'active' : ''}`} onClick={() => setGroup('All')}>All</button>
          {EVERYTHING_GROUPS.map((item) => (
            <button key={item} className={`chip ${group === item ? 'active' : ''}`} onClick={() => setGroup(item)}>{item}</button>
          ))}
        </div>
        <div className="grid grid-2">
          {rows.map((row) => (
            <article className="card stack" key={row.tab.id}>
              <strong>{row.tab.label}</strong>
              <span className="evidence-badge">{row.status}</span>
              <p className="muted" style={{ margin: 0 }}>{row.group} · {row.tab.blurb}</p>
              <button className="ghost" onClick={() => { window.location.hash = `#/${row.tab.id}` }}>Open {row.tab.label}</button>
            </article>
          ))}
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Universal Simulation Sandbox</h2>
        <span className="evidence-badge">Conceptual Educational Simulations</span>
        {mode === 'sir' && <p className="muted">Abstract Spread Curve is purely mathematical diffusion math, not medical advice.</p>}
        <div className="row">
          {SIM_MODES.map((item) => (
            <button key={item.id} className={`chip ${mode === item.id ? 'active' : ''}`} onClick={() => setMode(item.id)}>{item.label}</button>
          ))}
        </div>
        <canvas ref={canvasRef} className="world-canvas" width={640} height={300} aria-label="Everything simulation" />
        <div className="row">
          <button className="primary" onClick={() => setPlaying((value) => !value)}>{playing ? 'Pause' : 'Play'}</button>
          <button className="ghost" onClick={() => { stateRef.current = freshSim(mode); setHud(stateRef.current.hud); setPlaying(false) }}>Reset</button>
        </div>
        {active.sliders.map((label, index) => label ? (
          <label className="field" key={label}>{label} {Math.round(sliders[index])}
            <input type="range" min={0} max={100} value={sliders[index]} onChange={(event) => setSliders((current) => {
              const next: [number, number, number] = [...current]
              next[index] = clamp(Number(event.target.value), 0, 100)
              return next
            })} />
          </label>
        ) : null)}
        <div className="metric"><span>Live HUD</span><strong>{hud}</strong></div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Tools</h2>
        <div className="row">
          <button className="ghost" onClick={() => speakAloud(snapshot, loadVoicePrefs())}>Read Aloud</button>
          <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
          <button className="ghost" onClick={() => {
            setStatus(note('Everything Hub snapshot', snapshot))
            recordEvent('Learning', 'Everything Hub', 'Saved a snapshot.')
          }}>Save Snapshot to AI Notes</button>
        </div>
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

function drawEverything(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, mode: SimMode, state: SimState, now: number) {
  ctx.fillStyle = '#071018'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.strokeStyle = '#67e8f9'
  ctx.fillStyle = '#f0b429'
  if (mode === 'waves') {
    ctx.beginPath()
    for (let x = 0; x < canvas.width; x += 4) {
      const y = 150 + Math.sin(x * 0.04 * Math.max(state.a, 0.4) + now / 200) * Math.max(state.b, 12)
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  } else if (mode === 'circuit') {
    ctx.strokeRect(80, 80, 480, 140)
    const pulse = (now / 8) % 480
    ctx.beginPath()
    ctx.arc(80 + pulse, 80, 5, 0, Math.PI * 2)
    ctx.fill()
  } else if (mode === 'gas') {
    const count = Math.max(8, Math.round(state.b) || 16)
    for (let i = 0; i < count; i += 1) {
      const x = 40 + ((i * 47 + now / 10) % 560)
      const y = 40 + ((i * 29 + now / 14) % 220)
      ctx.beginPath()
      ctx.arc(x, y, 3, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (mode === 'ecosystem') {
    ctx.fillRect(80, 220 - state.a, 40, state.a)
    ctx.fillStyle = '#fb7185'
    ctx.fillRect(160, 220 - state.b * 1.4, 40, state.b * 1.4)
  } else if (mode === 'plates') {
    ctx.fillStyle = '#334155'
    ctx.fillRect(40, 160, 260, 80)
    ctx.fillRect(320 + state.b * 8, 150, 260, 90)
  } else if (mode === 'sir') {
    ctx.fillStyle = '#67e8f9'
    ctx.fillRect(80, 220 - state.a * 140, 50, state.a * 140)
    ctx.fillStyle = '#f0b429'
    ctx.fillRect(180, 220 - state.b * 140, 50, state.b * 140)
    ctx.fillStyle = '#34d399'
    ctx.fillRect(280, 220 - state.c * 140, 50, state.c * 140)
  } else if (mode === 'airflow') {
    for (let i = 0; i < 18; i += 1) {
      const x = (now / 8 + i * 36) % canvas.width
      const y = 80 + (i % 6) * 28 + Math.sin(i + now / 300) * 8
      ctx.fillRect(x, y, 10, 2)
    }
    ctx.strokeRect(300, 110, 40 + state.c / 4, 50)
  } else if (mode === 'weather') {
    ctx.fillStyle = '#67e8f9'
    ctx.fillRect(40, 240 - state.a * 80, 500, 12)
    ctx.fillStyle = '#94a3b8'
    ctx.beginPath()
    ctx.ellipse(320, 90, 40 + state.b * 50, 18, 0, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.fillRect(60, 180 - state.a * 8, 30, state.a * 8)
    ctx.fillRect(140, 180 - state.b * 8, 30, state.b * 8)
    ctx.fillRect(220, 180 - state.c * 6, 30, state.c * 6)
  }
  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText(state.hud.slice(0, 70), 16, 22)
}

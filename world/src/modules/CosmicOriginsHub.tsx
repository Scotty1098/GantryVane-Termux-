import { useEffect, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import {
  COMPOSITION,
  COSMIC_GUIDES,
  COSMIC_NOTE,
  EPOCHS,
  clamp,
  epochAt,
  epochProgress,
  formatCosmicAge,
  structureScore,
  type ViewScale,
} from '../lib/cosmicOrigins'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Space', author: 'User', pinned: false, sourceRef: 'cosmic-origins' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function teach(question: string, answer: string): string {
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(question), answer, category: 'General' as const, source: 'Cosmic Origins', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === draft.title)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  recordEvent('Space', 'Cosmic Origins', `Saved local Q&A: ${draft.title}`)
  return `Saved “${draft.title}” to local Chat memory.`
}

export function CosmicOriginsHub() {
  const [progress, setProgress] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [expansion, setExpansion] = useState(50)
  const [clumping, setClumping] = useState(55)
  const [darkEnergy, setDarkEnergy] = useState(60)
  const [view, setView] = useState<ViewScale>('grid')
  const [status, setStatus] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const progressRef = useRef(0)
  const playRef = useRef(false)
  const speedRef = useRef(1)
  const drawRef = useRef({ expansion, clumping, darkEnergy, view })
  const epoch = epochAt(progress)
  const structure = structureScore(expansion, clumping, darkEnergy)

  useEffect(() => {
    progressRef.current = progress
    playRef.current = playing
    speedRef.current = speed
    drawRef.current = { expansion, clumping, darkEnergy, view }
  }, [progress, playing, speed, expansion, clumping, darkEnergy, view])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0
    let last = performance.now()
    let lastHud = last
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      if (playRef.current) {
        const next = Math.min(1, progressRef.current + dt * 0.04 * speedRef.current)
        progressRef.current = next
        if (now - lastHud > 80 || next >= 1) {
          lastHud = now
          setProgress(next)
        }
        if (next >= 1) {
          playRef.current = false
          setPlaying(false)
        }
      }
      const ctx = canvas.getContext('2d')
      if (ctx) drawCosmos(ctx, canvas, progressRef.current, drawRef.current, now)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const inspect = (index: number) => {
    setPlaying(false)
    setProgress(epochProgress(index))
  }

  return (
    <div className="stack">
      <div className="banner warn"><strong>{COSMIC_NOTE}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. Mainstream observational cosmology sketch. No agency logos or affiliation. This page does not prove or disprove religious or philosophical beliefs.</p>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/measurements?section=galaxies' }}>Open Earth to Galaxies & Other Universes</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/space' }}>Open Space</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/terraforming' }}>Open Terraforming Lab</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/world?section=village' }}>Open Values & Traditions</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/world?section=village' }}>Open World Architect & Mythic Lore</button>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Cosmic Timeline Visualizer</h2>
        <canvas
          ref={canvasRef}
          className="world-canvas"
          width={640}
          height={360}
          aria-label="Cosmic timeline visualizer"
          onClick={(event) => {
            const canvas = canvasRef.current
            if (!canvas) return
            const rect = canvas.getBoundingClientRect()
            const x = ((event.clientX - rect.left) / rect.width) * canvas.width
            const index = Math.floor((x / canvas.width) * EPOCHS.length)
            inspect(clamp(index, 0, EPOCHS.length - 1))
          }}
        />
        <div className="row">
          <button className="primary" onClick={() => setPlaying((value) => !value)}>{playing ? 'Pause' : 'Play'}</button>
          <button className="ghost" onClick={() => { setPlaying(false); setProgress(0) }}>Reset</button>
          {[0.5, 1, 2, 4].map((item) => (
            <button key={item} className={`chip ${speed === item ? 'active' : ''}`} onClick={() => setSpeed(item)}>{item}×</button>
          ))}
        </div>
        <label className="field">Logarithmic time scrubber · {formatCosmicAge(progress)}
          <input type="range" min={0} max={1000} value={Math.round(progress * 1000)} onChange={(event) => { setPlaying(false); setProgress(Number(event.target.value) / 1000) }} />
        </label>
        <div className="row">
          {EPOCHS.map((item, index) => (
            <button key={item.id} className={`chip ${epoch.id === item.id ? 'active' : ''}`} onClick={() => inspect(index)}>{item.title}</button>
          ))}
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Epoch Telemetry HUD</h2>
        <div className="hud-grid">
          <div className="card">Age {epoch.ageLabel} · sketch {formatCosmicAge(progress)}</div>
          <div className="card">Temperature {epoch.tempK} · {epoch.tempEv}</div>
          <div className="card">State {epoch.state}</div>
          <div className="card">Scale factor {epoch.scaleFactor}</div>
        </div>
        <span className="evidence-badge">{epoch.badge}</span>
        <span className="evidence-badge">{epoch.epochLabel}</span>
        <p>{epoch.summary}</p>
        <div className="row">
          <button className="ghost" onClick={() => speakAloud(`${epoch.title}. ${epoch.summary}`, loadVoicePrefs())}>Read Aloud</button>
          <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
          <button className="ghost" onClick={() => {
            setStatus(note(epoch.title, `${epoch.ageLabel}. ${epoch.summary} Badge: ${epoch.badge}.`))
            recordEvent('Space', 'Cosmic Origins', `Saved epoch ${epoch.title}.`)
          }}>Save Epoch to AI Notes</button>
          <button className="ghost" onClick={() => setStatus(teach(epoch.title, epoch.summary))}>Add Q&A to Teach GantryVane</button>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Parameter Sandbox</h2>
        <p className="muted">Conceptual explorer only. These sliders change the sketch qualitatively. They are not a cosmological N-body calculation.</p>
        <label className="field">Expansion Rate {expansion}
          <input type="range" min={0} max={100} value={expansion} onChange={(event) => setExpansion(clamp(Number(event.target.value), 0, 100))} />
        </label>
        <label className="field">Dark Matter Clumping {clumping}
          <input type="range" min={0} max={100} value={clumping} onChange={(event) => setClumping(clamp(Number(event.target.value), 0, 100))} />
        </label>
        <label className="field">Dark Energy Acceleration {darkEnergy}
          <input type="range" min={0} max={100} value={darkEnergy} onChange={(event) => setDarkEnergy(clamp(Number(event.target.value), 0, 100))} />
        </label>
        <div className="row">
          <button className={`chip ${view === 'plasma' ? 'active' : ''}`} onClick={() => setView('plasma')}>Micro Plasma</button>
          <button className={`chip ${view === 'web' ? 'active' : ''}`} onClick={() => setView('web')}>Cosmic Web</button>
          <button className={`chip ${view === 'grid' ? 'active' : ''}`} onClick={() => setView('grid')}>Timeline Grid</button>
        </div>
        <p>Illustrative structure score: {structure} / 100. Higher clumping gathers the sketch; faster expansion and stronger late acceleration spread it out.</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Evidence Cards & Cosmic Composition</h2>
        {COSMIC_GUIDES.map((card) => (
          <article className="card stack" key={card.id}>
            <strong>{card.title}</strong>
            <p style={{ margin: 0 }}>{card.body}</p>
          </article>
        ))}
        <div className="hud-grid">
          {COMPOSITION.map((item) => (
            <article className="card stack" key={item.id}>
              <strong>{item.label}</strong>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${item.pct}%` }} /></div>
              <span>~{item.pct}% · {item.note}</span>
            </article>
          ))}
        </div>
        <p className="muted">Composition figures are approximate current ΛCDM model values, not a new measurement from this page.</p>
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

function drawCosmos(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  progress: number,
  params: { expansion: number; clumping: number; darkEnergy: number; view: ViewScale },
  now: number,
) {
  ctx.fillStyle = '#05070c'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const epoch = epochAt(progress)
  const index = EPOCHS.findIndex((item) => item.id === epoch.id)
  const stretch = 1 + progress * (1.4 + params.expansion / 80)
  if (params.view === 'grid' || epoch.id === 'inflation') {
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)'
    const gap = 18 * stretch
    for (let x = 0; x < canvas.width; x += gap) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, canvas.height)
      ctx.stroke()
    }
    for (let y = 0; y < canvas.height; y += gap) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(canvas.width, y)
      ctx.stroke()
    }
  }
  const count = params.view === 'plasma' ? 80 : 46
  for (let i = 0; i < count; i += 1) {
    const seed = i * 17.13
    const drift = (now / 1000) * (0.2 + params.expansion / 200)
    let x = ((Math.sin(seed) * 0.5 + 0.5) * canvas.width + drift * 20) % canvas.width
    let y = (Math.cos(seed * 1.7) * 0.5 + 0.5) * canvas.height
    if (index >= 5) {
      const pull = params.clumping / 140
      x = canvas.width / 2 + (x - canvas.width / 2) * (1 - pull) + Math.sin(seed + progress * 4) * 30
      y = canvas.height / 2 + (y - canvas.height / 2) * (1 - pull)
    }
    if (index >= 9) {
      x = canvas.width / 2 + (x - canvas.width / 2) * (1 + params.darkEnergy / 180)
      y = canvas.height / 2 + (y - canvas.height / 2) * (1 + params.darkEnergy / 220)
    }
    const hot = index <= 3
    ctx.fillStyle = epoch.id === 'cmb' ? '#f0b429' : hot ? '#fb7185' : index >= 7 ? '#d7e6ff' : '#94a3b8'
    ctx.beginPath()
    ctx.arc(x, y, hot ? 2.4 : index >= 6 ? 2.8 : 1.6, 0, Math.PI * 2)
    ctx.fill()
  }
  if (epoch.id === 'cmb') {
    ctx.fillStyle = 'rgba(240, 180, 41, 0.12)'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  if (epoch.id === 'solar') {
    ctx.strokeStyle = '#f0b429'
    ctx.beginPath()
    ctx.ellipse(canvas.width / 2, canvas.height / 2, 70, 28, 0.3, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText(`${epoch.title} · ${epoch.epochLabel}`, 12, 18)
  const slot = canvas.width / EPOCHS.length
  for (let i = 0; i < EPOCHS.length; i += 1) {
    ctx.fillStyle = i === index ? '#3dd6c6' : 'rgba(215,230,255,0.35)'
    ctx.fillRect(i * slot + 4, canvas.height - 16, slot - 8, 6)
  }
}

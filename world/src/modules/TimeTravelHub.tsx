import { useEffect, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import {
  BODIES,
  PARADOX_CARDS,
  SPEED_PRESETS,
  TIME_NOTE,
  bodyById,
  clamp,
  formatClock,
  gravitationalRatio,
  lengthFactor,
  lorentzGamma,
  safeBeta,
  safeRadius,
  scenarioSummary,
  tripResult,
  type BodyId,
  type TimeMode,
} from '../lib/timeTravel'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Learning', author: 'User', pinned: false, sourceRef: 'time-travel' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function teach(question: string, answer: string): string {
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(question), answer, category: 'General' as const, source: 'Time Travel Lab', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === draft.title)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  recordEvent('Learning', 'Time Travel Lab', `Saved local Q&A: ${draft.title}`)
  return `Saved “${draft.title}” to local Chat memory.`
}

function fmt(value: number, digits = 4): string {
  return Number.isFinite(value) ? value.toFixed(digits) : '—'
}

export function TimeTravelHub() {
  const [mode, setMode] = useState<TimeMode>('sr')
  const [beta, setBeta] = useState(0.9)
  const [bodyId, setBodyId] = useState<BodyId>('earth')
  const [radiusM, setRadiusM] = useState(6.371e6)
  const [earthYears, setEarthYears] = useState(10)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [earthClock, setEarthClock] = useState(0)
  const [shipClock, setShipClock] = useState(0)
  const [status, setStatus] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const playRef = useRef(false)
  const speedRef = useRef(1)
  const clockRef = useRef({ earth: 0, ship: 0 })
  const drawRef = useRef({ mode, beta, bodyId, radiusM })
  const gamma = lorentzGamma(beta)
  const grRatio = gravitationalRatio(bodyId, radiusM)
  const trip = tripResult(earthYears, beta)
  const badge = mode === 'wormhole' ? 'Theoretical / Unproven' : 'Established Physics'
  const summary = scenarioSummary(mode, beta, bodyId, radiusM, earthYears)

  useEffect(() => {
    playRef.current = playing
    speedRef.current = speed
    drawRef.current = { mode, beta, bodyId, radiusM }
  }, [playing, speed, mode, beta, bodyId, radiusM])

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
        const earthStep = dt * speedRef.current
        const shipStep = drawRef.current.mode === 'gr'
          ? earthStep * gravitationalRatio(drawRef.current.bodyId, drawRef.current.radiusM)
          : drawRef.current.mode === 'wormhole'
            ? earthStep
            : earthStep / lorentzGamma(drawRef.current.beta)
        clockRef.current = { earth: clockRef.current.earth + earthStep, ship: clockRef.current.ship + shipStep }
        if (now - lastHud > 80) {
          lastHud = now
          setEarthClock(clockRef.current.earth)
          setShipClock(clockRef.current.ship)
        }
      }
      const ctx = canvas.getContext('2d')
      if (ctx) drawTime(ctx, canvas, drawRef.current, clockRef.current.earth, now)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const chooseBody = (id: BodyId) => {
    const body = bodyById(id)
    setBodyId(id)
    setRadiusM(body.defaultRM)
  }

  return (
    <div className="stack">
      <div className="banner warn"><strong>{TIME_NOTE}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. Measured forward time dilation is established. Wormholes, exotic negative energy, and closed timelike curves are unproven. Paradox stories are fiction. No agency logos.</p>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/measurements' }}>Open Measurements</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/cosmic-origins' }}>Open Cosmic Origins</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/space-gps' }}>Open Space GPS</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/space' }}>Open Space</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/knowledge' }}>Open Knowledge Hub</button>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Time-Dilation & Spacetime Visualizer</h2>
        <div className="row">
          <button className={`chip ${mode === 'sr' ? 'active' : ''}`} onClick={() => setMode('sr')}>Special Relativity</button>
          <button className={`chip ${mode === 'gr' ? 'active' : ''}`} onClick={() => setMode('gr')}>Gravitational Time Dilation</button>
          <button className={`chip ${mode === 'wormhole' ? 'active' : ''}`} onClick={() => setMode('wormhole')}>Wormhole Concept</button>
        </div>
        <span className="evidence-badge">{badge}</span>
        {mode === 'sr' && <span className="evidence-badge">Twin Paradox — Established</span>}
        {mode === 'gr' && <span className="evidence-badge">General Relativity — Established</span>}
        {mode === 'wormhole' && <span className="evidence-badge">Theoretical / Unproven</span>}
        <canvas ref={canvasRef} className="world-canvas" width={640} height={360} aria-label="Time dilation and spacetime visualizer" />
        <div className="row">
          <button className="primary" onClick={() => setPlaying((value) => !value)}>{playing ? 'Pause' : 'Play'}</button>
          <button className="ghost" onClick={() => { setPlaying(false); clockRef.current = { earth: 0, ship: 0 }; setEarthClock(0); setShipClock(0) }}>Reset clocks</button>
          {[0.5, 1, 2, 4].map((item) => (
            <button key={item} className={`chip ${speed === item ? 'active' : ''}`} onClick={() => setSpeed(item)}>{item}×</button>
          ))}
        </div>
        <div className="hud-grid">
          <div className="card">Earth Clock {formatClock(earthClock)}</div>
          <div className="card">Traveler Clock {formatClock(shipClock)}</div>
          <div className="card">{mode === 'gr' ? `GR ratio ${fmt(grRatio, 6)}` : `Lorentz γ ${fmt(gamma, 6)}`}</div>
          <div className="card">{badge}</div>
        </div>

        {mode === 'sr' && (
          <>
            <div className="row">
              {SPEED_PRESETS.map((item) => (
                <button key={item.id} className={`chip ${Math.abs(beta - item.beta) < 1e-12 ? 'active' : ''}`} onClick={() => setBeta(safeBeta(item.beta))}>{item.label}</button>
              ))}
            </div>
            <label className="field">Speed {(safeBeta(beta) * 100).toFixed(4)}% c
              <input type="range" min={0} max={9995} value={Math.round(safeBeta(beta) * 10000)} onChange={(event) => setBeta(safeBeta(Number(event.target.value) / 10000))} />
            </label>
            <p>Length-contraction factor √(1 − v²/c²) = {fmt(lengthFactor(beta), 6)}. The ship sketch shortens along the direction of motion.</p>
          </>
        )}

        {mode === 'gr' && (
          <>
            <div className="row">
              {BODIES.map((item) => (
                <button key={item.id} className={`chip ${bodyId === item.id ? 'active' : ''}`} onClick={() => chooseBody(item.id)}>{item.name}</button>
              ))}
            </div>
            <label className="field">Clock radius {safeRadius(bodyId, radiusM).toExponential(3)} m · kept outside r_s {bodyById(bodyId).rsM.toExponential(3)} m
              <input
                type="range"
                min={0}
                max={1000}
                value={Math.round(((safeRadius(bodyId, radiusM) / (bodyById(bodyId).minRM * 8)) * 1000))}
                onChange={(event) => {
                  const body = bodyById(bodyId)
                  const floor = Math.max(body.rsM * 1.001, body.minRM)
                  setRadiusM(safeRadius(bodyId, floor + (Number(event.target.value) / 1000) * floor * 7))
                }}
              />
            </label>
            <p>Coordinate clock ratio t₀ / t_f = √(1 − r_s/r) = {fmt(grRatio, 6)}. A nearer clock runs slower. Light climbing out of a gravity well is redshifted.</p>
            <p className="muted">GPS satellites show a real net timing offset of about +38 µs/day from the combined general-relativity and special-relativity effects. That figure is an approximate operational correction, not a time-travel result.</p>
          </>
        )}

        {mode === 'wormhole' && (
          <p>This diagram is conceptual. A traversable wormhole would require exotic negative-energy matter that has not been shown to exist in usable amounts. Backward time travel through closed timelike curves remains hypothetical. The chronology protection conjecture suggests physics may forbid those paths. Nothing here is a demonstrated time machine.</p>
        )}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Forward Time-Travel Calculator</h2>
        <p className="muted">Forward time dilation only. This does not calculate a trip into the past.</p>
        <label className="field">Earth-frame trip duration {fmt(earthYears, 2)} years
          <input type="range" min={1} max={1000} value={Math.round(earthYears * 10)} onChange={(event) => setEarthYears(clamp(Number(event.target.value) / 10, 0.1, 100))} />
        </label>
        <label className="field">Speed {(safeBeta(beta) * 100).toFixed(4)}% c
          <input type="range" min={0} max={9995} value={Math.round(safeBeta(beta) * 10000)} onChange={(event) => setBeta(safeBeta(Number(event.target.value) / 10000))} />
        </label>
        <div className="hud-grid">
          <div className="card">Earth elapsed {fmt(trip.earthYears, 3)} yr</div>
          <div className="card">Ship elapsed {fmt(trip.shipYears, 3)} yr</div>
          <div className="card">Distance {fmt(trip.lightYears, 3)} ly</div>
          <div className="card">γ {fmt(trip.gamma, 6)}</div>
        </div>
        <p>Approaching the speed of light requires enormous energy. Kinetic energy grows with γ − 1 and rises without bound as v approaches c. This calculator does not size a real engine.</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Paradox & Timeline Concepts</h2>
        {PARADOX_CARDS.map((card) => (
          <article className="card stack" key={card.id}>
            <strong>{card.title}</strong>
            <span className="evidence-badge">{card.badge}</span>
            <p style={{ margin: 0 }}>{card.body}</p>
          </article>
        ))}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Scenario Tools</h2>
        <p>{summary}</p>
        <div className="row">
          <button className="ghost" onClick={() => speakAloud(summary, loadVoicePrefs())}>Read Aloud</button>
          <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
          <button className="ghost" onClick={() => {
            setStatus(note('Time Travel Lab scenario', summary))
            recordEvent('Learning', 'Time Travel Lab', 'Saved a relativity scenario.')
          }}>Save Scenario to AI Notes</button>
          <button className="ghost" onClick={() => setStatus(teach('Time Travel Lab scenario', summary))}>Add Q&A to Teach GantryVane</button>
        </div>
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

function drawTime(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  state: { mode: TimeMode; beta: number; bodyId: string; radiusM: number },
  earthClock: number,
  now: number,
) {
  ctx.fillStyle = '#071018'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  if (state.mode === 'sr') drawTwin(ctx, canvas, state.beta, earthClock)
  else if (state.mode === 'gr') drawGravity(ctx, canvas, state.bodyId, state.radiusM)
  else drawWormhole(ctx, canvas, now)
}

function drawTwin(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, beta: number, earthClock: number) {
  ctx.strokeStyle = 'rgba(125,211,252,0.35)'
  for (let x = 40; x < canvas.width; x += 40) {
    ctx.beginPath()
    ctx.moveTo(x, 40)
    ctx.lineTo(x, 300)
    ctx.stroke()
  }
  ctx.fillStyle = '#38bdf8'
  ctx.beginPath()
  ctx.arc(90, 180, 28, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText('Earth', 72, 224)
  const travel = (earthClock * 40) % 420
  const shipX = 160 + travel
  const shipW = 70 * lengthFactor(beta)
  ctx.fillStyle = '#f0b429'
  ctx.fillRect(shipX, 168, Math.max(8, shipW), 18)
  ctx.fillText('Traveler', shipX, 160)
  ctx.fillText(`v = ${(safeBeta(beta) * 100).toFixed(3)}% c · γ = ${lorentzGamma(beta).toFixed(4)}`, 16, 24)
}

function drawGravity(ctx: CanvasRenderingContext2D, _canvas: HTMLCanvasElement, bodyId: string, radiusM: number) {
  const body = bodyById(bodyId)
  const radius = safeRadius(bodyId, radiusM)
  const cx = 320
  const cy = 190
  ctx.strokeStyle = 'rgba(125,211,252,0.28)'
  for (let i = -6; i <= 6; i += 1) {
    ctx.beginPath()
    for (let x = 40; x <= 600; x += 8) {
      const dx = x - cx
      const warp = 28 / (1 + Math.abs(dx) / 40)
      const y = cy + i * 22 + Math.sign(i || 1) * warp * (body.id === 'blackhole' ? 1.6 : body.id === 'neutron' ? 1.2 : 0.4)
      if (x === 40) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  ctx.fillStyle = body.id === 'blackhole' ? '#020617' : '#f0b429'
  ctx.beginPath()
  ctx.arc(cx, cy, body.id === 'blackhole' ? 26 : 34, 0, Math.PI * 2)
  ctx.fill()
  const orbit = 50 + ((radius / (body.minRM * 8)) * 90)
  ctx.strokeStyle = '#67e8f9'
  ctx.beginPath()
  ctx.arc(cx, cy, Math.min(140, orbit), 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#fb7185'
  ctx.beginPath()
  ctx.arc(cx + Math.min(140, orbit), cy, 6, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText(`${body.name} · clock outside r_s · redshift hint`, 16, 24)
}

function drawWormhole(ctx: CanvasRenderingContext2D, _canvas: HTMLCanvasElement, now: number) {
  ctx.strokeStyle = '#67e8f9'
  ctx.beginPath()
  ctx.moveTo(40, 120)
  ctx.bezierCurveTo(180, 40, 220, 280, 320, 180)
  ctx.bezierCurveTo(420, 80, 460, 300, 600, 220)
  ctx.stroke()
  ctx.strokeStyle = '#f0b429'
  ctx.beginPath()
  ctx.ellipse(320, 180, 36, 18 + Math.sin(now / 400) * 2, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText('Folded spacetime concept · not a working passage', 16, 24)
  ctx.fillText('Exotic negative energy remains unproven', 180, 320)
}

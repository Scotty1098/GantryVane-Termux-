import { useEffect, useMemo, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import {
  HOVER_CHECKS,
  HOVER_HONESTY,
  HOVER_MATRIX,
  HOVER_NOTE,
  HOVER_TERRAINS,
  HOVER_VEHICLES,
  batteryRuntimeMin,
  bodyThrustToWeight,
  clamp,
  cushionPressurePa,
  diskLoadingPa,
  freshHoverSim,
  hoverSummary,
  idealHoverPowerW,
  stabilityBadge,
  stepHoverSim,
  terrainHeight,
  type HoverSimParams,
  type HoverSimState,
  type HoverTerrainId,
  type HoverVehicleId,
} from '../lib/hoverPhysics'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'
import { PresetBar } from '../components/PresetBar'

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Learning', author: 'User', pinned: false, sourceRef: 'hover-vehicles' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function teach(question: string, answer: string): string {
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(question), answer, category: 'Engineering' as const, source: 'Hover Vehicles', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === draft.title)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  recordEvent('Learning', 'Hover Vehicles', `Saved local Q&A: ${draft.title}`)
  return `Saved “${draft.title}” to local Chat memory.`
}

function fmt(value: number, digits = 2): string {
  return Number.isFinite(value) ? value.toFixed(digits) : '—'
}

export function HoverVehiclesHub() {
  const [vehicle, setVehicle] = useState<HoverVehicleId>('evtol')
  const [terrain, setTerrain] = useState<HoverTerrainId>('flat')
  const [targetHeight, setTargetHeight] = useState(2.4)
  const [massKg, setMassKg] = useState(420)
  const [powerLimit, setPowerLimit] = useState(80)
  const [speed, setSpeed] = useState(8)
  const [gust, setGust] = useState(false)
  const [kp, setKp] = useState(1.6)
  const [ki, setKi] = useState(0.2)
  const [kd, setKd] = useState(0.7)
  const [batteryKwh, setBatteryKwh] = useState(18)
  const [forceN, setForceN] = useState(1800)
  const [area, setArea] = useState(6.5)
  const [thrustN, setThrustN] = useState(6200)
  const [diskArea, setDiskArea] = useState(4.5)
  const [playing, setPlaying] = useState(false)
  const [status, setStatus] = useState('')
  const [hud, setHud] = useState<HoverSimState>(() => freshHoverSim({ vehicle: 'evtol', terrain: 'flat', targetHeight: 2.4, massKg: 420, powerLimit: 80, speed: 8, gust: false, kp: 1.6, ki: 0.2, kd: 0.7, batteryKwh: 18 }))
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const playRef = useRef(false)
  const paramsRef = useRef<HoverSimParams>({ vehicle, terrain, targetHeight, massKg, powerLimit, speed, gust, kp, ki, kd, batteryKwh })
  const stateRef = useRef(hud)
  const traceRef = useRef<{ alt: number; target: number }[]>([])

  const params: HoverSimParams = { vehicle, terrain, targetHeight, massKg, powerLimit, speed, gust, kp, ki, kd, batteryKwh }
  const pressure = cushionPressurePa(forceN, area)
  const loading = diskLoadingPa(thrustN, diskArea)
  const hoverPower = idealHoverPowerW(thrustN, diskArea)
  const runtime = batteryRuntimeMin(batteryKwh, hud.powerKw)
  const summary = hoverSummary(params, hud)
  const badge = stabilityBadge(hud, params)
  const vehicleBadge = HOVER_VEHICLES.find((item) => item.id === vehicle)?.badge ?? 'Proven Technologies'

  const twr = useMemo(() => ({
    earth: bodyThrustToWeight(thrustN, massKg, 'earth'),
    moon: bodyThrustToWeight(thrustN, massKg, 'moon'),
    mars: bodyThrustToWeight(thrustN, massKg, 'mars'),
  }), [thrustN, massKg])

  useEffect(() => {
    playRef.current = playing
    paramsRef.current = params
  }, [playing, vehicle, terrain, targetHeight, massKg, powerLimit, speed, gust, kp, ki, kd, batteryKwh])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0
    let last = performance.now()
    let hudAt = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      if (playRef.current) stateRef.current = stepHoverSim(stateRef.current, paramsRef.current, dt)
      const ground = terrainHeight(paramsRef.current.terrain, stateRef.current.x, stateRef.current.time)
      traceRef.current = [...traceRef.current, { alt: stateRef.current.alt, target: ground + paramsRef.current.targetHeight }].slice(-80)
      const ctx = canvas.getContext('2d')
      if (ctx) drawHover(ctx, canvas, stateRef.current, paramsRef.current, traceRef.current)
      if (now - hudAt > 120) {
        hudAt = now
        setHud(stateRef.current)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const reset = () => {
    const next = freshHoverSim(params)
    stateRef.current = next
    traceRef.current = []
    setHud(next)
    setPlaying(false)
  }

  return (
    <div className="stack">
      <div className="banner warn"><strong>{HOVER_NOTE}</strong></div>
      <div className="banner"><strong>{HOVER_HONESTY}</strong></div>
      <PresetBar
        tabId="hover-vehicles"
        payload={{ vehicle, terrain, targetHeight, massKg, powerLimit, speed, gust, kp, ki, kd, batteryKwh, forceN, area, thrustN, diskArea }}
        onLoad={(payload) => {
          if (payload.vehicle === 'cushion' || payload.vehicle === 'evtol' || payload.vehicle === 'maglev' || payload.vehicle === 'wig') setVehicle(payload.vehicle)
          if (payload.terrain === 'flat' || payload.terrain === 'hills' || payload.terrain === 'water' || payload.terrain === 'steps' || payload.terrain === 'guideway') setTerrain(payload.terrain)
          if (typeof payload.targetHeight === 'number') setTargetHeight(payload.targetHeight)
          if (typeof payload.massKg === 'number') setMassKg(payload.massKg)
          if (typeof payload.powerLimit === 'number') setPowerLimit(payload.powerLimit)
          if (typeof payload.speed === 'number') setSpeed(payload.speed)
          if (typeof payload.gust === 'boolean') setGust(payload.gust)
          if (typeof payload.kp === 'number') setKp(payload.kp)
          if (typeof payload.ki === 'number') setKi(payload.ki)
          if (typeof payload.kd === 'number') setKd(payload.kd)
          if (typeof payload.batteryKwh === 'number') setBatteryKwh(payload.batteryKwh)
          if (typeof payload.forceN === 'number') setForceN(payload.forceN)
          if (typeof payload.area === 'number') setArea(payload.area)
          if (typeof payload.thrustN === 'number') setThrustN(payload.thrustN)
          if (typeof payload.diskArea === 'number') setDiskArea(payload.diskArea)
        }}
      />
      <p className="muted">Free for Everyone — Open Independent Prototype. Zero weapons, zero military targeting, and no official company logos.</p>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/battery-lab' }}>Open Battery Lab</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/rockets' }}>Open Rockets</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/machine-code' }}>Open Machine Code Lab</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/math' }}>Open Mathematics</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/hub?section=hover' }}>Open Robotics / EV Hub</button>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Hover Simulation</h2>
        <span className="evidence-badge">{vehicleBadge}</span>
        <div className="row">
          {HOVER_VEHICLES.map((item) => (
            <button key={item.id} className={`chip ${vehicle === item.id ? 'active' : ''}`} onClick={() => setVehicle(item.id)}>{item.label}</button>
          ))}
        </div>
        <div className="row">
          {HOVER_TERRAINS.map((item) => (
            <button key={item.id} className={`chip ${terrain === item.id ? 'active' : ''}`} onClick={() => setTerrain(item.id)}>{item.label}</button>
          ))}
        </div>
        <canvas ref={canvasRef} className="world-canvas" width={640} height={360} aria-label="Hover simulation" />
        <div className="row">
          <button className="primary" onClick={() => setPlaying((value) => !value)}>{playing ? 'Pause' : 'Play'}</button>
          <button className="ghost" onClick={reset}>Reset</button>
          <button className={`chip ${gust ? 'active' : ''}`} onClick={() => setGust((value) => !value)}>{gust ? 'Crosswind / Gust on' : 'Crosswind / Gust off'}</button>
        </div>
        <label className="field">Target Hover Height {targetHeight.toFixed(2)} m
          <input type="range" min={0.1} max={12} step={0.1} value={targetHeight} onChange={(event) => setTargetHeight(clamp(Number(event.target.value), 0.1, 12))} />
        </label>
        <label className="field">Vehicle Mass {Math.round(massKg)} kg
          <input type="range" min={20} max={4000} value={massKg} onChange={(event) => setMassKg(clamp(Number(event.target.value), 20, 4000))} />
        </label>
        <label className="field">Power / Cushion Limit {Math.round(powerLimit)}%
          <input type="range" min={10} max={100} value={powerLimit} onChange={(event) => setPowerLimit(clamp(Number(event.target.value), 10, 100))} />
        </label>
        <label className="field">Forward Speed {speed.toFixed(1)} m/s
          <input type="range" min={0} max={30} step={0.5} value={speed} onChange={(event) => setSpeed(clamp(Number(event.target.value), 0, 30))} />
        </label>
        <label className="field">Kp {kp.toFixed(2)}
          <input type="range" min={0} max={6} step={0.05} value={kp} onChange={(event) => setKp(clamp(Number(event.target.value), 0, 6))} />
        </label>
        <label className="field">Ki {ki.toFixed(2)}
          <input type="range" min={0} max={2} step={0.05} value={ki} onChange={(event) => setKi(clamp(Number(event.target.value), 0, 2))} />
        </label>
        <label className="field">Kd {kd.toFixed(2)}
          <input type="range" min={0} max={4} step={0.05} value={kd} onChange={(event) => setKd(clamp(Number(event.target.value), 0, 4))} />
        </label>
        <div className="grid grid-2">
          <div className="metric"><span>Altitude</span><strong>{fmt(hud.alt)} m</strong></div>
          <div className="metric"><span>Vertical velocity</span><strong>{fmt(hud.vel)} m/s</strong></div>
          <div className="metric"><span>Pitch / tilt</span><strong>{fmt(hud.pitch, 1)}°</strong></div>
          <div className="metric"><span>Power draw</span><strong>{fmt(hud.powerKw, 1)} kW</strong></div>
          <div className="metric"><span>Estimated runtime</span><strong>{fmt(runtime, 0)} min</strong></div>
          <div className="metric"><span>Stability</span><strong>{badge}</strong></div>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Hover Calculators</h2>
        <p className="muted">Cushion pressure and the sandbox PID step reuse the same helpers as Engineering Hub and Simulate. Figures are educational estimates.</p>
        <label className="field">Force N<input type="number" value={forceN} onChange={(event) => setForceN(clamp(Number(event.target.value), 0, 1e7))} /></label>
        <label className="field">Cushion area m²<input type="number" step={0.1} value={area} onChange={(event) => setArea(clamp(Number(event.target.value), 0, 500))} /></label>
        <div className="metric"><span>Cushion pressure P = F/A</span><strong>{fmt(pressure, 1)} Pa</strong></div>
        <label className="field">Total thrust N<input type="number" value={thrustN} onChange={(event) => setThrustN(clamp(Number(event.target.value), 0, 1e7))} /></label>
        <label className="field">Rotor disk area m²<input type="number" step={0.1} value={diskArea} onChange={(event) => setDiskArea(clamp(Number(event.target.value), 0, 200))} /></label>
        <div className="metric"><span>Disk loading</span><strong>{fmt(loading, 1)} Pa</strong></div>
        <div className="metric"><span>Ideal rotor hover power</span><strong>{fmt(hoverPower / 1000, 2)} kW</strong></div>
        <div className="metric"><span>Thrust-to-weight Earth / Moon / Mars</span><strong>{fmt(twr.earth)} / {fmt(twr.moon)} / {fmt(twr.mars)}</strong></div>
        <label className="field">Battery energy kWh<input type="number" step={0.1} value={batteryKwh} onChange={(event) => setBatteryKwh(clamp(Number(event.target.value), 0.1, 500))} /></label>
        <div className="metric"><span>Battery runtime at current draw</span><strong>{fmt(runtime, 0)} min</strong></div>
        <button className="ghost" onClick={() => { window.location.hash = '#/battery-lab' }}>Open Battery Lab runtime tools</button>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Technology Comparison Matrix</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Technology</th><th>Lift</th><th>Surface</th><th>Efficiency</th><th>Notes</th><th>Maturity</th></tr>
            </thead>
            <tbody>
              {HOVER_MATRIX.map((row) => (
                <tr key={row.id}>
                  <td>{row.name}<br /><span className="evidence-badge">{row.badge}</span></td>
                  <td>{row.lift}</td>
                  <td>{row.surface}</td>
                  <td>{row.efficiency}</td>
                  <td>{row.notes}</td>
                  <td>{row.maturity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Anatomy & Safety Checklist</h2>
        {HOVER_CHECKS.map((item) => <div className="card" key={item}>{item}</div>)}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Scenario Tools</h2>
        <p>{summary}</p>
        <div className="row">
          <button className="ghost" onClick={() => speakAloud(summary, loadVoicePrefs())}>Read Aloud</button>
          <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
          <button className="ghost" onClick={() => {
            setStatus(note('Hover Vehicles config', summary))
            recordEvent('Learning', 'Hover Vehicles', 'Saved a hover config.')
          }}>Save Config to AI Notes</button>
          <button className="ghost" onClick={() => setStatus(teach('Hover Vehicles config', summary))}>Add Q&A to Teach GantryVane</button>
        </div>
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

function drawHover(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  state: HoverSimState,
  params: HoverSimParams,
  trace: { alt: number; target: number }[],
) {
  ctx.fillStyle = '#071018'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.strokeStyle = '#67e8f9'
  ctx.beginPath()
  for (let x = 0; x <= canvas.width; x += 8) {
    const worldX = state.x + (x - 80) / 18
    const ground = terrainHeight(params.terrain, worldX, state.time)
    const y = 280 - ground * 28
    if (x === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  const ground = terrainHeight(params.terrain, state.x, state.time)
  const y = 280 - (state.alt - ground) * 28 - ground * 28
  ctx.save()
  ctx.translate(120, y)
  ctx.rotate((state.pitch * Math.PI) / 180)
  ctx.fillStyle = '#f0b429'
  ctx.fillRect(-28, -8, 56, 16)
  ctx.restore()
  ctx.strokeStyle = 'rgba(215,230,255,0.35)'
  ctx.strokeRect(430, 16, 190, 90)
  ctx.strokeStyle = '#f0b429'
  ctx.beginPath()
  trace.forEach((point, index) => {
    const x = 430 + (index / 80) * 190
    const yTrace = 96 - clamp(point.alt, 0, 14) * 5
    if (index === 0) ctx.moveTo(x, yTrace)
    else ctx.lineTo(x, yTrace)
  })
  ctx.stroke()
  ctx.strokeStyle = '#67e8f9'
  ctx.beginPath()
  trace.forEach((point, index) => {
    const x = 430 + (index / 80) * 190
    const yTrace = 96 - clamp(point.target, 0, 14) * 5
    if (index === 0) ctx.moveTo(x, yTrace)
    else ctx.lineTo(x, yTrace)
  })
  ctx.stroke()
  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText('Altitude vs target', 438, 30)
  ctx.fillText('Conceptual hover sketch', 16, 22)
}

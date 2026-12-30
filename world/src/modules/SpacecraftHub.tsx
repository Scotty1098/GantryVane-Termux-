import { useEffect, useMemo, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { SpaceportSync } from './SpaceportSync'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import { loadJson, saveJson, uid } from '../lib/storage'
import {
  CRAFT_PRESETS,
  CRAFT_SLOTS,
  SPACECRAFT_NOTE,
  SPACECRAFT_SAFETY,
  craftBudget,
  craftMarkdown,
  craftProblem,
  craftSummary,
  defaultBuild,
  freshFlight,
  modulesFor,
  parseCraftImport,
  sanitizeBuild,
  selectedModules,
  stepFlight,
  type CraftBuild,
  type CraftSlot,
  type FlightState,
  type SavedCraft,
  type TestScenario,
} from '../lib/spacecraft'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'
import { PresetBar } from '../components/PresetBar'

const SAVE_KEY = 'fl-spacecraft-fleet'

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Space', author: 'User', pinned: false, sourceRef: 'spacecraft' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function teach(question: string, answer: string): string {
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(question), answer, category: 'Engineering' as const, source: 'Spacecraft Builder', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === draft.title)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  recordEvent('Learning', 'Spacecraft Builder', `Saved local Q&A: ${draft.title}`)
  return `Saved “${draft.title}” to local Chat memory.`
}

function download(filename: string, text: string, type: string) {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function fmt(value: number, digits = 1): string {
  return Number.isFinite(value) ? value.toFixed(digits) : '—'
}

const SCENARIOS: { id: TestScenario; label: string }[] = [
  { id: 'orbit', label: 'Orbital Burn & Transfer' },
  { id: 'docking', label: 'Docking Approach' },
  { id: 'reentry', label: 'Atmospheric Re-Entry Test' },
  { id: 'cruise', label: 'Deep-Space Cruise & Power Test' },
]

export function SpacecraftHub() {
  const [name, setName] = useState('LEO Crew Capsule')
  const [build, setBuild] = useState<CraftBuild>(() => defaultBuild())
  const [scenario, setScenario] = useState<TestScenario>('orbit')
  const [playing, setPlaying] = useState(false)
  const [saved, setSaved] = useState<SavedCraft[]>(() => loadJson<SavedCraft[]>(SAVE_KEY, []).map((item) => ({ ...item, build: sanitizeBuild(item.build) })))
  const [importText, setImportText] = useState('')
  const [status, setStatus] = useState('')
  const [flight, setFlight] = useState<FlightState>(() => freshFlight(defaultBuild(), 'orbit'))
  const blueprintRef = useRef<HTMLCanvasElement | null>(null)
  const flightRef = useRef<HTMLCanvasElement | null>(null)
  const playRef = useRef(false)
  const buildRef = useRef(build)
  const scenarioRef = useRef(scenario)
  const stateRef = useRef(flight)

  const budget = useMemo(() => craftBudget(build), [build])
  const summary = craftSummary(name.trim() || 'Untitled craft', build)

  useEffect(() => {
    playRef.current = playing
    buildRef.current = build
    scenarioRef.current = scenario
  }, [playing, build, scenario])

  useEffect(() => {
    const canvas = blueprintRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (ctx) drawBlueprint(ctx, canvas, build)
  }, [build])

  useEffect(() => {
    const canvas = flightRef.current
    if (!canvas) return
    let frame = 0
    let last = performance.now()
    let hudAt = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      if (playRef.current) stateRef.current = stepFlight(stateRef.current, buildRef.current, scenarioRef.current, dt)
      const ctx = canvas.getContext('2d')
      if (ctx) drawFlight(ctx, canvas, stateRef.current, scenarioRef.current, buildRef.current)
      if (now - hudAt > 120) {
        hudAt = now
        setFlight(stateRef.current)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const persist = (next: SavedCraft[]) => {
    setSaved(next)
    saveJson(SAVE_KEY, next)
  }

  const resetFlight = () => {
    const next = freshFlight(build, scenario)
    stateRef.current = next
    setFlight(next)
    setPlaying(false)
  }

  const setSlot = (slot: CraftSlot, id: string) => {
    setBuild((current) => sanitizeBuild({ ...current, [slot]: id }))
  }

  return (
    <div className="stack">
      <div className="banner warn"><strong>{SPACECRAFT_NOTE}</strong></div>
      <PresetBar tabId="spacecraft" payload={{ name, build, scenario }} onLoad={(payload) => {
        if (typeof payload.name === 'string') setName(payload.name.slice(0, 80))
        if (payload.build && typeof payload.build === 'object') setBuild(sanitizeBuild(payload.build as Partial<CraftBuild>))
        if (payload.scenario === 'orbit' || payload.scenario === 'docking' || payload.scenario === 'reentry' || payload.scenario === 'cruise') setScenario(payload.scenario)
      }} />
      <div className="banner danger"><strong>{SPACECRAFT_SAFETY}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. Generic civilian modules only. No official agency or company logos.</p>
      <SpaceportSync place="Spacecraft" />
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/rockets' }}>Open Rockets</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/satellites' }}>Open Satellites</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/space-gps' }}>Open Space GPS</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/battery-lab' }}>Open Battery Lab</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/terraforming' }}>Open Terraforming Lab</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/measurements' }}>Open Measurements</button>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Modular Assembly</h2>
        <div className="row">
          {CRAFT_PRESETS.map((preset) => (
            <button key={preset.id} className="chip" onClick={() => { setName(preset.name); setBuild(sanitizeBuild(preset.build)) }}>{preset.name}</button>
          ))}
        </div>
        <label className="field">Craft name<input value={name} maxLength={60} onChange={(event) => setName(event.target.value.slice(0, 60))} /></label>
        {CRAFT_SLOTS.map((slot) => (
          <label className="field" key={slot.id}>{slot.label}
            <select value={build[slot.id]} onChange={(event) => setSlot(slot.id, event.target.value)}>
              {modulesFor(slot.id).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        ))}
        <canvas ref={blueprintRef} className="world-canvas" width={640} height={280} aria-label="Spacecraft blueprint" />
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Engineering Budget</h2>
        <div className="grid grid-2">
          <div className="metric"><span>Dry mass</span><strong>{fmt(budget.dryKg, 0)} kg</strong></div>
          <div className="metric"><span>Propellant mass</span><strong>{fmt(budget.propKg, 0)} kg</strong></div>
          <div className="metric"><span>Wet mass</span><strong>{fmt(budget.wetKg, 0)} kg</strong></div>
          <div className="metric"><span>Mass ratio</span><strong>{fmt(budget.massRatio, 3)}</strong></div>
          <div className="metric"><span>Tsiolkovsky Δv</span><strong>{fmt(budget.deltaV, 0)} m/s</strong></div>
          <div className="metric"><span>TWR Earth / Moon / Mars</span><strong>{fmt(budget.twrEarth, 2)} / {fmt(budget.twrMoon, 2)} / {fmt(budget.twrMars, 2)}</strong></div>
          <div className="metric"><span>Power generated / load</span><strong>{fmt(budget.powerGenW, 0)} W / {fmt(budget.powerLoadW, 0)} W</strong></div>
          <div className="metric"><span>Shielding / thermal</span><strong>{fmt(budget.shield, 0)} / {fmt(budget.thermal, 0)}</strong></div>
        </div>
        {budget.powerDeficit && <p className="banner warn">Power deficit: load exceeds generation on this concept.</p>}
        <span className="evidence-badge">Mission Reach: {budget.reach}</span>
        <p className="muted">Delta-v uses the shared Rockets Tsiolkovsky helper. Reach badges are illustrative teaching labels.</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Flight & Test Simulation</h2>
        <div className="row">
          {SCENARIOS.map((item) => (
            <button key={item.id} className={`chip ${scenario === item.id ? 'active' : ''}`} onClick={() => { setScenario(item.id); const next = freshFlight(build, item.id); stateRef.current = next; setFlight(next); setPlaying(false) }}>{item.label}</button>
          ))}
        </div>
        <canvas ref={flightRef} className="world-canvas" width={640} height={320} aria-label="Spacecraft flight test" />
        <div className="row">
          <button className="primary" onClick={() => setPlaying((value) => !value)}>{playing ? 'Pause' : 'Play'}</button>
          <button className="ghost" onClick={resetFlight}>Reset</button>
        </div>
        <div className="grid grid-2">
          <div className="metric"><span>Altitude / distance</span><strong>{scenario === 'cruise' ? `${fmt(flight.distance, 2)} AU` : scenario === 'docking' ? `${fmt(flight.distance, 1)} m` : `${fmt(flight.altitudeKm, 1)} km`}</strong></div>
          <div className="metric"><span>Velocity</span><strong>{fmt(flight.velocity, 2)} {scenario === 'docking' ? 'm/s' : 'km/s'}</strong></div>
          <div className="metric"><span>Remaining Δv</span><strong>{fmt(flight.deltaVLeft, 0)} m/s</strong></div>
          <div className="metric"><span>Propellant</span><strong>{fmt(flight.propPct, 0)}%</strong></div>
          <div className="metric"><span>Power balance</span><strong>{fmt(flight.powerGenW - flight.powerLoadW, 0)} W</strong></div>
          <div className="metric"><span>Thermal index</span><strong>{fmt(flight.thermal, 2)}</strong></div>
        </div>
        <p>{flight.debrief}</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Saved Fleet Shelf</h2>
        <div className="row">
          <button className="ghost" onClick={() => {
            const problem = craftProblem(name, build)
            if (problem) { setStatus(problem); return }
            persist([{ id: uid('craft'), name: name.trim(), build: sanitizeBuild(build) }, ...saved].slice(0, 16))
            setStatus(`Saved “${name.trim()}”.`)
          }}>Save craft</button>
          <button className="ghost" onClick={() => download('gantryvane-spacecraft.json', JSON.stringify({ format: 'gantryvane-spacecraft', version: 1, name: name.trim() || 'Spacecraft', build }, null, 2), 'application/json')}>Export JSON</button>
          <button className="ghost" onClick={() => download('gantryvane-spacecraft-spec.md', craftMarkdown(name.trim() || 'Spacecraft', build), 'text/markdown')}>Download spec sheet</button>
        </div>
        <label className="field">Import JSON<textarea value={importText} onChange={(event) => setImportText(event.target.value.slice(0, 8000))} /></label>
        <button className="ghost" onClick={() => {
          const parsed = parseCraftImport(importText)
          if (!parsed.ok) { setStatus(parsed.error); return }
          setName(parsed.name)
          setBuild(parsed.build)
          persist([{ id: uid('craft'), name: parsed.name, build: parsed.build }, ...saved].slice(0, 16))
          setStatus(`Imported craft “${parsed.name}”.`)
        }}>Import JSON</button>
        {saved.map((item) => (
          <article className="card stack" key={item.id}>
            <strong>{item.name}</strong>
            <p style={{ margin: 0 }}>{craftSummary(item.name, item.build)}</p>
            <div className="row">
              <button className="ghost" onClick={() => { setName(item.name); setBuild(sanitizeBuild(item.build)) }}>Load</button>
              <button className="ghost" onClick={() => {
                const problem = craftProblem(name, item.build)
                if (problem) { setStatus(problem); return }
                persist(saved.map((entry) => entry.id === item.id ? { ...entry, name: name.trim() } : entry))
                setStatus(`Renamed craft to “${name.trim()}”.`)
              }}>Rename</button>
              <button className="ghost" onClick={() => persist(saved.filter((entry) => entry.id !== item.id))}>Delete</button>
            </div>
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
            setStatus(note(name.trim() || 'Spacecraft', summary))
            recordEvent('Space', 'Spacecraft Builder', 'Saved a spacecraft.')
          }}>Save Craft to AI Notes</button>
          <button className="ghost" onClick={() => setStatus(teach('Spacecraft Builder craft', summary))}>Add Q&A to Teach GantryVane</button>
        </div>
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

function drawBlueprint(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, build: CraftBuild) {
  ctx.fillStyle = '#071018'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const parts = selectedModules(build)
  const colors = ['#67e8f9', '#f0b429', '#a78bfa', '#34d399', '#fb7185', '#93c5fd']
  parts.forEach((part, index) => {
    const x = 40 + index * 95
    ctx.fillStyle = colors[index % colors.length]
    ctx.fillRect(x, 110, 78, 54)
    ctx.fillStyle = '#071018'
    ctx.font = '11px sans-serif'
    ctx.fillText(part.name.slice(0, 12), x + 6, 140)
  })
  ctx.strokeStyle = '#d7e6ff'
  ctx.beginPath()
  ctx.moveTo(30, 137)
  ctx.lineTo(610, 137)
  ctx.stroke()
  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText('Conceptual blueprint — modules update as parts change', 16, 24)
}

function drawFlight(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, state: FlightState, scenario: TestScenario, build: CraftBuild) {
  ctx.fillStyle = '#071018'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const budget = craftBudget(build)
  if (scenario === 'orbit') {
    ctx.strokeStyle = '#67e8f9'
    ctx.beginPath()
    ctx.ellipse(320, 180, 180, 70, 0, 0, Math.PI * 2)
    ctx.stroke()
    const angle = state.t * 0.6
    ctx.fillStyle = '#f0b429'
    ctx.beginPath()
    ctx.arc(320 + Math.cos(angle) * 180, 180 + Math.sin(angle) * 70, 8, 0, Math.PI * 2)
    ctx.fill()
  } else if (scenario === 'docking') {
    ctx.fillStyle = '#93c5fd'
    ctx.fillRect(480, 140, 70, 40)
    ctx.fillStyle = '#f0b429'
    ctx.fillRect(80 + (120 - state.distance) * 3, 148, 54, 24)
    ctx.fillStyle = '#d7e6ff'
    ctx.fillText(budget.docking ? 'Docking adapter equipped' : 'No docking adapter', 16, 40)
  } else if (scenario === 'reentry') {
    ctx.fillStyle = '#1f2937'
    ctx.fillRect(0, 250, canvas.width, 70)
    ctx.fillStyle = '#f0b429'
    ctx.fillRect(300, 40 + (120 - state.altitudeKm) * 1.6, 36, 22)
    ctx.fillStyle = '#fb7185'
    ctx.fillRect(40, 40, 180 * clamp01(state.thermal), 12)
    if (budget.parachute && state.altitudeKm < 12) {
      ctx.strokeStyle = '#d7e6ff'
      ctx.beginPath()
      ctx.arc(318, 70 + (120 - state.altitudeKm) * 1.6, 22, Math.PI, 0)
      ctx.stroke()
    }
  } else {
    ctx.fillStyle = '#f0b429'
    ctx.beginPath()
    ctx.arc(80, 160, 18, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#67e8f9'
    ctx.beginPath()
    ctx.arc(80 + state.distance * 70, 160, 8, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#d7e6ff'
    ctx.fillText(`Solar falloff at ${state.distance.toFixed(2)} AU`, 16, 40)
  }
  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText('Civilian test sketch', 16, 22)
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(1, Math.max(0, value))
}

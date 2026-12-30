import { useEffect, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { SpaceportSync } from './SpaceportSync'
import { loadWorldSave } from '../lib/worldModel'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import {
  FAULTS,
  HABITATS,
  LIFE_CARDS,
  LIFE_NOTE,
  LIFE_SAFETY,
  crewDemand,
  defaultLifeParams,
  freshLifeState,
  lifeBadge,
  lifeMarkdown,
  lifeSummary,
  parseLifeImport,
  sanitizeLifeParams,
  stepLife,
  type FaultId,
  type HabitatId,
  type LifeParams,
  type LifeState,
} from '../lib/lifeSupport'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'

const WARPS = [
  { id: 1, label: '1×' },
  { id: 3600, label: '1h' },
  { id: 86400, label: '1d' },
  { id: 604800, label: '1w' },
]

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Space', author: 'User', pinned: false, sourceRef: 'life-support' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function teach(question: string, answer: string): string {
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(question), answer, category: 'Engineering' as const, source: 'Life Support Lab', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === draft.title)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  recordEvent('Learning', 'Life Support Lab', `Saved local Q&A: ${draft.title}`)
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

export function LifeSupportHub() {
  const [params, setParams] = useState<LifeParams>(() => defaultLifeParams())
  const [playing, setPlaying] = useState(false)
  const [warp, setWarp] = useState(3600)
  const [state, setState] = useState<LifeState>(() => freshLifeState())
  const [importText, setImportText] = useState('')
  const [status, setStatus] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const playRef = useRef(false)
  const warpRef = useRef(warp)
  const paramsRef = useRef(params)
  const stateRef = useRef(state)
  const trendRef = useRef<number[]>([])
  const demand = crewDemand(params)
  const summary = lifeSummary(params, state)
  const badge = lifeBadge(state)

  useEffect(() => {
    playRef.current = playing
    warpRef.current = warp
    paramsRef.current = params
  }, [playing, warp, params])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0
    let last = performance.now()
    let hudAt = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      if (playRef.current) {
        const hours = (dt * warpRef.current) / 3600
        stateRef.current = stepLife(stateRef.current, paramsRef.current, Math.min(hours, 6))
      }
      trendRef.current = [...trendRef.current, stateRef.current.co2Ppm].slice(-60)
      const ctx = canvas.getContext('2d')
      if (ctx) drawLife(ctx, canvas, stateRef.current, paramsRef.current, trendRef.current, now)
      if (now - hudAt > 140) {
        hudAt = now
        setState(stateRef.current)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const patch = (next: Partial<LifeParams>) => setParams((current) => sanitizeLifeParams({ ...current, ...next }))

  return (
    <div className="stack">
      <div className="banner warn"><strong>{LIFE_NOTE}</strong></div>
      <div className="banner"><strong>{LIFE_SAFETY}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. No official agency or company logos.</p>
      <SpaceportSync place="Life Support" />
      <p>HV-1 station life support · O₂ {loadWorldSave().stationO2}% · CO₂ Scrubber {loadWorldSave().stationCO2}% · Water Recycling {loadWorldSave().stationWater}%. Simulated sync with Highvane Orbital Station.</p>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/spacecraft' }}>Open Spacecraft Builder</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/terraforming' }}>Open Terraforming Lab</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/battery-lab' }}>Open Battery Lab</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/space-gps' }}>Open Space GPS</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/world?section=village' }}>Open Brightvane Food & Water</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/space' }}>Open HV-1 Life Support</button>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Closed-Loop ECLSS Visualizer</h2>
        <div className="row">
          {HABITATS.map((item) => (
            <button key={item.id} className={`chip ${params.habitat === item.id ? 'active' : ''}`} onClick={() => setParams(defaultLifeParams(item.id as HabitatId))}>{item.label}</button>
          ))}
        </div>
        <canvas ref={canvasRef} className="world-canvas" width={640} height={340} aria-label="Life support visualizer" />
        <div className="row">
          <button className="primary" onClick={() => setPlaying((value) => !value)}>{playing ? 'Pause' : 'Play'}</button>
          <button className="ghost" onClick={() => { const next = freshLifeState(); stateRef.current = next; trendRef.current = []; setState(next); setPlaying(false) }}>Reset</button>
          {WARPS.map((item) => (
            <button key={item.id} className={`chip ${warp === item.id ? 'active' : ''}`} onClick={() => setWarp(item.id)}>{item.label}</button>
          ))}
        </div>
        <label className="field">Crew Count {params.crew}<input type="range" min={1} max={24} value={params.crew} onChange={(event) => patch({ crew: Number(event.target.value) })} /></label>
        <label className="field">Cabin Volume {Math.round(params.volumeM3)} m³<input type="range" min={20} max={1200} value={params.volumeM3} onChange={(event) => patch({ volumeM3: Number(event.target.value) })} /></label>
        <label className="field">O₂ Gen Capacity {params.o2Capacity.toFixed(2)}<input type="range" min={0.1} max={4} step={0.05} value={params.o2Capacity} onChange={(event) => patch({ o2Capacity: Number(event.target.value) })} /></label>
        <label className="field">CO₂ Scrubber Efficiency {Math.round(params.scrubberEff)}%<input type="range" min={0} max={100} value={params.scrubberEff} onChange={(event) => patch({ scrubberEff: Number(event.target.value) })} /></label>
        <label className="field">Water Recovery Rate {Math.round(params.waterRecovery)}%<input type="range" min={0} max={98} value={params.waterRecovery} onChange={(event) => patch({ waterRecovery: Number(event.target.value) })} /></label>
        <label className="field">Crop Area {Math.round(params.cropM2)} m²<input type="range" min={0} max={200} value={params.cropM2} onChange={(event) => patch({ cropM2: Number(event.target.value) })} /></label>
        <label className="field">Available Power {params.powerKw.toFixed(1)} kW<input type="range" min={0} max={80} step={0.5} value={params.powerKw} onChange={(event) => patch({ powerKw: Number(event.target.value) })} /></label>
        <div className="row">
          {FAULTS.map((item) => (
            <button key={item.id} className={`chip ${params.fault === item.id ? 'active' : ''}`} onClick={() => patch({ fault: item.id as FaultId })}>{item.label}</button>
          ))}
        </div>
        <span className="evidence-badge">{badge}</span>
        <div className="grid grid-2">
          <div className="metric"><span>O₂</span><strong>{fmt(state.o2Pct)}%</strong></div>
          <div className="metric"><span>CO₂</span><strong>{fmt(state.co2Ppm, 0)} ppm</strong></div>
          <div className="metric"><span>Pressure</span><strong>{fmt(state.pressureKpa)} kPa</strong></div>
          <div className="metric"><span>Temp</span><strong>{fmt(state.tempC)} °C</strong></div>
          <div className="metric"><span>Humidity</span><strong>{fmt(state.humidity, 0)}%</strong></div>
          <div className="metric"><span>Water reserve</span><strong>{fmt(state.waterDays, 1)} days</strong></div>
          <div className="metric"><span>Food reserve</span><strong>{fmt(state.foodDays, 1)} days</strong></div>
          <div className="metric"><span>Power balance</span><strong>{fmt(state.powerBalanceKw)} kW</strong></div>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Crew Demand & Resupply Calculator</h2>
        <p className="muted">Approximate public textbook daily averages, labeled illustrative: O₂ 0.84 kg, CO₂ 1.0 kg, water 3.6 kg, food 1.8 kg per person.</p>
        <div className="grid grid-2">
          <div className="metric"><span>Daily O₂ / CO₂</span><strong>{fmt(demand.daily.o2Kg, 2)} / {fmt(demand.daily.co2Kg, 2)} kg</strong></div>
          <div className="metric"><span>Daily water / food</span><strong>{fmt(demand.daily.waterKg, 2)} / {fmt(demand.daily.foodKg, 2)} kg</strong></div>
          <div className="metric"><span>Loop closure</span><strong>{fmt(demand.loopClosure * 100, 0)}%</strong></div>
          <div className="metric"><span>Backup reserve during fault</span><strong>{demand.backupDays} days</strong></div>
          <div className="metric"><span>Resupply 30 / 90 / 365 days</span><strong>{fmt(demand.resupply30, 0)} / {fmt(demand.resupply90, 0)} / {fmt(demand.resupply365, 0)} kg</strong></div>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Subsystem & Redundancy Reference</h2>
        {LIFE_CARDS.map((card) => <article className="card" key={card.title}><strong>{card.title}</strong><p>{card.body}</p></article>)}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Scenario Tools</h2>
        <p>{summary}</p>
        <div className="row">
          <button className="ghost" onClick={() => download('gantryvane-life-support.json', JSON.stringify({ format: 'gantryvane-life-support', version: 1, params }, null, 2), 'application/json')}>Export JSON</button>
          <button className="ghost" onClick={() => download('gantryvane-life-support.md', lifeMarkdown(params, state), 'text/markdown')}>Export Markdown</button>
          <button className="ghost" onClick={() => speakAloud(summary, loadVoicePrefs())}>Read Aloud</button>
          <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
          <button className="ghost" onClick={() => { setStatus(note('Life Support scenario', summary)); recordEvent('Space', 'Life Support Lab', 'Saved a life-support scenario.') }}>Save Scenario to AI Notes</button>
          <button className="ghost" onClick={() => setStatus(teach('Life Support Lab scenario', summary))}>Add Q&A to Teach GantryVane</button>
        </div>
        <label className="field">Import JSON<textarea value={importText} onChange={(event) => setImportText(event.target.value.slice(0, 4000))} /></label>
        <button className="ghost" onClick={() => {
          const parsed = parseLifeImport(importText)
          if (!parsed.ok) { setStatus(parsed.error); return }
          setParams(parsed.params)
          setStatus('Imported life-support scenario.')
        }}>Import JSON</button>
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

function drawLife(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, state: LifeState, params: LifeParams, trend: number[], now: number) {
  ctx.fillStyle = '#071018'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const nodes = [
    { x: 90, y: 150, label: 'Crew cabin' },
    { x: 230, y: 70, label: 'O₂ Generator' },
    { x: 360, y: 70, label: 'CO₂ Scrubber' },
    { x: 500, y: 90, label: 'Water Recovery' },
    { x: 500, y: 210, label: 'Hydroponics' },
    { x: 300, y: 240, label: 'Thermal Control' },
    { x: 140, y: 250, label: 'Power Bus' },
  ]
  ctx.strokeStyle = params.fault === 'nominal' ? '#67e8f9' : '#f0b429'
  for (let i = 0; i < nodes.length; i += 1) {
    const a = nodes[i]
    const b = nodes[(i + 1) % nodes.length]
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
    const pulse = (Math.sin(now / 300 + i) + 1) / 2
    ctx.fillStyle = '#f0b429'
    ctx.beginPath()
    ctx.arc(a.x + (b.x - a.x) * pulse, a.y + (b.y - a.y) * pulse, 3, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.font = '11px sans-serif'
  for (const node of nodes) {
    ctx.fillStyle = '#123044'
    ctx.fillRect(node.x - 46, node.y - 14, 92, 28)
    ctx.fillStyle = '#d7e6ff'
    ctx.fillText(node.label, node.x - 40, node.y + 4)
  }
  ctx.strokeStyle = '#fb7185'
  ctx.beginPath()
  trend.forEach((value, index) => {
    const x = 20 + index * 4
    const y = 320 - Math.min(40, value / 200)
    if (index === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.stroke()
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText(`CO₂ trend · ${state.co2Ppm.toFixed(0)} ppm`, 16, 22)
}

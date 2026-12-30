import { useEffect, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import {
  IRRADIANCE_COMPARE,
  SOLAR_CARDS,
  SOLAR_ENVS,
  SOLAR_NOTE,
  SOLAR_SAFETY,
  dayCurve,
  defaultSolarParams,
  envById,
  parseSolarImport,
  sanitizeSolar,
  sizingEstimate,
  solarMarkdown,
  solarSnapshot,
  solarSummary,
  type SeasonId,
  type SolarEnvId,
  type SolarParams,
  type TrackId,
} from '../lib/solarPower'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'
import { loadWorldSave } from '../lib/worldModel'
import { desertSunHours, isDesertSettlement } from '../lib/desert'
import { PresetBar } from '../components/PresetBar'

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Learning', author: 'User', pinned: false, sourceRef: 'solar-power' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function teach(question: string, answer: string): string {
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(question), answer, category: 'Engineering' as const, source: 'Solar Power Lab', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === draft.title)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  recordEvent('Learning', 'Solar Power Lab', `Saved local Q&A: ${draft.title}`)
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

export function SolarPowerHub() {
  const [params, setParams] = useState<SolarParams>(() => defaultSolarParams())
  const [playing, setPlaying] = useState(false)
  const [rate, setRate] = useState(0.16)
  const [cost, setCost] = useState(2.4)
  const [importText, setImportText] = useState('')
  const [status, setStatus] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const playRef = useRef(false)
  const paramsRef = useRef(params)
  const snap = solarSnapshot(params)
  const size = sizingEstimate(params, rate, cost)
  const curve = dayCurve(params)
  const summary = solarSummary(params)
  const env = envById(params.env)
  const world = loadWorldSave()
  const desertTown = world.settlements.find((item) => item.id === world.activeSettlementId)
  const desertBoost = isDesertSettlement(desertTown)

  useEffect(() => {
    playRef.current = playing
    paramsRef.current = params
  }, [playing, params])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      if (playRef.current) {
        const hour = (paramsRef.current.hour + dt * 1.5) % 24
        const next = sanitizeSolar({ ...paramsRef.current, hour })
        paramsRef.current = next
        setParams(next)
      }
      const ctx = canvas.getContext('2d')
      if (ctx) drawSolar(ctx, canvas, paramsRef.current, now)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const patch = (next: Partial<SolarParams>) => setParams((current) => sanitizeSolar({ ...current, ...next }))

  return (
    <div className="stack">
      <div className="banner warn"><strong>{SOLAR_NOTE}</strong></div>
      <div className="banner danger"><strong>{SOLAR_SAFETY}</strong></div>
      <PresetBar tabId="solar-power" payload={{ params, rate, cost }} onLoad={(payload) => {
        if (payload.params && typeof payload.params === 'object') setParams(sanitizeSolar(payload.params as Partial<SolarParams>))
        if (typeof payload.rate === 'number') setRate(payload.rate)
        if (typeof payload.cost === 'number') setCost(payload.cost)
      }} />
      <p className="muted">Free for Everyone — Open Independent Prototype. Generic terms only: Rooftop Solar Array, Home Battery, Utility-Scale Storage. No product trademarks.</p>
      {desertBoost && <p>AI World desert boost: fictional {desertTown?.name} has about {desertSunHours(desertTown).toFixed(1)} simulated sun hours. Choose High-Desert / Sunny to match that sample output. Educational only.</p>}
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/battery-lab' }}>Open Battery Lab</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/construction' }}>Open Construction</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/spacecraft' }}>Open Spacecraft Builder</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/life-support' }}>Open Life Support Lab</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/world?section=village' }}>Open Brightvane</button>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Solar & Storage Simulator</h2>
        <div className="row">
          {SOLAR_ENVS.map((item) => (
            <button key={item.id} className={`chip ${params.env === item.id ? 'active' : ''}`} onClick={() => patch({ env: item.id as SolarEnvId })}>{item.label}</button>
          ))}
        </div>
        <div className="row">
          {(['summer', 'equinox', 'winter'] as SeasonId[]).map((item) => (
            <button key={item} className={`chip ${params.season === item ? 'active' : ''}`} onClick={() => patch({ season: item })}>{item[0].toUpperCase() + item.slice(1)}</button>
          ))}
          {(['fixed', 'single', 'dual'] as TrackId[]).map((item) => (
            <button key={item} className={`chip ${params.tracking === item ? 'active' : ''}`} onClick={() => patch({ tracking: item })}>{item === 'fixed' ? 'Fixed' : item === 'single' ? 'Single-Axis' : 'Dual-Axis'}</button>
          ))}
        </div>
        <canvas ref={canvasRef} className="world-canvas" width={640} height={340} aria-label="Solar power simulator" />
        <div className="row">
          <button className="primary" onClick={() => setPlaying((value) => !value)}>{playing ? 'Pause' : 'Play'}</button>
          <button className="ghost" onClick={() => { setParams(defaultSolarParams()); setPlaying(false) }}>Reset</button>
          <button className={`chip ${params.outage ? 'active' : ''}`} onClick={() => patch({ outage: !params.outage })}>{params.outage ? 'Grid Outage on' : 'Grid Outage off'}</button>
        </div>
        <label className="field">24-hour time {params.hour.toFixed(1)} h
          <input type="range" min={0} max={24} step={0.1} value={params.hour} onChange={(event) => patch({ hour: Number(event.target.value) })} />
        </label>
        <label className="field">Array Size {params.arrayKw.toFixed(1)} kW DC<input type="range" min={0.5} max={40} step={0.5} value={params.arrayKw} onChange={(event) => patch({ arrayKw: Number(event.target.value) })} /></label>
        <label className="field">Panel Tilt {Math.round(params.tilt)}°<input type="range" min={0} max={90} value={params.tilt} onChange={(event) => patch({ tilt: Number(event.target.value) })} /></label>
        <label className="field">Orientation / Azimuth {Math.round(params.azimuth)}°<input type="range" min={0} max={360} value={params.azimuth} onChange={(event) => patch({ azimuth: Number(event.target.value) })} /></label>
        <label className="field">Efficiency {params.efficiency.toFixed(1)}%<input type="range" min={8} max={35} step={0.5} value={params.efficiency} onChange={(event) => patch({ efficiency: Number(event.target.value) })} /></label>
        <label className="field">Cloud / Dust Cover {Math.round(params.cover)}%<input type="range" min={0} max={100} value={params.cover} onChange={(event) => patch({ cover: Number(event.target.value) })} /></label>
        <label className="field">Ambient Temp {Math.round(params.tempC)} °C<input type="range" min={-40} max={55} value={params.tempC} onChange={(event) => patch({ tempC: Number(event.target.value) })} /></label>
        <label className="field">Load {params.loadKw.toFixed(1)} kW<input type="range" min={0.1} max={20} step={0.1} value={params.loadKw} onChange={(event) => patch({ loadKw: Number(event.target.value) })} /></label>
        <label className="field">Battery Capacity {params.batteryKwh.toFixed(1)} kWh<input type="range" min={0} max={80} step={0.5} value={params.batteryKwh} onChange={(event) => patch({ batteryKwh: Number(event.target.value) })} /></label>
        <div className="grid grid-2">
          <div className="metric"><span>Irradiance</span><strong>{fmt(snap.irradiance, 0)} W/m²</strong></div>
          <div className="metric"><span>PV Output</span><strong>{fmt(snap.pvKw, 2)} kW</strong></div>
          <div className="metric"><span>Load</span><strong>{fmt(snap.loadKw, 2)} kW</strong></div>
          <div className="metric"><span>Battery SoC</span><strong>{fmt(snap.soc, 0)}%</strong></div>
          <div className="metric"><span>Grid Net</span><strong>{fmt(snap.gridKw, 2)} kW</strong></div>
          <div className="metric"><span>Daily Yield</span><strong>{fmt(snap.yieldKwh, 1)} kWh</strong></div>
          <div className="metric"><span>Self-Consumption</span><strong>{fmt(snap.selfUse, 0)}%</strong></div>
          <div className="metric"><span>Backup Hours</span><strong>{params.outage ? fmt(snap.backupH, 1) : 'Grid available'}</strong></div>
        </div>
        <p className="muted">{env.offworld ? 'Off-world reserve path: PV Array → Habitat Reserve.' : 'Power flow: PV Array → Inverter → Load / Home Battery / Grid.'}</p>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Hour</th><th>PV kW</th><th>Load kW</th></tr></thead>
            <tbody>
              {curve.filter((point) => point.hour % 3 === 0).map((point) => (
                <tr key={point.hour}><td>{point.hour}</td><td>{fmt(point.pvKw, 2)}</td><td>{fmt(point.loadKw, 2)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Sizing, Off-World Irradiance & Illustrative Economics</h2>
        <span className="evidence-badge">Illustrative User-Editable Estimates</span>
        <label className="field">Electric rate $/kWh<input type="number" step={0.01} value={rate} onChange={(event) => setRate(Number(event.target.value))} /></label>
        <label className="field">Installed cost $/W<input type="number" step={0.1} value={cost} onChange={(event) => setCost(Number(event.target.value))} /></label>
        <div className="grid grid-2">
          <div className="metric"><span>Annual yield sketch</span><strong>{fmt(size.annualKwh, 0)} kWh</strong></div>
          <div className="metric"><span>Panel count / roof area</span><strong>{size.panels} / {fmt(size.areaM2, 1)} m²</strong></div>
          <div className="metric"><span>Grid-average CO₂ offset sketch</span><strong>{fmt(size.co2Kg, 0)} kg/year</strong></div>
          <div className="metric"><span>Simple payback sketch</span><strong>{fmt(size.paybackYears, 1)} years</strong></div>
        </div>
        {IRRADIANCE_COMPARE.map((item) => <div className="metric" key={item.name}><span>{item.name}</span><strong>{item.value} W/m²</strong></div>)}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Technology & Safety Reference</h2>
        {SOLAR_CARDS.map((card) => <article className="card" key={card.title}><strong>{card.title}</strong><p>{card.body}</p></article>)}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Scenario Tools</h2>
        <p>{summary}</p>
        <div className="row">
          <button className="ghost" onClick={() => download('gantryvane-solar-power.json', JSON.stringify({ format: 'gantryvane-solar-power', version: 1, params }, null, 2), 'application/json')}>Export JSON</button>
          <button className="ghost" onClick={() => download('gantryvane-solar-power.md', solarMarkdown(params), 'text/markdown')}>Export Markdown</button>
          <button className="ghost" onClick={() => speakAloud(summary, loadVoicePrefs())}>Read Aloud</button>
          <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
          <button className="ghost" onClick={() => { setStatus(note('Solar Power system', summary)); recordEvent('Learning', 'Solar Power Lab', 'Saved a solar system.') }}>Save System to AI Notes</button>
          <button className="ghost" onClick={() => setStatus(teach('Solar Power Lab system', summary))}>Add Q&A to Teach GantryVane</button>
        </div>
        <label className="field">Import JSON<textarea value={importText} onChange={(event) => setImportText(event.target.value.slice(0, 4000))} /></label>
        <button className="ghost" onClick={() => {
          const parsed = parseSolarImport(importText)
          if (!parsed.ok) { setStatus(parsed.error); return }
          setParams(parsed.params)
          setStatus('Imported solar system.')
        }}>Import JSON</button>
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

function drawSolar(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, params: SolarParams, now: number) {
  ctx.fillStyle = '#071018'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const angle = ((params.hour - 6) / 12) * Math.PI
  const sunX = 320 + Math.cos(Math.PI - angle) * 220
  const sunY = 210 - Math.sin(Math.max(0, angle)) * 140
  ctx.fillStyle = '#f0b429'
  ctx.beginPath()
  ctx.arc(sunX, sunY, 16, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = params.cover > 40 ? 'rgba(148,163,184,0.45)' : 'rgba(148,163,184,0.18)'
  ctx.beginPath()
  ctx.ellipse(180, 70, 50 + params.cover / 3, 16, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.save()
  ctx.translate(250, 210)
  ctx.rotate(params.tracking === 'fixed' ? (-params.tilt * Math.PI) / 180 : Math.sin(now / 800) * 0.15)
  ctx.fillStyle = '#1d4ed8'
  ctx.fillRect(-50, -8, 100, 16)
  ctx.restore()
  const boxes = [
    { x: 70, label: 'PV Array' },
    { x: 210, label: 'Inverter' },
    { x: 350, label: 'Load' },
    { x: 490, label: envById(params.env).offworld ? 'Habitat Reserve' : 'Home Battery' },
  ]
  ctx.strokeStyle = '#67e8f9'
  ctx.beginPath()
  ctx.moveTo(110, 280)
  ctx.lineTo(530, 280)
  ctx.stroke()
  const flow = ((now / 20) % 420)
  ctx.fillStyle = '#f0b429'
  ctx.beginPath()
  ctx.arc(110 + flow, 280, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.font = '12px sans-serif'
  for (const box of boxes) {
    ctx.fillStyle = '#123044'
    ctx.fillRect(box.x, 262, 90, 36)
    ctx.fillStyle = '#d7e6ff'
    ctx.fillText(box.label, box.x + 8, 284)
  }
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText('Conceptual solar sketch', 16, 22)
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import {
  BATTERY_NOTE,
  BATTERY_SAFETY,
  BMS_CHECKS,
  CHEMISTRIES,
  FORMATS,
  chemistryById,
  clamp,
  cycleRetention,
  defaultDesign,
  designProblem,
  designSummary,
  packResult,
  parseDesignImport,
  sanitizeDesign,
  specMarkdown,
  tempRiseC,
  voltageAtSoc,
  type BatteryDesign,
  type CellFormat,
  type ChemistryId,
  type FlowMode,
  type ViewMode,
} from '../lib/batteryLab'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import { loadJson, saveJson, uid } from '../lib/storage'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'
import { PresetBar } from '../components/PresetBar'

const SAVE_KEY = 'fl-battery-designs'
const CHECK_KEY = 'fl-battery-checklist'

type SavedDesign = { id: string; name: string; design: BatteryDesign }

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Ideas', author: 'User', pinned: false, sourceRef: 'battery-lab' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function teach(question: string, answer: string): string {
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(question), answer, category: 'Engineering' as const, source: 'Battery Lab', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === draft.title)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  recordEvent('Learning', 'Battery Lab', `Saved local Q&A: ${draft.title}`)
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

function fmt(value: number, digits = 2): string {
  return Number.isFinite(value) ? value.toFixed(digits) : '—'
}

export function BatteryLabHub() {
  const [design, setDesign] = useState<BatteryDesign>(() => defaultDesign())
  const [view, setView] = useState<ViewMode>('cell')
  const [name, setName] = useState('Home backup LFP study')
  const [saved, setSaved] = useState<SavedDesign[]>(() => loadJson<SavedDesign[]>(SAVE_KEY, []).map((item) => ({ ...item, design: sanitizeDesign(item.design) })))
  const [checks, setChecks] = useState<Record<string, boolean>>(() => loadJson(CHECK_KEY, {}))
  const [importText, setImportText] = useState('')
  const [status, setStatus] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const designRef = useRef(design)
  const viewRef = useRef(view)
  const chemistry = chemistryById(design.chemistryId)
  const result = useMemo(() => packResult(design), [design])
  const summary = designSummary(design, result)

  useEffect(() => {
    designRef.current = design
    viewRef.current = view
  }, [design, view])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0
    const tick = (now: number) => {
      const ctx = canvas.getContext('2d')
      if (ctx) drawBattery(ctx, canvas, designRef.current, viewRef.current, now)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const patch = (next: Partial<BatteryDesign>) => setDesign((current) => sanitizeDesign({ ...current, ...next }))

  const persistSaved = (next: SavedDesign[]) => {
    setSaved(next)
    saveJson(SAVE_KEY, next)
  }

  return (
    <div className="stack">
      <div className="banner warn"><strong>{BATTERY_NOTE}</strong></div>
      <div className="banner danger"><strong>{BATTERY_SAFETY}</strong></div>
      <PresetBar tabId="battery-lab" payload={{ name, design }} onLoad={(payload) => {
        if (typeof payload.name === 'string') setName(payload.name.slice(0, 80))
        if (payload.design && typeof payload.design === 'object') setDesign(sanitizeDesign(payload.design as Partial<BatteryDesign>))
      }} />
      <p className="muted">Free for Everyone — Open Independent Prototype. GantryVane is independent and is not affiliated with any battery maker. Public textbook ranges only. No proprietary designs, part numbers, or logos.</p>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/math' }}>Open Mathematics</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/machine-code' }}>Open Machine Code Lab</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/construction' }}>Open Construction</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/hub?section=ev' }}>Open EV / Energy hub</button>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Cell & Pack Designer</h2>
        <div className="row">
          {CHEMISTRIES.map((item) => (
            <button key={item.id} className={`chip ${design.chemistryId === item.id ? 'active' : ''}`} onClick={() => patch({ chemistryId: item.id as ChemistryId })}>{item.name}</button>
          ))}
        </div>
        {chemistry.theoretical && <span className="evidence-badge">Theoretical / Conceptual</span>}
        <div className="row">
          {FORMATS.map((item) => (
            <button key={item.id} className={`chip ${design.format === item.id ? 'active' : ''}`} onClick={() => patch({ format: item.id as CellFormat })}>{item.name}</button>
          ))}
        </div>
        <label className="field">Series cells S {design.series}
          <input type="range" min={1} max={200} value={design.series} onChange={(event) => patch({ series: Number(event.target.value) })} />
        </label>
        <label className="field">Parallel cells P {design.parallel}
          <input type="range" min={1} max={40} value={design.parallel} onChange={(event) => patch({ parallel: Number(event.target.value) })} />
        </label>
        <label className="field">Target load / power {fmt(design.loadKw, 1)} kW
          <input type="range" min={1} max={5000} value={Math.round(design.loadKw * 10)} onChange={(event) => patch({ loadKw: Number(event.target.value) / 10 })} />
        </label>
        <label className="field">Charge / discharge C-rate {fmt(design.cRate, 2)} C
          <input type="range" min={5} max={1000} value={Math.round(design.cRate * 100)} onChange={(event) => patch({ cRate: Number(event.target.value) / 100 })} />
        </label>
        <div className="hud-grid">
          <div className="card">Nominal {fmt(result.nominalV, 1)} V</div>
          <div className="card">Max {fmt(result.maxV, 1)} V</div>
          <div className="card">Min {fmt(result.minV, 1)} V</div>
          <div className="card">Capacity {fmt(result.capacityAh, 1)} Ah</div>
          <div className="card">Energy {fmt(result.energyKwh, 2)} kWh</div>
          <div className="card">Cells {result.cellCount}</div>
          <div className="card">Mass {fmt(result.massKg, 1)} kg</div>
          <div className="card">Volume {fmt(result.volumeL, 1)} L</div>
          <div className="card">Peak power {fmt(result.peakKw, 1)} kW</div>
          <div className="card">Runtime {fmt(result.runtimeH, 1)} h</div>
          <div className="card">Illustrative EV range {fmt(result.evMiles, 0)} mi</div>
          <div className="card">Home backup {fmt(result.backupH, 1)} h</div>
        </div>
        {result.highVoltage && <span className="evidence-badge">&gt;60 V DC High-Voltage Notice</span>}
        {result.cRateWarn && <span className="evidence-badge">C-rate above typical guidance for {chemistry.name}</span>}
        <p className="muted">Mass, volume, range, and backup hours are illustrative. Real packs depend on cooling, enclosure, BMS, and duty cycle.</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Cell & Pack Visualizer</h2>
        <div className="row">
          <button className={`chip ${view === 'cell' ? 'active' : ''}`} onClick={() => setView('cell')}>Cell Cross-Section</button>
          <button className={`chip ${view === 'pack' ? 'active' : ''}`} onClick={() => setView('pack')}>Pack Schematic</button>
        </div>
        <div className="row">
          {(['charge', 'rest', 'discharge'] as FlowMode[]).map((item) => (
            <button key={item} className={`chip ${design.flow === item ? 'active' : ''}`} onClick={() => patch({ flow: item })}>{item[0].toUpperCase() + item.slice(1)}</button>
          ))}
        </div>
        <canvas ref={canvasRef} className="world-canvas" width={640} height={360} aria-label="Battery cell and pack visualizer" />
        <label className="field">State of charge {fmt(design.soc, 0)}%
          <input type="range" min={0} max={100} value={design.soc} onChange={(event) => patch({ soc: Number(event.target.value) })} />
        </label>
        <div className="hud-grid">
          <div className="card">SoC {fmt(design.soc, 0)}%</div>
          <div className="card">Simulated pack voltage {fmt(voltageAtSoc(chemistry, design.series, design.soc), 1)} V</div>
          <div className="card">Qualitative temperature rise {fmt(tempRiseC(design), 1)} °C</div>
          <div className="card">Conceptual retention at 500 cycles {fmt(cycleRetention(chemistry, 500), 0)}%</div>
        </div>
        <p className="muted">Voltage, temperature, and cycle-life curves are conceptual teaching sketches, not warranty data or a thermal certification.</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Chemistry Comparison Matrix</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Chemistry</th><th>Wh/kg</th><th>Nominal V</th><th>Cycle life</th><th>Thermal note</th><th>Cost / materials</th><th>Recyclability</th></tr>
            </thead>
            <tbody>
              {CHEMISTRIES.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{item.whKgMin}–{item.whKgMax}</td>
                  <td>{item.nominalV}</td>
                  <td>{item.cycleMin}–{item.cycleMax}</td>
                  <td>{item.thermal}</td>
                  <td>{item.cost}</td>
                  <td>{item.recycle}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">Ranges are approximate public textbook values and vary by cell design, temperature, and manufacturer.</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>BMS, Safety & Recycling Checklist</h2>
        {BMS_CHECKS.map((item) => (
          <label className="check-row" key={item.id}>
            <input type="checkbox" checked={Boolean(checks[item.id])} onChange={() => {
              const next = { ...checks, [item.id]: !checks[item.id] }
              setChecks(next)
              saveJson(CHECK_KEY, next)
            }} />
            {item.label}
          </label>
        ))}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Saved Battery Designs Shelf</h2>
        <div className="row">
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Design name" />
          <button className="ghost" onClick={() => {
            const problem = designProblem(name, design)
            if (problem) { setStatus(problem); return }
            persistSaved([{ id: uid('batt'), name: name.trim(), design }, ...saved].slice(0, 16))
            setStatus(`Saved design “${name.trim()}”.`)
          }}>Save design</button>
          <button className="ghost" onClick={() => download('gantryvane-battery-design.json', JSON.stringify({ format: 'gantryvane-battery-design', version: 1, name: name.trim() || 'Battery design', design }, null, 2), 'application/json')}>Export JSON</button>
          <button className="ghost" onClick={() => download('gantryvane-battery-spec.md', specMarkdown(name.trim() || 'Battery design', design, result), 'text/markdown')}>Download spec sheet</button>
        </div>
        <textarea value={importText} onChange={(event) => setImportText(event.target.value)} placeholder="Paste battery design JSON" rows={4} />
        <button className="ghost" onClick={() => {
          const parsed = parseDesignImport(importText)
          if (!parsed.ok) { setStatus(parsed.error); return }
          setName(parsed.name)
          setDesign(parsed.design)
          persistSaved([{ id: uid('batt'), name: parsed.name, design: parsed.design }, ...saved].slice(0, 16))
          setStatus(`Imported design “${parsed.name}”.`)
        }}>Import JSON</button>
        {saved.map((item) => (
          <article className="card stack" key={item.id}>
            <strong>{item.name}</strong>
            <p style={{ margin: 0 }}>{designSummary(item.design, packResult(item.design))}</p>
            <div className="row">
              <button className="ghost" onClick={() => { setName(item.name); setDesign(sanitizeDesign(item.design)) }}>Load</button>
              <button className="ghost" onClick={() => {
                const nextName = name.trim()
                const problem = designProblem(nextName, item.design)
                if (problem) { setStatus(problem); return }
                persistSaved(saved.map((entry) => entry.id === item.id ? { ...entry, name: nextName } : entry))
                setStatus(`Renamed design to “${nextName}”.`)
              }}>Rename to current name</button>
              <button className="ghost" onClick={() => persistSaved(saved.filter((entry) => entry.id !== item.id))}>Delete</button>
            </div>
          </article>
        ))}
        <p>{summary}</p>
        <div className="row">
          <button className="ghost" onClick={() => speakAloud(summary, loadVoicePrefs())}>Read Aloud</button>
          <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
          <button className="ghost" onClick={() => {
            setStatus(note(name.trim() || 'Battery design', summary))
            recordEvent('Learning', 'Battery Lab', 'Saved a battery design.')
          }}>Save Design to AI Notes</button>
          <button className="ghost" onClick={() => setStatus(teach(name.trim() || 'Battery pack design', summary))}>Add Q&A to Teach GantryVane</button>
        </div>
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

function drawBattery(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, design: BatteryDesign, view: ViewMode, now: number) {
  ctx.fillStyle = '#071018'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  if (view === 'cell') drawCell(ctx, canvas, design, now)
  else drawPack(ctx, canvas, design, now)
  drawCurves(ctx, canvas, design)
}

function drawCell(ctx: CanvasRenderingContext2D, _canvas: HTMLCanvasElement, design: BatteryDesign, now: number) {
  const layers = [
    { label: 'Cathode', x: 70, color: '#f0b429' },
    { label: 'Electrolyte', x: 170, color: '#38bdf8' },
    { label: 'Separator', x: 250, color: '#94a3b8' },
    { label: 'Anode', x: 310, color: '#34d399' },
  ]
  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText('Cell Cross-Section · conceptual', 16, 20)
  layers.forEach((layer, index) => {
    ctx.fillStyle = layer.color
    ctx.fillRect(layer.x, 50, index === 2 ? 40 : 70, 180)
    ctx.fillStyle = '#071018'
    ctx.fillText(layer.label, layer.x + 6, 70)
  })
  ctx.strokeStyle = '#d7e6ff'
  ctx.beginPath()
  ctx.moveTo(70, 250)
  ctx.lineTo(40, 250)
  ctx.lineTo(40, 300)
  ctx.lineTo(380, 300)
  ctx.lineTo(380, 250)
  ctx.stroke()
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText('External Circuit', 160, 318)
  const direction = design.flow === 'charge' ? 1 : design.flow === 'discharge' ? -1 : 0
  for (let i = 0; i < 8; i += 1) {
    const travel = direction === 0 ? 0 : ((now / 18) * direction + i * 28) % 220
    const x = 90 + ((travel + 220) % 220)
    ctx.fillStyle = '#f8fafc'
    ctx.beginPath()
    ctx.arc(x, 140, 3, 0, Math.PI * 2)
    ctx.fill()
    if (direction !== 0) {
      const ex = 50 + ((now / 14) * direction + i * 40 + 400) % 320
      ctx.fillStyle = '#67e8f9'
      ctx.beginPath()
      ctx.arc(ex, 300, 3, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText(design.flow === 'rest' ? 'Rest: little net ion flow' : `${design.flow === 'charge' ? 'Charge' : 'Discharge'}: ions and electrons move in opposite teaching directions`, 16, 42)
}

function drawPack(ctx: CanvasRenderingContext2D, _canvas: HTMLCanvasElement, design: BatteryDesign, now: number) {
  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText(`Pack Schematic · ${design.series}S${design.parallel}P`, 16, 20)
  const cols = Math.min(design.parallel, 8)
  const rows = Math.min(design.series, 8)
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      ctx.fillStyle = '#1d4ed8'
      ctx.fillRect(30 + c * 36, 40 + r * 28, 28, 20)
    }
  }
  if (design.series > 8 || design.parallel > 8) ctx.fillText('Grid shows a sample of the full S × P count', 30, 280)
  ctx.strokeStyle = '#f0b429'
  ctx.strokeRect(340, 48, 90, 36)
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText('BMS', 368, 70)
  ctx.strokeStyle = '#fb7185'
  ctx.beginPath()
  ctx.moveTo(340, 110)
  ctx.lineTo(470, 110)
  ctx.stroke()
  ctx.fillText('Fuse / contactor', 340, 128)
  ctx.strokeStyle = '#38bdf8'
  ctx.beginPath()
  ctx.moveTo(340, 160)
  ctx.bezierCurveTo(400, 150 + Math.sin(now / 400) * 6, 430, 190, 500, 170)
  ctx.stroke()
  ctx.fillText('Cooling loop concept', 340, 200)
  ctx.strokeStyle = 'rgba(215,230,255,0.45)'
  for (let r = 0; r < rows; r += 1) {
    ctx.beginPath()
    ctx.moveTo(30 + cols * 36, 50 + r * 28)
    ctx.lineTo(340, 66)
    ctx.stroke()
  }
  ctx.fillText('Balance leads', 340, 230)
}

function drawCurves(ctx: CanvasRenderingContext2D, _canvas: HTMLCanvasElement, design: BatteryDesign) {
  const chemistry = chemistryById(design.chemistryId)
  const left = 430
  const top = 250
  ctx.strokeStyle = 'rgba(215,230,255,0.35)'
  ctx.strokeRect(left, top, 190, 90)
  ctx.strokeStyle = '#3dd6c6'
  ctx.beginPath()
  for (let soc = 0; soc <= 100; soc += 5) {
    const x = left + (soc / 100) * 180 + 5
    const v = voltageAtSoc(chemistry, 1, soc)
    const y = top + 80 - ((v - chemistry.minV) / Math.max(0.1, chemistry.maxV - chemistry.minV)) * 70
    if (soc === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  ctx.strokeStyle = '#f0b429'
  ctx.beginPath()
  for (let cycle = 0; cycle <= 20; cycle += 1) {
    const x = left + (cycle / 20) * 180 + 5
    const y = top + 80 - (cycleRetention(chemistry, cycle * ((chemistry.cycleMin + chemistry.cycleMax) / 40)) / 100) * 70
    if (cycle === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText('V vs SoC · cycle sketch', left, top - 6)
  const markerX = left + (clamp(design.soc, 0, 100) / 100) * 180 + 5
  ctx.fillStyle = '#fb7185'
  ctx.fillRect(markerX, top + 4, 2, 82)
}

import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import {
  BUILD_NOTE,
  CHECKLISTS,
  PHASES,
  TRADE_GUIDES,
  boardFeet,
  concreteVolume,
  cover,
  csvSafe,
  drywall,
  finitePositive,
  framing,
  fractionToInches,
  inchesToFraction,
  paint,
  pitch,
  roofing,
  slopeCheck,
  squareUp,
  stairs,
} from '../lib/construction'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import { pickSection } from '../lib/sectionJump'
import { loadJson, saveJson } from '../lib/storage'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'

type Tab = 'materials' | 'geometry' | 'planner' | 'sketch' | 'trades' | 'permits'
type Shape = { id: string; kind: string; x: number; y: number; w: number; h: number; label: string }
type PlanState = { checks: Record<string, boolean>; rates: Record<string, string>; contingency: string }
type CheckState = Record<string, boolean>

const PLAN_KEY = 'fl-construction-plan'
const CHECK_KEY = 'fl-construction-checks'
const TOOLS = ['wall', 'room', 'door', 'window', 'garage', 'solar roof', 'EV charger', 'greenhouse', 'storage']

function num(value: string): number {
  return Number(value)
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

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Learning', author: 'User', pinned: false, sourceRef: 'construction' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function teach(question: string, answer: string): string {
  const keyword = question.toLowerCase().replace(/[?]/g, '').slice(0, 80)
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(keyword), answer, category: 'Engineering' as const, source: 'Construction', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === draft.title)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  recordEvent('Learning', 'Construction', `Saved local Q&A: ${draft.title}`)
  return `Saved “${draft.title}” to local Chat memory.`
}

function showResult(result: Record<string, unknown> | { error: string }): string {
  if ('error' in result && typeof result.error === 'string') return result.error
  return Object.entries(result).map(([key, value]) => `${key}: ${typeof value === 'number' ? Number(value.toPrecision(6)) : String(value)}`).join(' · ')
}

export function ConstructionHub() {
  const [tab, setTab] = useState<Tab>(() => pickSection(['materials', 'geometry', 'planner', 'sketch', 'trades', 'permits'] as const, 'materials'))
  const [waste, setWaste] = useState('10')
  const [status, setStatus] = useState('')
  const [concrete, setConcrete] = useState({ kind: 'slab' as 'slab' | 'footing' | 'column', a: '20', b: '12', c: '4' })
  const [frame, setFrame] = useState({ length: '24', height: '8', spacing: '16', openings: '6' })
  const [walls, setWalls] = useState({ length: '12', width: '10', height: '8', openings: '20' })
  const [paintIn, setPaintIn] = useState({ walls: '400', ceiling: '120', openings: '20', coats: '2' })
  const [roof, setRoof] = useState({ area: '1200', rise: '6' })
  const [coverIn, setCoverIn] = useState({ kind: 'tile', area: '200', depth: '0.4', density: '140' })
  const [stair, setStair] = useState({ rise: '108', target: '7.5' })
  const [rise, setRise] = useState('6')
  const [lumber, setLumber] = useState({ t: '2', w: '8', l: '10', n: '12' })
  const [drain, setDrain] = useState({ rise: '1.5', run: '12' })
  const [square, setSquare] = useState({ a: '12', b: '16' })
  const [tape, setTape] = useState('3.5')
  const [tapeFrac, setTapeFrac] = useState('3 1/2')
  const [plan, setPlan] = useState<PlanState>(() => loadJson(PLAN_KEY, {
    checks: Object.fromEntries(PHASES.map((phase) => [phase, false])),
    rates: Object.fromEntries(PHASES.map((phase) => [phase, '1000'])),
    contingency: '10',
  }))
  const [checks, setChecks] = useState<CheckState>(() => loadJson(CHECK_KEY, {}))
  const [query, setQuery] = useState('')
  const [tool, setTool] = useState(TOOLS[0])
  const [shapes, setShapes] = useState<Shape[]>([])
  const [undo, setUndo] = useState<Shape[][]>([])
  const [zoom, setZoom] = useState(1)
  const [snap, setSnap] = useState(true)
  const [draft, setDraft] = useState<{ x: number; y: number } | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const persistPlan = (next: PlanState) => {
    setPlan(next)
    saveJson(PLAN_KEY, next)
  }
  const persistChecks = (next: CheckState) => {
    setChecks(next)
    saveJson(CHECK_KEY, next)
  }

  const wasteN = num(waste)
  const concreteOut = concrete.kind === 'column'
    ? concreteVolume('column', [num(concrete.a), num(concrete.b)], wasteN)
    : concreteVolume(concrete.kind, [num(concrete.a), num(concrete.b), num(concrete.c)], wasteN)
  const frameOut = framing(num(frame.length), num(frame.height), num(frame.spacing), num(frame.openings), wasteN)
  const dryOut = drywall(num(walls.length), num(walls.width), num(walls.height), num(walls.openings), wasteN)
  const paintOut = paint(num(paintIn.walls), num(paintIn.ceiling), num(paintIn.openings), num(paintIn.coats), wasteN)
  const roofOut = roofing(num(roof.area), num(roof.rise), wasteN)
  const coverOut = cover(num(coverIn.area), num(coverIn.depth), num(coverIn.density), wasteN)
  const stairOut = stairs(num(stair.rise), num(stair.target))
  const pitchOut = pitch(num(rise))
  const boardOut = boardFeet(num(lumber.t), num(lumber.w), num(lumber.l), num(lumber.n))
  const slopeOut = slopeCheck(num(drain.rise), num(drain.run))
  const squareOut = squareUp(num(square.a), num(square.b))

  const budget = useMemo(() => {
    const contingency = num(plan.contingency)
    if (!Number.isFinite(contingency) || contingency < 0 || contingency > 100) return 'Contingency must be from 0 to 100 percent.'
    let subtotal = 0
    for (const phase of PHASES) {
      const rate = num(plan.rates[phase] ?? '')
      if (!Number.isFinite(rate) || rate < 0) return 'Each sample unit rate must be zero or greater.'
      subtotal += rate
    }
    const total = subtotal * (1 + contingency / 100)
    return { subtotal, total, contingency }
  }, [plan])

  const guides = TRADE_GUIDES.filter((card) => `${card.title} ${card.body} ${card.category}`.toLowerCase().includes(query.trim().toLowerCase()))

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || tab !== 'sketch') return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#0c1117'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const grid = 20 * zoom
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'
    for (let x = 0; x < canvas.width; x += grid) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke()
    }
    for (let y = 0; y < canvas.height; y += grid) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke()
    }
    for (const shape of shapes) {
      ctx.strokeStyle = shape.kind === 'door' || shape.kind === 'window' ? '#f0b429' : '#3dd6c6'
      ctx.strokeRect(shape.x, shape.y, shape.w, shape.h)
      ctx.fillStyle = '#d7e6ff'
      ctx.font = '12px sans-serif'
      ctx.fillText(`${shape.label} ${Math.round(shape.w / zoom)}×${Math.round(shape.h / zoom)}`, shape.x + 4, shape.y + 14)
    }
  }, [tab, shapes, zoom])

  const point = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    let x = ((event.clientX - rect.left) / rect.width) * canvas.width
    let y = ((event.clientY - rect.top) / rect.height) * canvas.height
    if (snap) {
      const grid = 20 * zoom
      x = Math.round(x / grid) * grid
      y = Math.round(y / grid) * grid
    }
    return { x, y }
  }

  const summary = [
    `Concrete: ${showResult(concreteOut)}`,
    `Framing: ${showResult(frameOut)}`,
    `Drywall: ${showResult(dryOut)}`,
    `Paint: ${showResult(paintOut)}`,
    `Roofing: ${showResult(roofOut)}`,
    `Cover: ${showResult(coverOut)}`,
  ].join('\n')

  const exportPlan = (kind: 'csv' | 'md' | 'json') => {
    if (typeof budget === 'string') {
      setStatus(budget)
      return
    }
    if (kind === 'json') {
      download('gantryvane-construction.json', JSON.stringify({ format: 'gantryvane-construction', version: 1, plan, checks }, null, 2), 'application/json')
      return
    }
    if (kind === 'csv') {
      const rows = [['phase', 'done', 'sampleRate'], ...PHASES.map((phase) => [phase, plan.checks[phase] ? 'yes' : 'no', plan.rates[phase] ?? ''])]
      download('gantryvane-construction.csv', rows.map((row) => row.map((cell) => csvSafe(String(cell))).join(',')).join('\n'), 'text/csv')
      return
    }
    download('gantryvane-construction.md', `# Construction sample plan\n\n${PHASES.map((phase) => `- [${plan.checks[phase] ? 'x' : ' '}] ${phase}: sample rate ${plan.rates[phase]}`).join('\n')}\n\nContingency ${plan.contingency}%\nSample total ${budget.total}\n`, 'text/markdown')
  }

  return (
    <div className="stack">
      <div className="banner warn"><strong>{BUILD_NOTE}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. Estimates stay in this browser.</p>
      <div className="row">
        {([
          ['materials', 'Materials'],
          ['geometry', 'Geometry'],
          ['planner', 'Planner'],
          ['sketch', 'Sketcher'],
          ['trades', 'Trades'],
          ['permits', 'Checklists'],
        ] as const).map(([id, label]) => (
          <button key={id} className={`tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {tab === 'materials' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Materials & Quantities Estimator</h2>
          <label className="field">Waste factor %
            <input value={waste} onChange={(event) => setWaste(event.target.value)} />
          </label>
          <h3 style={{ margin: 0 }}>Concrete</h3>
          <div className="row">
            <select value={concrete.kind} onChange={(event) => setConcrete({ ...concrete, kind: event.target.value as typeof concrete.kind })}>
              <option value="slab">Slab</option>
              <option value="footing">Footing</option>
              <option value="column">Cylindrical column</option>
            </select>
            <input value={concrete.a} onChange={(event) => setConcrete({ ...concrete, a: event.target.value })} aria-label="Concrete first dimension" />
            <input value={concrete.b} onChange={(event) => setConcrete({ ...concrete, b: event.target.value })} aria-label="Concrete second dimension" />
            {concrete.kind !== 'column' && <input value={concrete.c} onChange={(event) => setConcrete({ ...concrete, c: event.target.value })} aria-label="Concrete thickness inches" />}
          </div>
          <p>{showResult(concreteOut)}</p>
          <h3 style={{ margin: 0 }}>Framing / Lumber</h3>
          <div className="row">
            <input value={frame.length} onChange={(event) => setFrame({ ...frame, length: event.target.value })} aria-label="Wall length" />
            <input value={frame.height} onChange={(event) => setFrame({ ...frame, height: event.target.value })} aria-label="Wall height" />
            <select value={frame.spacing} onChange={(event) => setFrame({ ...frame, spacing: event.target.value })}>
              <option value="16">16 in OC</option>
              <option value="24">24 in OC</option>
            </select>
            <input value={frame.openings} onChange={(event) => setFrame({ ...frame, openings: event.target.value })} aria-label="Opening width" />
          </div>
          <p>{showResult(frameOut)}</p>
          <h3 style={{ margin: 0 }}>Drywall</h3>
          <div className="row">
            <input value={walls.length} onChange={(event) => setWalls({ ...walls, length: event.target.value })} aria-label="Room length" />
            <input value={walls.width} onChange={(event) => setWalls({ ...walls, width: event.target.value })} aria-label="Room width" />
            <input value={walls.height} onChange={(event) => setWalls({ ...walls, height: event.target.value })} aria-label="Room height" />
            <input value={walls.openings} onChange={(event) => setWalls({ ...walls, openings: event.target.value })} aria-label="Drywall openings" />
          </div>
          <p>{showResult(dryOut)}</p>
          <h3 style={{ margin: 0 }}>Paint</h3>
          <div className="row">
            <input value={paintIn.walls} onChange={(event) => setPaintIn({ ...paintIn, walls: event.target.value })} aria-label="Paint walls" />
            <input value={paintIn.ceiling} onChange={(event) => setPaintIn({ ...paintIn, ceiling: event.target.value })} aria-label="Paint ceiling" />
            <input value={paintIn.openings} onChange={(event) => setPaintIn({ ...paintIn, openings: event.target.value })} aria-label="Paint openings" />
            <input value={paintIn.coats} onChange={(event) => setPaintIn({ ...paintIn, coats: event.target.value })} aria-label="Paint coats" />
          </div>
          <p>{showResult(paintOut)}</p>
          <h3 style={{ margin: 0 }}>Roofing</h3>
          <div className="row">
            <input value={roof.area} onChange={(event) => setRoof({ ...roof, area: event.target.value })} aria-label="Roof footprint" />
            <input value={roof.rise} onChange={(event) => setRoof({ ...roof, rise: event.target.value })} aria-label="Roof rise" />
          </div>
          <p>{showResult(roofOut)}</p>
          <h3 style={{ margin: 0 }}>Tile / Flooring and Gravel / Mulch / Topsoil</h3>
          <div className="row">
            <select value={coverIn.kind} onChange={(event) => setCoverIn({ ...coverIn, kind: event.target.value })}>
              <option value="tile">Tile / flooring</option>
              <option value="gravel">Gravel</option>
              <option value="mulch">Mulch</option>
              <option value="topsoil">Topsoil</option>
            </select>
            <input value={coverIn.area} onChange={(event) => setCoverIn({ ...coverIn, area: event.target.value })} aria-label="Cover area" />
            <input value={coverIn.depth} onChange={(event) => setCoverIn({ ...coverIn, depth: event.target.value })} aria-label="Cover depth" />
            <input value={coverIn.density} onChange={(event) => setCoverIn({ ...coverIn, density: event.target.value })} aria-label="Cover density" />
          </div>
          <p>{showResult(coverOut)}</p>
          <button className="ghost" onClick={() => {
            const problem = finitePositive(wasteN, 'Waste', true)
            setStatus(problem || note('Construction estimate', summary))
            recordEvent('Learning', 'Construction', 'Saved a materials estimate.')
          }}>Save estimate summary to AI Log & Notes</button>
        </section>
      )}

      {tab === 'geometry' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Geometry, Pitch & Layout Helpers</h2>
          <h3 style={{ margin: 0 }}>Stair stringer</h3>
          <div className="row">
            <input value={stair.rise} onChange={(event) => setStair({ ...stair, rise: event.target.value })} aria-label="Total rise" />
            <input value={stair.target} onChange={(event) => setStair({ ...stair, target: event.target.value })} aria-label="Target riser" />
          </div>
          <p>{showResult(stairOut)}</p>
          <h3 style={{ margin: 0 }}>Roof pitch / rafter</h3>
          <input value={rise} onChange={(event) => setRise(event.target.value)} aria-label="Pitch rise" />
          <p>{showResult(pitchOut)}</p>
          <h3 style={{ margin: 0 }}>Board feet</h3>
          <div className="row">
            <input value={lumber.t} onChange={(event) => setLumber({ ...lumber, t: event.target.value })} aria-label="Board thickness" />
            <input value={lumber.w} onChange={(event) => setLumber({ ...lumber, w: event.target.value })} aria-label="Board width" />
            <input value={lumber.l} onChange={(event) => setLumber({ ...lumber, l: event.target.value })} aria-label="Board length" />
            <input value={lumber.n} onChange={(event) => setLumber({ ...lumber, n: event.target.value })} aria-label="Board count" />
          </div>
          <p>{showResult(boardOut)}</p>
          <h3 style={{ margin: 0 }}>Drainage slope</h3>
          <div className="row">
            <input value={drain.rise} onChange={(event) => setDrain({ ...drain, rise: event.target.value })} aria-label="Drain rise" />
            <input value={drain.run} onChange={(event) => setDrain({ ...drain, run: event.target.value })} aria-label="Drain run" />
          </div>
          <p>{showResult(slopeOut)}</p>
          <h3 style={{ margin: 0 }}>3-4-5 square-up</h3>
          <div className="row">
            <input value={square.a} onChange={(event) => setSquare({ ...square, a: event.target.value })} aria-label="Side A" />
            <input value={square.b} onChange={(event) => setSquare({ ...square, b: event.target.value })} aria-label="Side B" />
          </div>
          <p>{showResult(squareOut)}</p>
          <h3 style={{ margin: 0 }}>Decimal, fractional inches, and metric tape</h3>
          <input value={tape} onChange={(event) => setTape(event.target.value)} aria-label="Decimal inches" />
          <p>{Number.isFinite(num(tape)) ? `${inchesToFraction(num(tape))} in · ${(num(tape) * 25.4).toFixed(2)} mm` : 'Enter a finite inch value.'}</p>
          <input value={tapeFrac} onChange={(event) => setTapeFrac(event.target.value)} aria-label="Fractional inches" placeholder="3 1/2" />
          <p>{fractionToInches(tapeFrac)}</p>
        </section>
      )}

      {tab === 'planner' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Project Planner, Sample Budget & Checklist</h2>
          <p className="muted">Sample unit rates are user-entered educational placeholders. There is no live pricing feed and no bank or card field.</p>
          {PHASES.map((phase) => (
            <label className="row" key={phase}>
              <input type="checkbox" checked={Boolean(plan.checks[phase])} onChange={(event) => persistPlan({ ...plan, checks: { ...plan.checks, [phase]: event.target.checked } })} />
              {phase}
              <input value={plan.rates[phase] ?? ''} onChange={(event) => persistPlan({ ...plan, rates: { ...plan.rates, [phase]: event.target.value } })} aria-label={`${phase} sample rate`} />
            </label>
          ))}
          <label className="field">Contingency %
            <input value={plan.contingency} onChange={(event) => persistPlan({ ...plan, contingency: event.target.value })} />
          </label>
          <p>{typeof budget === 'string' ? budget : `Sample subtotal ${budget.subtotal} · sample total with contingency ${budget.total}`}</p>
          <div className="row">
            <button className="ghost" onClick={() => exportPlan('csv')}>Export CSV</button>
            <button className="ghost" onClick={() => exportPlan('md')}>Export Markdown</button>
            <button className="ghost" onClick={() => exportPlan('json')}>Export JSON</button>
            <label className="ghost file-btn">Import JSON
              <input type="file" accept="application/json,.json" onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (!file) return
                void file.text().then((raw) => {
                  try {
                    const parsed = JSON.parse(raw) as { format?: string; version?: number; plan?: PlanState; checks?: CheckState }
                    if (parsed.format !== 'gantryvane-construction' || parsed.version !== 1 || !parsed.plan || !parsed.checks) {
                      setStatus('That construction file is not valid.')
                      return
                    }
                    persistPlan(parsed.plan)
                    persistChecks(parsed.checks)
                    setStatus('Imported the construction plan.')
                  } catch {
                    setStatus('That file is not valid JSON.')
                  }
                })
              }} />
            </label>
          </div>
        </section>
      )}

      {tab === 'sketch' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>2D Floorplan & Site Sketcher</h2>
          <div className="row">
            {TOOLS.map((item) => (
              <button key={item} className={`chip ${tool === item ? 'active' : ''}`} onClick={() => setTool(item)}>{item}</button>
            ))}
          </div>
          <div className="row">
            <button className="ghost" onClick={() => setZoom((value) => Math.min(2.5, value + 0.25))}>Zoom in</button>
            <button className="ghost" onClick={() => setZoom((value) => Math.max(0.5, value - 0.25))}>Zoom out</button>
            <button className={`chip ${snap ? 'active' : ''}`} onClick={() => setSnap((value) => !value)}>Grid snap</button>
            <button className="ghost" onClick={() => {
              const previous = undo[undo.length - 1]
              if (!previous) return
              setShapes(previous)
              setUndo((current) => current.slice(0, -1))
            }}>Undo</button>
            <button className="ghost" onClick={() => { setUndo((current) => [...current, shapes]); setShapes([]) }}>Clear</button>
            <button className="ghost" onClick={() => setStatus(note('Floorplan snapshot', shapes.map((shape) => `${shape.label} at ${Math.round(shape.x)},${Math.round(shape.y)} size ${Math.round(shape.w)}×${Math.round(shape.h)}`).join('\n') || 'Empty sketch'))}>Save Snapshot to AI Notes</button>
          </div>
          <canvas
            ref={canvasRef}
            className="world-canvas"
            width={640}
            height={400}
            onPointerDown={(event) => setDraft(point(event))}
            onPointerUp={(event) => {
              if (!draft) return
              const end = point(event)
              const w = Math.max(12, Math.abs(end.x - draft.x))
              const h = Math.max(12, Math.abs(end.y - draft.y))
              setUndo((current) => [...current, shapes])
              setShapes((current) => [...current, { id: `${Date.now()}`, kind: tool, x: Math.min(draft.x, end.x), y: Math.min(draft.y, end.y), w, h, label: tool }])
              setDraft(null)
            }}
          />
          <p className="muted">Drag on the grid to sketch. Live labels show width and height in canvas units.</p>
        </section>
      )}

      {tab === 'trades' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Trades, Modern Building & Safety Reference</h2>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search trades and safety" />
          {guides.map((card) => (
            <article className="card stack" key={card.id}>
              <strong>{card.title}</strong>
              <span className="muted">{card.category}</span>
              <p style={{ margin: 0 }}>{card.body}</p>
              <div className="row">
                <button className="ghost" onClick={() => speakAloud(`${card.title}. ${card.body}`, loadVoicePrefs())}>Read Aloud</button>
                <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
                <button className="ghost" onClick={() => setStatus(note(card.title, card.body))}>Save to AI Notes</button>
                <button className="ghost" onClick={() => setStatus(teach(`What is ${card.title}?`, card.body))}>Add Q&A to Teach GantryVane</button>
              </div>
            </article>
          ))}
        </section>
      )}

      {tab === 'permits' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Generic Permit, Inspection & Punch-List Templates</h2>
          <p className="muted">Educational checklists only. They make no city-specific legal claim and include no personal address.</p>
          {Object.entries(CHECKLISTS).map(([group, items]) => (
            <div className="stack" key={group}>
              <h3 style={{ margin: 0 }}>{group}</h3>
              {items.map((item) => (
                <label className="row" key={item}>
                  <input type="checkbox" checked={Boolean(checks[item])} onChange={(event) => persistChecks({ ...checks, [item]: event.target.checked })} />
                  {item}
                </label>
              ))}
            </div>
          ))}
          <button className="ghost" onClick={() => {
            const done = Object.entries(checks).filter(([, value]) => value).map(([item]) => item)
            setStatus(note('Construction checklists', done.join('\n') || 'No checklist items marked yet.'))
            recordEvent('Learning', 'Construction', 'Logged checklist progress.')
          }}>Log checklists to AI Log & Notes</button>
        </section>
      )}
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

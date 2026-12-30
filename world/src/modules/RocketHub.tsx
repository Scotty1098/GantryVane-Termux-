import { useEffect, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import {
  ANATOMY,
  ORBIT_PRESETS,
  ROCKET_GUIDES,
  ROCKET_NOTE,
  VEHICLES,
  circularOrbit,
  createMission,
  dynamicPressure,
  hohmann,
  stackDeltaV,
  stepMission,
  tsiolkovsky,
  twr,
  type LandingMode,
  type SimConfig,
  type SimState,
} from '../lib/rockets'
import { pickSection } from '../lib/sectionJump'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'
import { SpaceportSync } from './SpaceportSync'

type Tab = 'sim' | 'calc' | 'anatomy' | 'compare' | 'library'

function note(title: string, body: string, category: 'Learning' | 'Space' = 'Space'): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category, author: 'User', pinned: false, sourceRef: 'rockets' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function teach(question: string, answer: string): string {
  const keyword = question.toLowerCase().replace(/[?]/g, '').slice(0, 80)
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(keyword), answer, category: 'Engineering' as const, source: 'Rockets', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === draft.title)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  recordEvent('Space', 'Rockets', `Saved local Q&A: ${draft.title}`)
  return `Saved “${draft.title}” to local Chat memory.`
}

function openWorld(target: 'globe' | 'space' | 'other') {
  localStorage.setItem('fl-world-open', JSON.stringify(target))
  window.location.hash = '#/world'
}

function fmt(value: number, digits = 2): string {
  return Number.isFinite(value) ? value.toFixed(digits) : '—'
}

export function RocketHub() {
  const [tab, setTab] = useState<Tab>(() => pickSection(['sim', 'calc', 'anatomy', 'compare', 'library'] as const, 'sim'))
  const [config, setConfig] = useState<SimConfig>({ thrustScale: 1, stageMass: 120_000, fuelFraction: 0.82, landing: 'pad' })
  const [sim, setSim] = useState<SimState>(() => createMission({ thrustScale: 1, stageMass: 120_000, fuelFraction: 0.82, landing: 'pad' }))
  const [playing, setPlaying] = useState(false)
  const [status, setStatus] = useState('')
  const [isp, setIsp] = useState('300')
  const [masses, setMasses] = useState({ m0: '120000', mf: '30000' })
  const [stack, setStack] = useState({ payload: '4000', isp1: '280', wet1: '100000', dry1: '12000', isp2: '340', wet2: '18000', dry2: '3000' })
  const [twrIn, setTwrIn] = useState({ thrust: '1600000', mass: '120000', body: 'earth' as 'earth' | 'moon' | 'mars' })
  const [orbitAlt, setOrbitAlt] = useState('400000')
  const [hohmannIn, setHohmannIn] = useState({ a: '400000', b: '35786000' })
  const [maxq, setMaxq] = useState({ alt: '11000', speed: '400' })
  const [part, setPart] = useState(ANATOMY[0].id)
  const [query, setQuery] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const simRef = useRef(sim)
  const configRef = useRef(config)
  const playRef = useRef(playing)
  useEffect(() => {
    simRef.current = sim
    configRef.current = config
    playRef.current = playing
  }, [sim, config, playing])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0
    let last = performance.now()
    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      if (playRef.current) {
        const next = stepMission(simRef.current, dt, configRef.current)
        simRef.current = next
        setSim(next)
      }
      const ctx = canvas.getContext('2d')
      if (ctx) {
        const state = simRef.current
        ctx.fillStyle = '#071018'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.fillStyle = '#1d3b2a'
        ctx.fillRect(0, canvas.height - 36, canvas.width, 36)
        ctx.fillStyle = '#d7e6ff'
        ctx.fillRect(70, canvas.height - 42, 36, 8)
        if (configRef.current.landing === 'tower') {
          ctx.strokeStyle = '#f0b429'
          ctx.beginPath()
          ctx.moveTo(88, canvas.height - 42)
          ctx.lineTo(88, canvas.height - 110)
          ctx.lineTo(120, canvas.height - 96)
          ctx.stroke()
        }
        const mapY = (meters: number) => canvas.height - 40 - Math.min(canvas.height - 60, (meters / 120_000) * (canvas.height - 60))
        const mapX = (meters: number) => 80 + Math.min(canvas.width - 120, meters / 40)
        ctx.fillStyle = '#3dd6c6'
        ctx.fillRect(mapX(state.x) - 4, mapY(state.y) - 18, 8, 18)
        if (state.staged) {
          ctx.save()
          ctx.translate(mapX(state.boosterX), mapY(state.boosterY))
          ctx.rotate((state.boosterAngle * Math.PI) / 180)
          ctx.fillStyle = '#f0b429'
          ctx.fillRect(-4, -16, 8, 16)
          ctx.restore()
        }
        ctx.fillStyle = '#d7e6ff'
        ctx.font = '12px sans-serif'
        ctx.fillText(state.phase, 12, 18)
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [tab])

  const reset = () => {
    const next = createMission(config)
    setSim(next)
    simRef.current = next
    setPlaying(false)
  }

  const rocket = tsiolkovsky(Number(isp), Number(masses.m0), Number(masses.mf))
  const stacked = stackDeltaV([
    { isp: Number(stack.isp1), wet: Number(stack.wet1), dry: Number(stack.dry1) },
    { isp: Number(stack.isp2), wet: Number(stack.wet2), dry: Number(stack.dry2) },
  ], Number(stack.payload))
  const twrOut = twr(Number(twrIn.thrust), Number(twrIn.mass), twrIn.body)
  const orbit = circularOrbit(Number(orbitAlt))
  const transfer = hohmann(Number(hohmannIn.a), Number(hohmannIn.b))
  const q = Number.isFinite(Number(maxq.alt)) && Number.isFinite(Number(maxq.speed)) && Number(maxq.speed) >= 0
    ? dynamicPressure(Number(maxq.alt), Number(maxq.speed))
    : Number.NaN
  const selected = ANATOMY.find((item) => item.id === part) ?? ANATOMY[0]
  const guides = ROCKET_GUIDES.filter((card) => `${card.title} ${card.body} ${card.category}`.toLowerCase().includes(query.trim().toLowerCase()))
  const fuelPct = sim.fuel0 > 0 ? (sim.fuel / sim.fuel0) * 100 : 0

  return (
    <div className="stack">
      <div className="banner warn"><strong>{ROCKET_NOTE}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. Generic Two-Stage Reusable Launcher and Heavy Booster Concept only.</p>
      <SpaceportSync place="Rockets & Boosters" />
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/space-gps?section=radiation' }}>Open Radiation-Belt Exit Path</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/terraforming' }}>Open Terraforming Lab</button>
      </div>
      <div className="row">
        {([
          ['sim', 'Launch sim'],
          ['calc', 'Calculators'],
          ['anatomy', 'Anatomy'],
          ['compare', 'Compare'],
          ['library', 'Library'],
        ] as const).map(([id, label]) => (
          <button key={id} className={`tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {tab === 'sim' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>2D Launch, Stage Separation & Booster Landing</h2>
          <canvas ref={canvasRef} className="world-canvas" width={640} height={360} />
          <div className="hud-grid">
            <span>Altitude {fmt(sim.y, 0)} m</span>
            <span>Vertical {fmt(sim.vy)} m/s</span>
            <span>Horizontal {fmt(sim.vx)} m/s</span>
            <span>G-load {fmt(sim.gLoad)}</span>
            <span>TWR {fmt(sim.twr)}</span>
            <span>Propellant {fmt(fuelPct, 1)}%</span>
            <span>Max-Q {fmt(sim.maxQ, 0)} Pa</span>
            <span>Phase {sim.phase}</span>
          </div>
          <label className="field">Thrust scale
            <input type="range" min="0.6" max="1.4" step="0.05" value={config.thrustScale} onChange={(event) => setConfig({ ...config, thrustScale: Number(event.target.value) })} />
          </label>
          <label className="field">Stage mass
            <input type="range" min="20000" max="400000" step="5000" value={config.stageMass} onChange={(event) => setConfig({ ...config, stageMass: Number(event.target.value) })} />
          </label>
          <label className="field">Fuel fraction
            <input type="range" min="0.55" max="0.92" step="0.01" value={config.fuelFraction} onChange={(event) => setConfig({ ...config, fuelFraction: Number(event.target.value) })} />
          </label>
          <div className="row">
            {([
              ['expendable', 'Expendable'],
              ['pad', 'Pad Landing'],
              ['tower', 'Tower Catch Concept'],
            ] as const).map(([id, label]) => (
              <button key={id} className={`chip ${config.landing === id ? 'active' : ''}`} onClick={() => setConfig({ ...config, landing: id as LandingMode })}>{label}</button>
            ))}
          </div>
          <div className="row">
            <button className="primary" onClick={() => setPlaying(true)}>Play</button>
            <button className="ghost" onClick={() => setPlaying(false)}>Pause</button>
            <button className="ghost" onClick={reset}>Reset</button>
            <button className="ghost" onClick={() => {
              const body = `Phase ${sim.phase}. Altitude ${fmt(sim.y, 0)} m. Vertical ${fmt(sim.vy)} m/s. Horizontal ${fmt(sim.vx)} m/s. G-load ${fmt(sim.gLoad)}. TWR ${fmt(sim.twr)}. Propellant ${fmt(fuelPct, 1)}%. Max-Q ${fmt(sim.maxQ, 0)} Pa. Mode ${config.landing}.`
              setStatus(note('Launch mission log', body))
              recordEvent('Space', 'Rockets', 'Saved a mission log.')
            }}>Save Mission Log to AI Notes</button>
          </div>
        </section>
      )}

      {tab === 'calc' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Propulsion & Orbital Calculators</h2>
          <h3 style={{ margin: 0 }}>Tsiolkovsky rocket equation</h3>
          <div className="row">
            <input value={isp} onChange={(event) => setIsp(event.target.value)} aria-label="Isp" />
            <input value={masses.m0} onChange={(event) => setMasses({ ...masses, m0: event.target.value })} aria-label="Initial mass" />
            <input value={masses.mf} onChange={(event) => setMasses({ ...masses, mf: event.target.value })} aria-label="Final mass" />
          </div>
          <p>{'error' in rocket ? rocket.error : `Δv = ${fmt(rocket.dv, 1)} m/s`}</p>
          <h3 style={{ margin: 0 }}>Two-stage stacker</h3>
          <div className="row">
            <input value={stack.payload} onChange={(event) => setStack({ ...stack, payload: event.target.value })} aria-label="Payload" />
            <input value={stack.isp1} onChange={(event) => setStack({ ...stack, isp1: event.target.value })} aria-label="Stage 1 Isp" />
            <input value={stack.wet1} onChange={(event) => setStack({ ...stack, wet1: event.target.value })} aria-label="Stage 1 wet" />
            <input value={stack.dry1} onChange={(event) => setStack({ ...stack, dry1: event.target.value })} aria-label="Stage 1 dry" />
            <input value={stack.isp2} onChange={(event) => setStack({ ...stack, isp2: event.target.value })} aria-label="Stage 2 Isp" />
            <input value={stack.wet2} onChange={(event) => setStack({ ...stack, wet2: event.target.value })} aria-label="Stage 2 wet" />
            <input value={stack.dry2} onChange={(event) => setStack({ ...stack, dry2: event.target.value })} aria-label="Stage 2 dry" />
          </div>
          {'error' in stacked ? <p>{stacked.error}</p> : (
            <>
              <p>Stage 1 Δv {fmt(stacked.perStage[0], 1)} m/s · Stage 2 Δv {fmt(stacked.perStage[1], 1)} m/s · Total {fmt(stacked.total, 1)} m/s · Payload fraction {fmt(stacked.payloadFraction * 100, 2)}%</p>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.min(100, stacked.payloadFraction * 400)}%` }} /></div>
            </>
          )}
          <h3 style={{ margin: 0 }}>Thrust-to-weight ratio</h3>
          <div className="row">
            <input value={twrIn.thrust} onChange={(event) => setTwrIn({ ...twrIn, thrust: event.target.value })} aria-label="Thrust" />
            <input value={twrIn.mass} onChange={(event) => setTwrIn({ ...twrIn, mass: event.target.value })} aria-label="Mass" />
            <select value={twrIn.body} onChange={(event) => setTwrIn({ ...twrIn, body: event.target.value as typeof twrIn.body })}>
              <option value="earth">Earth</option>
              <option value="moon">Moon</option>
              <option value="mars">Mars</option>
            </select>
          </div>
          <p>{typeof twrOut === 'string' ? twrOut : `TWR ${fmt(twrOut, 3)}`}</p>
          <h3 style={{ margin: 0 }}>Circular orbital velocity and period</h3>
          <div className="row">
            {Object.entries(ORBIT_PRESETS).map(([name, alt]) => (
              <button key={name} className="chip" onClick={() => setOrbitAlt(String(alt))}>{name}</button>
            ))}
            <input value={orbitAlt} onChange={(event) => setOrbitAlt(event.target.value)} aria-label="Orbit altitude" />
          </div>
          <p>{'error' in orbit ? orbit.error : `Speed ${fmt(orbit.speed, 1)} m/s · Period ${fmt(orbit.period / 60, 1)} min`}</p>
          <h3 style={{ margin: 0 }}>Hohmann transfer</h3>
          <div className="row">
            <input value={hohmannIn.a} onChange={(event) => setHohmannIn({ ...hohmannIn, a: event.target.value })} aria-label="Hohmann start" />
            <input value={hohmannIn.b} onChange={(event) => setHohmannIn({ ...hohmannIn, b: event.target.value })} aria-label="Hohmann end" />
          </div>
          <p>{'error' in transfer ? transfer.error : `Burn 1 ${fmt(transfer.dv1, 1)} m/s · Burn 2 ${fmt(transfer.dv2, 1)} m/s · Total ${fmt(transfer.total, 1)} m/s`}</p>
          <h3 style={{ margin: 0 }}>Max-Q / dynamic pressure</h3>
          <div className="row">
            <input value={maxq.alt} onChange={(event) => setMaxq({ ...maxq, alt: event.target.value })} aria-label="Max-Q altitude" />
            <input value={maxq.speed} onChange={(event) => setMaxq({ ...maxq, speed: event.target.value })} aria-label="Max-Q speed" />
          </div>
          <p>{Number.isFinite(q) ? `q = ${fmt(q, 1)} Pa` : 'Enter a finite altitude and a speed of zero or greater.'}</p>
        </section>
      )}

      {tab === 'anatomy' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Reusable Booster & Vehicle Anatomy</h2>
          <svg className="rocket-svg" viewBox="0 0 220 420" role="img" aria-label="Generic reusable launcher schematic">
            <polygon points="110,12 86,70 134,70" fill={part === 'fairing' ? '#3dd6c6' : '#8aa0b8'} onClick={() => setPart('fairing')} />
            <rect x="86" y="70" width="48" height="70" fill={part === 'upper' ? '#3dd6c6' : '#6d8299'} onClick={() => setPart('upper')} />
            <rect x="82" y="140" width="56" height="16" fill={part === 'inter' ? '#3dd6c6' : '#f0b429'} onClick={() => setPart('inter')} />
            <rect x="78" y="156" width="64" height="150" fill={part === 'tanks' ? '#3dd6c6' : '#4d647c'} onClick={() => setPart('tanks')} />
            <polygon points="78,180 58,210 78,200" fill={part === 'fins' ? '#3dd6c6' : '#d7e6ff'} onClick={() => setPart('fins')} />
            <polygon points="142,180 162,210 142,200" fill={part === 'fins' ? '#3dd6c6' : '#d7e6ff'} onClick={() => setPart('fins')} />
            <rect x="86" y="306" width="48" height="40" fill={part === 'engines' ? '#3dd6c6' : '#c4653a'} onClick={() => setPart('engines')} />
            <polygon points="86,346 70,390 96,360" fill={part === 'legs' ? '#3dd6c6' : '#93a4b8'} onClick={() => setPart('legs')} />
            <polygon points="134,346 150,390 124,360" fill={part === 'legs' ? '#3dd6c6' : '#93a4b8'} onClick={() => setPart('legs')} />
            <rect x="90" y="300" width="40" height="8" fill={part === 'tps' ? '#3dd6c6' : '#ff7b72'} onClick={() => setPart('tps')} />
          </svg>
          <div className="row">
            {ANATOMY.map((item) => (
              <button key={item.id} className={`chip ${part === item.id ? 'active' : ''}`} onClick={() => setPart(item.id)}>{item.title}</button>
            ))}
          </div>
          <article className="card stack">
            <strong>{selected.title}</strong>
            <p style={{ margin: 0 }}>{selected.body}</p>
          </article>
        </section>
      )}

      {tab === 'compare' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Launch Vehicle Concept Presets</h2>
          <p className="muted">Approximate educational order-of-magnitude specs. No official logos or affiliation.</p>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Concept</th><th>LEO capacity</th><th>Stages</th><th>Reusability</th><th>Typical Δv budget</th></tr>
              </thead>
              <tbody>
                {VEHICLES.map((row) => (
                  <tr key={row.name}><td>{row.name}</td><td>{row.leo}</td><td>{row.stages}</td><td>{row.reuse}</td><td>{row.dv}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'library' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Spaceflight & Propulsion Reference Library</h2>
          <div className="row">
            <button className="ghost" onClick={() => openWorld('globe')}>Open AI World Earth / Globe View</button>
            <button className="ghost" onClick={() => openWorld('space')}>Open AI World Space View / Solar System</button>
            <button className="ghost" onClick={() => openWorld('other')}>Open Other Worlds</button>
            <button className="ghost" onClick={() => openWorld('space')}>Open Astrobiology</button>
          </div>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search spaceflight guides" />
          {guides.map((card) => (
            <article className="card stack" key={card.id}>
              <strong>{card.title}</strong>
              <span className="muted">{card.category}</span>
              <p style={{ margin: 0 }}>{card.body}</p>
              <div className="row">
                <button className="ghost" onClick={() => speakAloud(`${card.title}. ${card.body}`, loadVoicePrefs())}>Read Aloud</button>
                <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
                <button className="ghost" onClick={() => setStatus(note(card.title, card.body))}>Save to AI Notes</button>
                <button className="ghost" onClick={() => setStatus(teach(card.question, card.answer))}>Add Q&A to Teach GantryVane</button>
              </div>
            </article>
          ))}
        </section>
      )}
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import { loadJson, saveJson, uid } from '../lib/storage'
import {
  EARTH_BASELINE,
  STAGES,
  TERRA_GUIDES,
  TERRAFORM_NOTE,
  WORLDS,
  baselineFor,
  clamp,
  defaultControls,
  habitability,
  type HabitatStrategy,
  type ShieldMode,
  type TerraControls,
  type WorldId,
} from '../lib/terraforming'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'

const SAVE_KEY = 'fl-terraforming-scenarios'

type SavedScenario = { id: string; name: string; controls: TerraControls }

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Space', author: 'User', pinned: false, sourceRef: 'terraforming' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function teach(question: string, answer: string): string {
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(question), answer, category: 'Engineering' as const, source: 'Terraforming Lab', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === draft.title)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  return `Saved “${draft.title}” to local Chat memory.`
}

function fmt(value: number, digits = 2): string {
  return Number.isFinite(value) ? value.toFixed(digits) : '—'
}

export function TerraformingHub() {
  const [controls, setControls] = useState<TerraControls>(() => defaultControls('mars'))
  const [playing, setPlaying] = useState(false)
  const [query, setQuery] = useState('')
  const [scenarioName, setScenarioName] = useState('Mars dome study')
  const [saved, setSaved] = useState<SavedScenario[]>(() => loadJson(SAVE_KEY, []))
  const [status, setStatus] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const controlsRef = useRef(controls)
  const playRef = useRef(false)
  const result = useMemo(() => habitability(controls), [controls])
  const world = baselineFor(controls.worldId)
  const guides = TERRA_GUIDES.filter((card) => `${card.title} ${card.body}`.toLowerCase().includes(query.trim().toLowerCase()))

  useEffect(() => {
    controlsRef.current = controls
    playRef.current = playing
  }, [controls, playing])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      if (playRef.current) {
        setControls((current) => {
          const stage = Math.min(4, current.stage + dt * 0.25)
          return { ...current, stage }
        })
        if (controlsRef.current.stage >= 4) setPlaying(false)
      }
      const ctx = canvas.getContext('2d')
      if (ctx) drawPlanet(ctx, canvas, controlsRef.current)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const patch = (next: Partial<TerraControls>) => setControls((current) => ({ ...current, ...next }))

  const chooseWorld = (worldId: WorldId) => {
    setControls(defaultControls(worldId))
    setPlaying(false)
  }

  return (
    <div className="stack">
      <div className="banner warn"><strong>{TERRAFORM_NOTE}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. Known baseline facts, theoretical engineering concepts, and fictional ideas stay labeled separately. No agency affiliation.</p>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/space' }}>Open Space</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/measurements' }}>Open Measurements</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/space-gps' }}>Open Space GPS</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/rockets' }}>Open Rockets & Boosters</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/space' }}>Open Atmosphere Layers</button>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Planet Transformation Visualizer</h2>
        <div className="row">
          {WORLDS.map((item) => <button key={item.id} className={`chip ${controls.worldId === item.id ? 'active' : ''}`} onClick={() => chooseWorld(item.id)}>{item.name}</button>)}
          <button className={`chip ${controls.worldId === 'custom' ? 'active' : ''}`} onClick={() => chooseWorld('custom')}>Custom Fictional Exoplanet</button>
        </div>
        {controls.worldId === 'custom' && <p className="evidence-badge">Fictional Concept</p>}
        <p><strong>Known Baseline Facts.</strong> {controls.worldId === 'custom' ? 'Custom sliders are fictional.' : `${world.name}: about ${world.pressureBar} bar, ${world.tempC} °C, ${world.gravityG} g. ${world.atmosphere}. Magnetic field: ${world.magnetic}.`}</p>
        <canvas ref={canvasRef} className="world-canvas" width={640} height={360} aria-label="Planet transformation visualizer" />
        <div className="row">
          <button className="primary" onClick={() => setPlaying((value) => !value)}>{playing ? 'Pause' : 'Play'}</button>
          <button className="ghost" onClick={() => { setPlaying(false); patch({ stage: 0 }) }}>Reset</button>
        </div>
        <label className="field">{STAGES[Math.round(clamp(controls.stage, 0, 4))]}
          <input type="range" min={0} max={400} value={Math.round(controls.stage * 100)} onChange={(event) => patch({ stage: clamp(Number(event.target.value) / 100, 0, 4) })} />
        </label>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Climate, Atmosphere & Habitability Controls</h2>
        <p className="muted">Theoretical Engineering Concepts. Values are illustrative.</p>
        <label className="field">Atmospheric pressure {fmt(controls.pressureBar, 3)} bar
          <input type="range" min={0} max={1000} value={Math.round(controls.pressureBar * 10)} onChange={(event) => patch({ pressureBar: clamp(Number(event.target.value) / 10, 0, 100) })} />
        </label>
        <label className="field">CO2 / greenhouse factor {fmt(controls.greenhouse, 0)}
          <input type="range" min={0} max={100} value={controls.greenhouse} onChange={(event) => patch({ greenhouse: clamp(Number(event.target.value), 0, 100) })} />
        </label>
        <label className="field">O2 / N2 buffer mix {fmt(controls.oxygenMix, 0)}% oxygen
          <input type="range" min={0} max={40} value={controls.oxygenMix} onChange={(event) => patch({ oxygenMix: clamp(Number(event.target.value), 0, 40) })} />
        </label>
        <label className="field">Water / hydrosphere coverage {fmt(controls.waterPct, 0)}%
          <input type="range" min={0} max={100} value={controls.waterPct} onChange={(event) => patch({ waterPct: clamp(Number(event.target.value), 0, 100) })} />
        </label>
        <label className="field">Orbital mirrors / solar flux adjustment {fmt(controls.solarPct, 0)}%
          <input type="range" min={-80} max={80} value={controls.solarPct} onChange={(event) => patch({ solarPct: clamp(Number(event.target.value), -80, 80) })} />
        </label>
        {controls.worldId === 'custom' && (
          <>
            <label className="field">Fictional gravity {fmt(controls.customGravity, 2)} g
              <input type="range" min={5} max={200} value={Math.round(controls.customGravity * 100)} onChange={(event) => patch({ customGravity: clamp(Number(event.target.value) / 100, 0.05, 2) })} />
            </label>
            <label className="field">Fictional baseline temperature {fmt(controls.customTemp, 0)} °C
              <input type="range" min={-220} max={500} value={controls.customTemp} onChange={(event) => patch({ customTemp: clamp(Number(event.target.value), -220, 500) })} />
            </label>
          </>
        )}
        <label className="field">Soil remediation / bio-seeding {fmt(controls.soil, 0)}
          <input type="range" min={0} max={100} value={controls.soil} onChange={(event) => patch({ soil: clamp(Number(event.target.value), 0, 100) })} />
        </label>
        <div className="row">
          <button className={`chip ${controls.shield === 'none' ? 'active' : ''}`} onClick={() => patch({ shield: 'none' as ShieldMode })}>Magnetic Shield: None</button>
          <button className={`chip ${controls.shield === 'l1' ? 'active' : ''}`} onClick={() => patch({ shield: 'l1' as ShieldMode })}>Conceptual L1 Shield</button>
        </div>
        <div className="row">
          <button className={`chip ${controls.strategy === 'open' ? 'active' : ''}`} onClick={() => patch({ strategy: 'open' as HabitatStrategy })}>Open-Air Terraforming Concept</button>
          <button className={`chip ${controls.strategy === 'domes' ? 'active' : ''}`} onClick={() => patch({ strategy: 'domes' as HabitatStrategy })}>Enclosed Domes / Paraterraforming</button>
        </div>
        <div className="hud-grid">
          <div className="card">Habitability Index {result.index} / 100</div>
          <div className="card">Model temperature {fmt(result.tempC, 1)} °C</div>
          <div className="card">Model pressure {fmt(result.pressureBar, 3)} bar</div>
          <div className="card">{controls.strategy === 'domes' ? 'Domes are the nearer-term path' : 'Open-air path is long-horizon'}</div>
        </div>
        <strong>Major Limiting Constraints</strong>
        {result.limits.map((item) => <p key={item}>{item}</p>)}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Comparison Table</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>World</th><th>Gravity</th><th>Pressure</th><th>Temp</th><th>Sunlight</th><th>Day</th><th>Magnetic field</th><th>Bottleneck</th><th>Near-term approach</th></tr>
            </thead>
            <tbody>
              {[...WORLDS, EARTH_BASELINE].map((item) => (
                <tr key={item.name}>
                  <td>{item.name}</td>
                  <td>{item.gravityG} g</td>
                  <td>{item.pressureBar} bar</td>
                  <td>{item.tempC} °C</td>
                  <td>{item.sunlight}</td>
                  <td>{item.dayHours} h</td>
                  <td>{item.magnetic}</td>
                  <td>{item.bottleneck}</td>
                  <td>{item.nearTerm}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Planetary Protection & Ethics</h2>
        <article className="card">
          <p>If a world might host native microbial life, survey and protection come before altering it. No native life has been confirmed on these worlds. Safeguarding Earth’s existing habitable climate is vastly easier than rebuilding one elsewhere.</p>
        </article>
        <p className="muted">Fictional Sci-Fi Ideas, such as instant breathable air or gravity control, are not treated as engineering options here.</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Reality Check Guides</h2>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search greenhouse, escape, domes, protection, Earth..." />
        {guides.map((card) => (
          <article className="card stack" key={card.id}>
            <strong>{card.title}</strong>
            <p style={{ margin: 0 }}>{card.body}</p>
            <div className="row">
              <button className="ghost" onClick={() => speakAloud(`${card.title}. ${card.body}`, loadVoicePrefs())}>Read Aloud</button>
              <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
              <button className="ghost" onClick={() => setStatus(note(card.title, card.body))}>Save to AI Notes</button>
              <button className="ghost" onClick={() => setStatus(teach(card.title, card.body))}>Add Q&A to Teach GantryVane</button>
            </div>
          </article>
        ))}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Saved Scenarios</h2>
        <div className="row">
          <input value={scenarioName} onChange={(event) => setScenarioName(event.target.value)} placeholder="Scenario name" />
          <button className="ghost" onClick={() => {
            const name = scenarioName.trim()
            if (!name || name.length > 40) { setStatus('Enter a short scenario name.'); return }
            const next = [{ id: uid('terra'), name, controls }, ...saved].slice(0, 12)
            setSaved(next)
            saveJson(SAVE_KEY, next)
            setStatus(`Saved scenario “${name}”.`)
          }}>Save scenario</button>
          <button className="ghost" onClick={() => {
            setStatus(note(scenarioName || 'Terraforming scenario', `${controls.worldId} · index ${result.index} · ${controls.strategy} · stage ${controls.stage.toFixed(1)} · pressure ${controls.pressureBar} bar`))
            recordEvent('Space', 'Terraforming Lab', 'Saved a terraforming scenario.')
          }}>Save Scenario to AI Notes</button>
        </div>
        {saved.map((item) => (
          <article className="card row" key={item.id}>
            <span>{item.name} · {item.controls.worldId}</span>
            <button className="ghost" onClick={() => setControls(item.controls)}>Load</button>
            <button className="ghost" onClick={() => {
              const next = saved.filter((entry) => entry.id !== item.id)
              setSaved(next)
              saveJson(SAVE_KEY, next)
            }}>Delete</button>
          </article>
        ))}
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

function drawPlanet(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, controls: TerraControls) {
  ctx.fillStyle = '#05070c'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const cx = canvas.width / 2
  const cy = canvas.height / 2 + 8
  const radius = 118
  const water = clamp(controls.waterPct, 0, 100) / 100
  const stage = clamp(controls.stage, 0, 4)
  const green = clamp((controls.soil / 100) * (stage / 4) * (controls.strategy === 'domes' ? 0.45 : 1), 0, 1)
  const gradient = ctx.createRadialGradient(cx - 30, cy - 30, 20, cx, cy, radius)
  const rock = controls.worldId === 'venus' ? '#c9842a' : controls.worldId === 'europa' || controls.worldId === 'titan' ? '#d9e6f2' : '#a35b3c'
  gradient.addColorStop(0, '#f4efe6')
  gradient.addColorStop(0.35, rock)
  gradient.addColorStop(1, '#1b2430')
  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.fill()
  if (water > 0.05) {
    ctx.fillStyle = `rgba(40, 110, 180, ${0.25 + water * 0.55})`
    ctx.beginPath()
    ctx.ellipse(cx, cy + 20, radius * 0.9, radius * (0.25 + water * 0.45), 0, 0, Math.PI * 2)
    ctx.fill()
  }
  if (green > 0.05) {
    ctx.fillStyle = `rgba(46, 140, 78, ${0.3 + green * 0.5})`
    ctx.beginPath()
    ctx.ellipse(cx - 20, cy + 10, radius * 0.45, radius * 0.22, -0.4, 0, Math.PI * 2)
    ctx.fill()
  }
  const ice = clamp(1 - stage / 4 - controls.greenhouse / 180, 0.05, 0.8)
  ctx.fillStyle = `rgba(235, 245, 255, ${ice})`
  ctx.beginPath()
  ctx.ellipse(cx, cy - radius + 16, 46, 16, 0, 0, Math.PI * 2)
  ctx.fill()
  if (controls.strategy === 'domes' || stage >= 1) {
    ctx.strokeStyle = 'rgba(180, 230, 255, 0.9)'
    ctx.beginPath()
    ctx.arc(cx + 30, cy + 24, 16, Math.PI, 0)
    ctx.stroke()
  }
  if (controls.pressureBar > 0.2 || stage >= 2) {
    ctx.strokeStyle = 'rgba(220, 235, 255, 0.45)'
    ctx.beginPath()
    ctx.arc(cx, cy, radius + 10, 0, Math.PI * 2)
    ctx.stroke()
  }
  if (controls.solarPct !== 0) {
    ctx.fillStyle = '#f0b429'
    ctx.fillRect(cx + radius + 28, cy - 40, 10, 80)
    ctx.fillText(controls.solarPct < 0 ? 'Sunshade' : 'Mirrors', cx + radius + 8, cy - 48)
  }
  if (controls.shield === 'l1') {
    ctx.strokeStyle = '#3dd6c6'
    ctx.beginPath()
    ctx.arc(cx - radius - 36, cy, 28, -0.9, 0.9)
    ctx.stroke()
    ctx.fillStyle = '#d7e6ff'
    ctx.fillText('L1 shield concept', 16, 28)
  }
  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText('Illustrative shaded sphere. Not a climate forecast.', 16, canvas.height - 16)
}

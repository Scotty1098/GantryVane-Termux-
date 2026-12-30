import { useEffect, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import {
  DISTANCE_LADDER,
  DISTANCE_UNITS,
  GALAXIES,
  MEASURE_NOTE,
  METHOD_CARDS,
  PLANETS,
  SPEEDS,
  STARS,
  UNIVERSE_CARDS,
  convertDistance,
  csvSafe,
  formatDistance,
  galaxyById,
  galaxySeparation,
  lcdmLookback,
  lightTime,
  parseCustomStar,
  planetById,
  planetSeparation,
  showGalaxyUnits,
  starDistance,
  starXYZ,
  travelHours,
} from '../lib/measurements'
import { pickSection } from '../lib/sectionJump'
import { loadJson, saveJson } from '../lib/storage'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'

type Tab = 'planets' | 'stars' | 'galaxies' | 'universes' | 'route' | 'convert' | 'methods'
const TABS = ['planets', 'stars', 'galaxies', 'universes', 'route', 'convert', 'methods'] as const
const ROUTE_KEY = 'fl-measurements-route'

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Space', author: 'User', pinned: false, sourceRef: 'measurements' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function teach(question: string, answer: string): string {
  const keyword = question.toLowerCase().replace(/[?]/g, '').slice(0, 80)
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(keyword), answer, category: 'General' as const, source: 'Measurements', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === draft.title)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  recordEvent('Space', 'Measurements', `Saved local Q&A: ${draft.title}`)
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

function showKm(km: number): string {
  const packed = formatDistance(km)
  const light = lightTime(km)
  if ('error' in light) return light.error
  return `${packed.km.toExponential(4)} km · ${packed.mi.toExponential(4)} mi · ${packed.au.toFixed(4)} AU · light ${light.seconds.toFixed(1)} s / ${light.minutes.toFixed(2)} min / ${light.hours.toFixed(3)} h`
}

function lightSeconds(km: number): number | null {
  const light = lightTime(km)
  return 'error' in light ? null : light.seconds
}

function lightYears(km: number): number | null {
  const light = lightTime(km)
  return 'error' in light ? null : light.years
}

export function MeasurementsHub() {
  const [tab, setTab] = useState<Tab>(() => pickSection(TABS, 'planets'))
  const [a, setA] = useState('earth')
  const [b, setB] = useState('mars')
  const [phase, setPhase] = useState(60)
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]['id']>('probe')
  const [starA, setStarA] = useState('sun')
  const [starB, setStarB] = useState('proxima')
  const [custom, setCustom] = useState({ ra: '14.495', dec: '-62.68', dist: '4.2465' })
  const [useCustom, setUseCustom] = useState(false)
  const [yaw, setYaw] = useState(0.6)
  const [pitch, setPitch] = useState(0.3)
  const [route, setRoute] = useState<string[]>(() => loadJson(ROUTE_KEY, ['earth', 'mars', 'jupiter', 'saturn']))
  const [routeKind, setRouteKind] = useState<'planet' | 'star' | 'galaxy'>('planet')
  const [galaxyFrom, setGalaxyFrom] = useState('earth')
  const [galaxyTo, setGalaxyTo] = useState('m31')
  const [galaxyQuery, setGalaxyQuery] = useState('')
  const [pairMode, setPairMode] = useState(false)
  const [unitValue, setUnitValue] = useState('1')
  const [unitFrom, setUnitFrom] = useState('AU')
  const [unitTo, setUnitTo] = useState('km')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const planetCanvas = useRef<HTMLCanvasElement | null>(null)
  const starCanvas = useRef<HTMLCanvasElement | null>(null)
  const ladderCanvas = useRef<HTMLCanvasElement | null>(null)
  const universeCanvas = useRef<HTMLCanvasElement | null>(null)
  const drag = useRef({ on: false, x: 0, y: 0 })

  const sep = planetSeparation(a, b, phase)
  const chosenSpeed = SPEEDS.find((item) => item.id === speed) ?? SPEEDS[2]
  const leftStar = STARS.find((item) => item.id === starA) ?? STARS[0]
  const rightStar = useCustom ? parseCustomStar(custom.ra, custom.dec, custom.dist) : (STARS.find((item) => item.id === starB) ?? STARS[1])
  const starSep = 'error' in rightStar ? rightStar : starDistance(leftStar, rightStar)
  const converted = convertDistance(Number(unitValue), unitFrom, unitTo)
  const galaxySep = galaxySeparation(pairMode ? galaxyFrom : 'earth', galaxyTo)
  const quasarModel = lcdmLookback(0.158)
  const galaxyChoices = GALAXIES.filter((item) => `${item.name} ${item.group} ${item.note} ${item.rangeNote}`.toLowerCase().includes(galaxyQuery.trim().toLowerCase()))
  const visibleGalaxies = galaxyChoices.length ? galaxyChoices : GALAXIES

  const persistRoute = (next: string[]) => {
    setRoute(next)
    saveJson(ROUTE_KEY, next)
  }

  useEffect(() => {
    const canvas = planetCanvas.current
    if (!canvas || tab !== 'planets' || 'error' in sep) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#05070c'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const cx = canvas.width / 2
    const cy = canvas.height / 2
    const scale = 18
    ctx.fillStyle = '#f0b429'
    ctx.beginPath()
    ctx.arc(cx, cy, 8, 0, Math.PI * 2)
    ctx.fill()
    const place = (id: string, angle: number) => {
      const body = planetById(id)
      const radius = (body.parent === 'earth' ? planetById('earth').aAU : body.aAU) * scale * 8
      if (body.id !== 'sun') {
        ctx.strokeStyle = 'rgba(255,255,255,0.15)'
        ctx.beginPath()
        ctx.arc(cx, cy, Math.max(12, radius), 0, Math.PI * 2)
        ctx.stroke()
      }
      const rad = (angle * Math.PI) / 180
      return { x: cx + Math.cos(rad) * (body.id === 'sun' ? 0 : Math.max(12, radius)), y: cy + Math.sin(rad) * (body.id === 'sun' ? 0 : Math.max(12, radius)) }
    }
    const pa = place(a, 0)
    const pb = place(b, phase)
    ctx.strokeStyle = '#3dd6c6'
    ctx.beginPath()
    ctx.moveTo(pa.x, pa.y)
    ctx.lineTo(pb.x, pb.y)
    ctx.stroke()
    ctx.fillStyle = '#d7e6ff'
    ctx.beginPath(); ctx.arc(pa.x, pa.y, 5, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.arc(pb.x, pb.y, 5, 0, Math.PI * 2); ctx.fill()
    ctx.fillText(`${planetById(a).name} → ${planetById(b).name}`, 12, 18)
    ctx.fillText(`${sep.phaseKm.toExponential(3)} km`, 12, 36)
  }, [tab, a, b, phase, sep])

  useEffect(() => {
    const canvas = starCanvas.current
    if (!canvas || tab !== 'stars' || 'error' in rightStar) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#05070c'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const points = STARS.map((star) => {
      const xyz = starXYZ(star.raHours, star.decDeg, Math.min(star.distLy, 40) || 0.2)
      if ('error' in xyz) return null
      const x1 = xyz.x * Math.cos(yaw) - xyz.y * Math.sin(yaw)
      const y1 = xyz.x * Math.sin(yaw) + xyz.y * Math.cos(yaw)
      const y2 = y1 * Math.cos(pitch) - xyz.z * Math.sin(pitch)
      return { id: star.id, name: star.name, x: canvas.width / 2 + x1 * 6, y: canvas.height / 2 + y2 * 6 }
    }).filter((item) => item !== null)
    const customPoint = useCustom ? starXYZ(rightStar.raHours, rightStar.decDeg, Math.min(rightStar.distLy, 40) || 0.2) : null
    ctx.fillStyle = '#d7e6ff'
    for (const point of points) {
      ctx.beginPath()
      ctx.arc(point.x, point.y, point.id === starA || point.id === starB ? 4 : 2, 0, Math.PI * 2)
      ctx.fill()
    }
    const from = points.find((item) => item.id === starA)
    const to = useCustom && customPoint && !('error' in customPoint)
      ? (() => {
          const x1 = customPoint.x * Math.cos(yaw) - customPoint.y * Math.sin(yaw)
          const y1 = customPoint.x * Math.sin(yaw) + customPoint.y * Math.cos(yaw)
          const y2 = y1 * Math.cos(pitch) - customPoint.z * Math.sin(pitch)
          return { x: canvas.width / 2 + x1 * 6, y: canvas.height / 2 + y2 * 6 }
        })()
      : points.find((item) => item.id === starB)
    if (from && to) {
      ctx.strokeStyle = '#3dd6c6'
      ctx.beginPath()
      ctx.moveTo(from.x, from.y)
      ctx.lineTo(to.x, to.y)
      ctx.stroke()
    }
    ctx.fillStyle = '#d7e6ff'
    ctx.fillText('Drag to orbit the catalog map. Distances above 40 ly are compressed for display.', 12, 18)
  }, [tab, starA, starB, yaw, pitch, useCustom, rightStar])

  useEffect(() => {
    const canvas = ladderCanvas.current
    if (!canvas || tab !== 'galaxies') return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#05070c'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const values = DISTANCE_LADDER.map((item) => item.ly).filter((value) => Number.isFinite(value) && value > 0)
    const min = Math.min(...values)
    const max = Math.max(...values)
    const logMin = Math.log10(min)
    const logMax = Math.log10(max)
    ctx.fillStyle = '#d7e6ff'
    ctx.fillText('Log-scale cosmic distance ladder. Approximate educational distances.', 12, 18)
    DISTANCE_LADDER.forEach((item, index) => {
      const y = 36 + index * 30
      const span = logMax - logMin
      const width = span > 0 && item.ly > 0 ? ((Math.log10(item.ly) - logMin) / span) * (canvas.width - 220) : 0
      ctx.fillStyle = '#3dd6c6'
      ctx.fillRect(200, y, Math.max(2, width), 14)
      ctx.fillStyle = '#d7e6ff'
      ctx.fillText(item.label, 8, y + 12)
    })
  }, [tab])

  useEffect(() => {
    const canvas = universeCanvas.current
    if (!canvas || tab !== 'universes') return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#05070c'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const cx = canvas.width / 2
    const cy = canvas.height / 2 + 8
    ctx.strokeStyle = '#3dd6c6'
    ctx.beginPath()
    ctx.arc(cx, cy, 78, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#d7e6ff'
    ctx.fillText('Observable horizon', cx - 52, cy + 4)
    ctx.strokeStyle = 'rgba(215,230,255,0.35)'
    ctx.setLineDash([6, 6])
    ctx.beginPath()
    ctx.arc(cx, cy, 130, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillText('Unknown extent of our universe', cx - 78, 28)
    ctx.strokeStyle = '#f0b429'
    ctx.beginPath()
    ctx.arc(cx - 150, cy + 70, 28, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx + 156, cy - 64, 24, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#f0b429'
    ctx.fillText('Hypothetical pockets', 16, canvas.height - 28)
    ctx.fillStyle = '#d7e6ff'
    ctx.fillText('Conceptual Only — Not to Scale, Not Measured', 16, canvas.height - 10)
  }, [tab])

  const routeRows = route.map((id, index) => {
    if (index === 0) return { from: id, to: id, km: 0 }
    const prev = route[index - 1]
    if (routeKind === 'planet') {
      const leg = planetSeparation(prev, id, 60)
      return { from: prev, to: id, km: 'error' in leg ? Number.NaN : leg.meanKm }
    }
    if (routeKind === 'galaxy') {
      const leg = galaxySeparation(prev, id)
      if ('error' in leg) return { from: prev, to: id, km: Number.NaN }
      return { from: prev, to: id, km: leg.comovingLy * 9.4607304725808e12 }
    }
    const left = STARS.find((item) => item.id === prev)
    const right = STARS.find((item) => item.id === id)
    if (!left || !right) return { from: prev, to: id, km: Number.NaN }
    const leg = starDistance(left, right)
    return { from: prev, to: id, km: 'error' in leg ? Number.NaN : leg.km }
  }).slice(1)
  const routeTotal = routeRows.reduce((sum, row) => sum + (Number.isFinite(row.km) ? row.km : 0), 0)
  const routeLight = lightTime(routeTotal)
  const methods = METHOD_CARDS.filter((card) => `${card.title} ${card.body}`.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <div className="stack">
      <div className="banner warn"><strong>{MEASURE_NOTE}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. Real cataloged stars are separate from fictional Other Worlds.</p>
      <div className="row">
        {([
          ['planets', 'Planets'],
          ['stars', 'Stars'],
          ['galaxies', 'Earth to Galaxies'],
          ['universes', 'Other Universes'],
          ['route', 'Route'],
          ['convert', 'Converter'],
          ['methods', 'Methods'],
        ] as const).map(([id, label]) => (
          <button key={id} className={`tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/space' }}>Open Space</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/rockets' }}>Open Rockets & Boosters</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/math' }}>Open Mathematics</button>
      </div>

      {tab === 'planets' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Planet-to-Planet Distance Measurer</h2>
          <div className="row">
            <select value={a} onChange={(event) => setA(event.target.value)}>{PLANETS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
            <select value={b} onChange={(event) => setB(event.target.value)}>{PLANETS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
            <select value={speed} onChange={(event) => setSpeed(event.target.value as typeof speed)}>{SPEEDS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
          </div>
          <label className="field">Orbital phase angle: {phase}°
            <input type="range" min={0} max={360} value={phase} onChange={(event) => setPhase(Number(event.target.value))} />
          </label>
          {'error' in sep ? <p>{sep.error}</p> : (
            <>
              <p>Closest (min): {showKm(sep.minKm)}</p>
              <p>Farthest (max): {showKm(sep.maxKm)}</p>
              <p>Phase separation: {showKm(sep.phaseKm)}</p>
              <p>Mean-date approximation, labeled approximate schematic: {showKm(sep.meanKm)}</p>
              <p>One-way light-time at phase: {lightSeconds(sep.phaseKm) === null ? '—' : `${lightSeconds(sep.phaseKm)!.toFixed(1)} s`}. Round-trip: {lightSeconds(sep.phaseKm) === null ? '—' : `${(lightSeconds(sep.phaseKm)! * 2).toFixed(1)} s`}.</p>
              <p>Travel time at {chosenSpeed.label}: {(() => { const hours = travelHours(sep.phaseKm, chosenSpeed.kms); return typeof hours === 'string' ? hours : `${hours.toFixed(2)} h one way, ${(hours * 2).toFixed(2)} h round trip` })()}</p>
            </>
          )}
          <canvas ref={planetCanvas} className="world-canvas" width={640} height={360} />
        </section>
      )}

      {tab === 'stars' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Star-to-Star 3D Distance Measurer</h2>
          <div className="row">
            <select value={starA} onChange={(event) => setStarA(event.target.value)}>{STARS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
            <select value={starB} onChange={(event) => setStarB(event.target.value)} disabled={useCustom}>{STARS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
            <label className="row"><input type="checkbox" checked={useCustom} onChange={(event) => setUseCustom(event.target.checked)} /> Custom RA, Dec, distance</label>
          </div>
          {useCustom && (
            <div className="row">
              <input value={custom.ra} onChange={(event) => setCustom({ ...custom, ra: event.target.value })} aria-label="Custom RA hours" />
              <input value={custom.dec} onChange={(event) => setCustom({ ...custom, dec: event.target.value })} aria-label="Custom declination" />
              <input value={custom.dist} onChange={(event) => setCustom({ ...custom, dist: event.target.value })} aria-label="Custom distance ly" />
            </div>
          )}
          <p className="muted">{leftStar.note} {'error' in rightStar ? '' : STARS.find((item) => item.id === starB)?.note}</p>
          {'error' in starSep ? <p>{starSep.error}</p> : (
            <p>{starSep.ly.toFixed(3)} ly · {starSep.pc.toFixed(3)} pc · {starSep.au.toExponential(4)} AU · {starSep.km.toExponential(4)} km · {starSep.mi.toExponential(4)} mi · light {lightYears(starSep.km) === null ? '—' : `${lightYears(starSep.km)!.toFixed(3)} yr`}</p>
          )}
          <canvas
            ref={starCanvas}
            className="world-canvas"
            width={640}
            height={360}
            onPointerDown={(event) => { drag.current = { on: true, x: event.clientX, y: event.clientY } }}
            onPointerUp={() => { drag.current.on = false }}
            onPointerMove={(event) => {
              if (!drag.current.on) return
              setYaw((value) => value + (event.clientX - drag.current.x) * 0.01)
              setPitch((value) => Math.max(-1.2, Math.min(1.2, value + (event.clientY - drag.current.y) * 0.01)))
              drag.current = { on: true, x: event.clientX, y: event.clientY }
            }}
          />
        </section>
      )}

      {tab === 'galaxies' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Earth → Galaxy Distance Measurer</h2>
          <p className="muted">Approximate published educational estimates. Parallax and distance-ladder uncertainty apply. For high-redshift galaxies, light-travel time is much smaller than the current comoving distance.</p>
          <input value={galaxyQuery} onChange={(event) => setGalaxyQuery(event.target.value)} placeholder="Search galaxies, Andromeda, horizon..." />
          <label className="row"><input type="checkbox" checked={pairMode} onChange={(event) => setPairMode(event.target.checked)} /> Galaxy ↔ Galaxy approximate 3D separation</label>
          <div className="row">
            {pairMode && (
              <select value={galaxyFrom} onChange={(event) => setGalaxyFrom(event.target.value)}>
                {visibleGalaxies.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            )}
            <select value={galaxyTo} onChange={(event) => setGalaxyTo(event.target.value)}>
              {visibleGalaxies.filter((item) => item.id !== 'earth').map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </div>
          <p><strong>{galaxyById(pairMode ? galaxyFrom : 'earth').name} → {galaxyById(galaxyTo).name}</strong> · {galaxyById(galaxyTo).group}</p>
          <p className="muted">{galaxyById(galaxyTo).note} {galaxyById(galaxyTo).rangeNote}</p>
          {'error' in galaxySep ? <p>{galaxySep.error}</p> : (
            <>
              {galaxySep.split ? (
                <>
                  <p>Light-travel time: {showGalaxyUnits(galaxySep.lightTravelLy)}</p>
                  <p>Current comoving / proper-distance estimate: {showGalaxyUnits(galaxySep.comovingLy)}</p>
                </>
              ) : (
                <p>{showGalaxyUnits(galaxySep.comovingLy)}</p>
              )}
              <p className="muted">{galaxySep.note}</p>
              {galaxyById(galaxyTo).id === '3c273' && !('error' in quasarModel) && (
                <p className="muted">Educational ΛCDM sketch for z ≈ 0.158: light-travel about {quasarModel.lightTravelGly.toFixed(2)} Gly and comoving about {quasarModel.comovingGly.toFixed(2)} Gly. The catalog keeps the published ~2.4 Gly light-travel figure and shows comoving distance separately.</p>
              )}
              {galaxyById(galaxyTo).group === 'Horizon' && <p>Observable diameter is about 93 Gly. This edge is a horizon, not a galaxy.</p>}
            </>
          )}
          <div className="row">
            <button className="ghost" onClick={() => speakAloud(`${galaxyById(galaxyTo).name}. ${galaxyById(galaxyTo).note} ${'error' in galaxySep ? galaxySep.error : galaxySep.note}`, loadVoicePrefs())}>Read Aloud</button>
            <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
            <button className="ghost" onClick={() => setStatus(note(galaxyById(galaxyTo).name, `${galaxyById(galaxyTo).note} ${galaxyById(galaxyTo).rangeNote}`))}>Save to AI Notes</button>
            <button className="ghost" onClick={() => setStatus(teach(`How far is ${galaxyById(galaxyTo).name}?`, galaxyById(galaxyTo).z > 0.1 ? `${galaxyById(galaxyTo).name} has an approximate light-travel time of ${galaxyById(galaxyTo).lightTravelLy / 1e9} billion years and a larger current comoving distance of about ${galaxyById(galaxyTo).comovingLy / 1e9} billion light-years. These are different quantities.` : `${galaxyById(galaxyTo).name} is about ${galaxyById(galaxyTo).rangeNote} This is an approximate published educational estimate.`))}>Add Q&A to Teach GantryVane</button>
          </div>
          <h3 style={{ margin: 0 }}>Log-Scale Cosmic Distance Ladder</h3>
          <canvas ref={ladderCanvas} className="world-canvas" width={640} height={360} />
        </section>
      )}

      {tab === 'universes' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Other Universes (Theoretical / Unproven)</h2>
          <span className="evidence-badge">Hypothetical — Not Observed / Distance Not Measurable</span>
          <p>There is no confirmed observational evidence that other universes exist, and no measurable physical distance from Earth to another universe. Light-years and kilometers apply within our own spacetime and observable universe.</p>
          <canvas ref={universeCanvas} className="world-canvas" width={640} height={360} />
          <p className="muted">Space → Other Worlds contains fictional sci-fi worlds inside GantryVane. Those story worlds are not real other universes.</p>
          <button className="ghost" onClick={() => { window.location.hash = '#/world?section=other' }}>Open fictional Other Worlds</button>
          {UNIVERSE_CARDS.map((card) => (
            <article className="card stack" key={card.id}>
              <strong>{card.title}</strong>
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

      {tab === 'route' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Multi-Waypoint Cosmic Route Measurer</h2>
          <div className="row">
            <button className={`chip ${routeKind === 'planet' ? 'active' : ''}`} onClick={() => { setRouteKind('planet'); persistRoute(['earth', 'mars', 'jupiter', 'saturn']) }}>Planets</button>
            <button className={`chip ${routeKind === 'star' ? 'active' : ''}`} onClick={() => { setRouteKind('star'); persistRoute(['sun', 'proxima', 'sirius']) }}>Stars</button>
            <button className={`chip ${routeKind === 'galaxy' ? 'active' : ''}`} onClick={() => { setRouteKind('galaxy'); persistRoute(['earth', 'lmc', 'm31', 'm87']) }}>Galaxies</button>
          </div>
          {route.map((id, index) => (
            <div className="row" key={`${id}-${index}`}>
              <select value={id} onChange={(event) => persistRoute(route.map((item, i) => (i === index ? event.target.value : item)))}>
                {(routeKind === 'planet' ? PLANETS : routeKind === 'star' ? STARS : GALAXIES).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              <button className="ghost" onClick={() => persistRoute(route.filter((_, i) => i !== index))}>Remove</button>
            </div>
          ))}
          <button className="ghost" onClick={() => persistRoute([...route, routeKind === 'star' ? 'sun' : 'earth'].slice(0, 8))}>Add waypoint</button>
          {route.length < 2 ? <p>Add at least two waypoints.</p> : routeRows.some((row) => !Number.isFinite(row.km)) ? <p>A route leg could not be measured.</p> : (
            <>
              {routeRows.map((row, index) => <p key={`${row.from}-${row.to}-${index}`}>{row.from} → {row.to}: {routeKind === 'galaxy' ? showGalaxyUnits(row.km / 9.4607304725808e12) : showKm(row.km)}</p>)}
              <p>Cumulative total: {routeKind === 'galaxy' ? showGalaxyUnits(routeTotal / 9.4607304725808e12) : showKm(routeTotal)}</p>
              <p>Total light-time: {'error' in routeLight ? routeLight.error : `${routeLight.hours.toFixed(3)} h · ${routeLight.years.toFixed(4)} yr`}</p>
              {routeKind === 'galaxy' && <p className="muted">Galaxy route totals use catalog or comoving distances. For high-redshift legs, light-travel time is a different quantity from current comoving distance.</p>}
            </>
          )}
          <div className="row">
            <button className="ghost" onClick={() => download('gantryvane-route.csv', ['from,to,km', ...routeRows.map((row) => [row.from, row.to, String(row.km)].map(csvSafe).join(','))].join('\n'), 'text/csv')}>Export CSV</button>
            <button className="ghost" onClick={() => download('gantryvane-route.json', JSON.stringify({ format: 'gantryvane-route', version: 1, kind: routeKind, waypoints: route, legs: routeRows }, null, 2), 'application/json')}>Export JSON</button>
            <button className="ghost" onClick={() => setStatus(note('Cosmic route', route.join(' → ')))}>Save Route to AI Notes</button>
          </div>
        </section>
      )}

      {tab === 'convert' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Cosmic Distance Unit Converter</h2>
          <div className="row">
            <input value={unitValue} onChange={(event) => setUnitValue(event.target.value)} aria-label="Distance value" />
            <select value={unitFrom} onChange={(event) => setUnitFrom(event.target.value)}>{DISTANCE_UNITS.map((item) => <option key={item}>{item}</option>)}</select>
            <select value={unitTo} onChange={(event) => setUnitTo(event.target.value)}>{DISTANCE_UNITS.map((item) => <option key={item}>{item}</option>)}</select>
          </div>
          <p>{typeof converted === 'string' ? converted : `${converted} ${unitTo}`}</p>
          <p className="muted">Scale: Earth circumference about 40,075 km. Earth–Moon about 384,400 km. 1 AU = 149,597,870.7 km. Galaxy units include kly, Mly, Gly, kpc, Mpc, and Gpc.</p>
        </section>
      )}

      {tab === 'methods' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>How Astronomers Measure Distance</h2>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search measurement methods" />
          {methods.map((card) => (
            <article className="card stack" key={card.id}>
              <strong>{card.title}</strong>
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

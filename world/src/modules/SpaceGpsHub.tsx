import { useEffect, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { loadWorldSave, saveWorldSave } from '../lib/worldModel'
import { SpaceportSync } from './SpaceportSync'
import { AtmospherePanel } from './AtmospherePanel'
import { waypointProblem } from '../lib/gps'
import {
  CRUISE_PRESETS,
  METHOD_CARDS,
  SPACE_GPS_NOTE,
  bodiesForScale,
  defaultRoute,
  etaHours,
  exportRouteCsv,
  exportRouteGpx,
  formatKm,
  knownBody,
  lightDelay,
  navSteps,
  pointAlong,
  pointFor,
  routeLengthKm,
  routePoints,
  sectorFor,
  worldProbes,
  type SpaceScale,
} from '../lib/spaceGps'
import { loadJson, saveJson, uid } from '../lib/storage'
import { pickSection, readSectionParam } from '../lib/sectionJump'
import { RadiationBeltPlanner } from '../components/RadiationBeltPlanner'

type Plan = { id: string; name: string; scale: SpaceScale; stops: string[] }
const PLAN_KEY = 'fl-space-gps-plans'
const ROUTE_KEY = 'fl-space-gps-route'

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Space', author: 'User', pinned: false, sourceRef: 'space-gps' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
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

export function SpaceGpsHub() {
  const section = pickSection(['map', 'methods', 'plans'] as const, 'map')
  const [scale, setScale] = useState<SpaceScale>('inner')
  const [stops, setStops] = useState<string[]>(() => {
    const saved = loadJson<string[]>(ROUTE_KEY, defaultRoute('inner'))
    return Array.isArray(saved) && saved.length >= 2 ? saved.slice(0, 8) : defaultRoute('inner')
  })
  const [progress, setProgress] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [showRays, setShowRays] = useState(true)
  const [speedId, setSpeedId] = useState<(typeof CRUISE_PRESETS)[number]['id']>('probe')
  const [method, setMethod] = useState(METHOD_CARDS[0].id)
  const [plans, setPlans] = useState<Plan[]>(() => loadJson(PLAN_KEY, []))
  const [planName, setPlanName] = useState('Earth to Mars')
  const [status, setStatus] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const playRef = useRef(playing)
  const progressRef = useRef(progress)
  const routeRef = useRef({ scale, stops, showRays })

  const bodies = bodiesForScale(scale)
  const points = routePoints(scale, stops)
  const length = 'error' in points ? points : routeLengthKm(points)
  const craft = 'error' in points ? points : pointAlong(points, progress)
  const speed = CRUISE_PRESETS.find((item) => item.id === speedId) ?? CRUISE_PRESETS[0]
  const probes = worldProbes()
  const methodCard = METHOD_CARDS.find((item) => item.id === method) ?? METHOD_CARDS[0]

  useEffect(() => {
    if (readSectionParam() === 'radiation') document.getElementById('radiation-exit')?.scrollIntoView()
  }, [])

  useEffect(() => {
    playRef.current = playing
    progressRef.current = progress
    routeRef.current = { scale, stops, showRays }
    saveJson(ROUTE_KEY, stops)
  }, [playing, progress, scale, stops, showRays])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0
    let last = performance.now()
    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      if (playRef.current) {
        const next = Math.min(1, progressRef.current + dt * 0.08)
        progressRef.current = next
        setProgress(next)
        if (next >= 1) {
          playRef.current = false
          setPlaying(false)
        }
      }
      const ctx = canvas.getContext('2d')
      if (ctx) drawMap(ctx, canvas, routeRef.current.scale, routeRef.current.stops, progressRef.current, routeRef.current.showRays)
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [])

  const changeScale = (next: SpaceScale) => {
    setScale(next)
    setStops(defaultRoute(next))
    setProgress(0)
    setPlaying(false)
  }

  const persistPlans = (next: Plan[]) => {
    setPlans(next)
    saveJson(PLAN_KEY, next)
  }

  const remaining = craft && !('error' in craft) ? craft.remainingKm : null
  const delay = remaining === null ? null : lightDelay(remaining)
  const eta = remaining === null ? null : etaHours(remaining, speed.kms)
  const destination = bodies.find((item) => item.id === stops[stops.length - 1])?.name ?? 'destination'
  const origin = bodies.find((item) => item.id === stops[0])?.name ?? 'origin'

  return (
    <div className="stack">
      <div className="banner warn"><strong>{SPACE_GPS_NOTE}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. Real Solar System bodies and cataloged stars stay separate from fictional Other Worlds.</p>
      <SpaceportSync place="Space GPS" />
      <AtmospherePanel />
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/space' }}>Open Space</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/measurements' }}>Open Measurements</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/satellites' }}>Open Satellites</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/rockets' }}>Open Rockets & Boosters</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/space-gps?section=radiation' }}>Open Radiation-Belt Exit Path</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/world?section=gps' }}>Open Simulated AI GPS Tracker</button>
      </div>

      {(section === 'map' || section === 'plans') && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Space Navigation Map</h2>
          <div className="row">
            <button className={`chip ${scale === 'inner' ? 'active' : ''}`} onClick={() => changeScale('inner')}>Inner System (Sun → Mars)</button>
            <button className={`chip ${scale === 'full' ? 'active' : ''}`} onClick={() => changeScale('full')}>Full Solar System (Sun → Pluto)</button>
            <button className={`chip ${scale === 'interstellar' ? 'active' : ''}`} onClick={() => changeScale('interstellar')}>Interstellar (Sun → Nearby Real Stars)</button>
          </div>
          <div className="row">
            {stops.map((id, index) => (
              <select key={`${id}-${index}`} value={knownBody(scale, id) ? id : bodies[0]?.id} onChange={(event) => setStops(stops.map((item, i) => (i === index ? event.target.value : item)))}>
                {bodies.map((body) => <option key={body.id} value={body.id}>{index === 0 ? 'Origin: ' : index === stops.length - 1 ? 'Destination: ' : 'Waypoint: '}{body.name}</option>)}
              </select>
            ))}
            <button className="ghost" onClick={() => setStops(stops.length >= 8 ? stops : [...stops.slice(0, -1), stops[stops.length - 1], stops[stops.length - 1]])}>Add waypoint</button>
          </div>
          {probes.length > 0 && (
            <div className="row">
              <span className="muted">AI World probe / beacon waypoints:</span>
              {probes.map((probe) => (
                <button key={probe.id} className="chip" onClick={() => setStatus(`Synced probe waypoint “${probe.name}” as a named stop label on this simulated route.`)}>{probe.name}</button>
              ))}
            </div>
          )}
          {'error' in points ? <p>{points.error}</p> : typeof length !== 'number' ? <p>{length.error}</p> : <p>Route length: {formatKm(length)}</p>}
          <canvas ref={canvasRef} className="world-canvas" width={640} height={360} />
          <div className="row">
            <button className="primary" onClick={() => setPlaying((value) => !value)}>{playing ? 'Pause' : 'Play'}</button>
            <button className="ghost" onClick={() => { setPlaying(false); setProgress(0) }}>Reset</button>
            <label className="row"><input type="checkbox" checked={showRays} onChange={(event) => setShowRays(event.target.checked)} /> Relay Beacon / Positioning Rays</label>
            <select value={speedId} onChange={(event) => setSpeedId(event.target.value as typeof speedId)}>{CRUISE_PRESETS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
          </div>
          <label className="field">Progress scrubber
            <input type="range" min={0} max={1000} value={Math.round(progress * 1000)} onChange={(event) => { setPlaying(false); setProgress(Number(event.target.value) / 1000) }} />
          </label>
          {craft && !('error' in craft) && (
            <div className="hud-grid">
              <div className="card">x {fmt(craft.point.x, 3)} {craft.point.unit}</div>
              <div className="card">y {fmt(craft.point.y, 3)} {craft.point.unit}</div>
              <div className="card">z {fmt(craft.point.z, 3)} {craft.point.unit}</div>
              <div className="card">Sector {sectorFor(craft.point)}</div>
              <div className="card">Heading {fmt(craft.headingDeg, 1)}°</div>
              <div className="card">Remaining {formatKm(craft.remainingKm)}</div>
              <div className="card">One-way delay {delay && !('error' in delay) ? `${fmt(delay.oneWaySec, 1)} s` : '—'}</div>
              <div className="card">Round-trip delay {delay && !('error' in delay) ? `${fmt(delay.roundTripSec, 1)} s` : '—'}</div>
              <div className="card">ETA {typeof eta === 'number' ? `${fmt(eta, 2)} h` : eta ? eta.error : '—'}</div>
            </div>
          )}
          <ol>
            {navSteps(origin, destination).map((step) => <li key={step}>{step}</li>)}
          </ol>
          <button className="ghost" onClick={() => {
            if ('error' in points || typeof length !== 'number') {
              setStatus('Fix the route before logging an arrival.')
              return
            }
            const world = loadWorldSave()
            const waypoint = {
              id: uid('gps'),
              at: Date.now(),
              name: destination.slice(0, 80),
              domain: 'Space' as const,
              country: '',
              continent: '',
              lat: null,
              lon: null,
              body: destination.slice(0, 40),
              legKm: length,
              note: 'Simulated Space GPS arrival. Not a device location.',
            }
            const problem = waypointProblem(waypoint)
            if (problem) {
              setStatus(problem)
              return
            }
            saveWorldSave({ ...world, gps: [...world.gps, waypoint].slice(-200) })
            recordEvent('Space', 'Space GPS', `Logged simulated arrival at ${destination}.`)
            setStatus(`Logged arrival at ${destination} to the simulated GPS tracker.`)
          }}>Log Arrival to AI GPS Tracker</button>
        </section>
      )}

      <RadiationBeltPlanner />

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Positioning Method Switcher</h2>
        <div className="row">
          {METHOD_CARDS.map((card) => <button key={card.id} className={`chip ${method === card.id ? 'active' : ''}`} onClick={() => setMethod(card.id)}>{card.title}</button>)}
        </div>
        <article className="card"><strong>{methodCard.title}</strong><p>{methodCard.body}</p></article>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Saved Flight Plans & Exports</h2>
        <div className="row">
          <input value={planName} onChange={(event) => setPlanName(event.target.value)} placeholder="Flight plan name" />
          <button className="ghost" onClick={() => {
            const name = planName.trim()
            if (!name || name.length > 40) {
              setStatus('Enter a short flight plan name.')
              return
            }
            if ('error' in points) {
              setStatus(points.error)
              return
            }
            persistPlans([{ id: uid('plan'), name, scale, stops }, ...plans].slice(0, 12))
            setStatus(`Saved flight plan “${name}”.`)
          }}>Save plan</button>
        </div>
        {plans.map((plan) => (
          <article className="card row" key={plan.id}>
            <span>{plan.name} · {plan.scale} · {plan.stops.join(' → ')}</span>
            <button className="ghost" onClick={() => { setScale(plan.scale); setStops(plan.stops); setProgress(0) }}>Load</button>
            <button className="ghost" onClick={() => persistPlans(plans.filter((item) => item.id !== plan.id))}>Delete</button>
          </article>
        ))}
        <div className="row">
          <button className="ghost" onClick={() => { if (!('error' in points)) download('gantryvane-space-route.csv', exportRouteCsv(stops, points), 'text/csv') }}>Export CSV</button>
          <button className="ghost" onClick={() => { if (!('error' in points)) download('gantryvane-space-route.json', JSON.stringify({ format: 'gantryvane-space-gps', version: 1, scale, stops, points }, null, 2), 'application/json') }}>Export JSON</button>
          <button className="ghost" onClick={() => { if (!('error' in points)) download('gantryvane-space-route.gpx', exportRouteGpx(points), 'application/gpx+xml') }}>Export schematic GPX</button>
          <button className="ghost" onClick={() => setStatus(note(planName || 'Space flight plan', `${scale}: ${stops.join(' → ')}`))}>Save Flight Plan to AI Notes</button>
        </div>
        <p className="muted">GPX export is a synthetic schematic track. It is not an Earth GPS recording.</p>
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

function drawMap(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, scale: SpaceScale, stops: string[], progress: number, showRays: boolean) {
  ctx.fillStyle = '#05070c'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const points = routePoints(scale, stops)
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'
  for (let i = 1; i < 6; i += 1) {
    ctx.beginPath()
    ctx.moveTo((canvas.width * i) / 6, 0)
    ctx.lineTo((canvas.width * i) / 6, canvas.height)
    ctx.moveTo(0, (canvas.height * i) / 6)
    ctx.lineTo(canvas.width, (canvas.height * i) / 6)
    ctx.stroke()
  }
  if ('error' in points) {
    ctx.fillStyle = '#d7e6ff'
    ctx.fillText(points.error, 16, 24)
    return
  }
  const bodies = bodiesForScale(scale).flatMap((body) => {
    const point = pointFor(scale, body.id)
    return 'error' in point ? [] : [point]
  })
  const radius = Math.max(...bodies.map((point) => Math.hypot(point.x, point.y, point.z)), 0.2)
  const project = (point: { x: number; y: number }) => {
    const span = scale === 'interstellar' ? Math.log10(1 + radius) : radius
    const px = scale === 'interstellar' ? Math.sign(point.x) * Math.log10(1 + Math.abs(point.x)) : point.x
    const py = scale === 'interstellar' ? Math.sign(point.y) * Math.log10(1 + Math.abs(point.y)) : point.y
    return {
      x: canvas.width / 2 + (px / (span || 1)) * 150,
      y: canvas.height / 2 - (py / (span || 1)) * 150,
    }
  }
  ctx.fillStyle = '#f0b429'
  for (const body of bodies) {
    const pos = project(body)
    ctx.beginPath()
    ctx.arc(pos.x, pos.y, body.id === 'sun' ? 6 : 3, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.strokeStyle = '#3dd6c6'
  ctx.beginPath()
  points.forEach((point, index) => {
    const pos = project(point)
    if (index === 0) ctx.moveTo(pos.x, pos.y)
    else {
      const prev = project(points[index - 1])
      const midX = (prev.x + pos.x) / 2
      const midY = (prev.y + pos.y) / 2 - 18
      ctx.quadraticCurveTo(midX, midY, pos.x, pos.y)
    }
  })
  ctx.stroke()
  const craft = pointAlong(points, progress)
  if (!('error' in craft)) {
    const pos = project(craft.point)
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(pos.x, pos.y, 5, 0, Math.PI * 2)
    ctx.fill()
    if (showRays) {
      const beacons = [project({ x: 0, y: 0 }), project(points[0]), project(points[points.length - 1])]
      ctx.strokeStyle = 'rgba(240,180,41,0.7)'
      for (const beacon of beacons) {
        ctx.beginPath()
        ctx.moveTo(pos.x, pos.y)
        ctx.lineTo(beacon.x, beacon.y)
        ctx.stroke()
      }
    }
  }
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText(scale === 'interstellar' ? 'Interstellar map uses a log radial sketch. Coordinates stay in light-years.' : 'Heliocentric grid in AU. Transfer arc is a schematic.', 12, 18)
}

import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import {
  ANATOMY,
  BANDS,
  CONSTELLATION_PRESETS,
  GROUND_STATIONS,
  MISSION_CLASSES,
  ORBIT_PRESETS,
  SAT_GUIDES,
  SAT_NOTE,
  EARTH_RADIUS_KM,
  footprint,
  freeSpacePathLoss,
  orbitMetrics,
  orbitProblem,
  passDurationMin,
  propagate,
  stationElevation,
  type OrbitConfig,
  type SatState,
} from '../lib/satellites'
import { pickSection } from '../lib/sectionJump'
import { loadJson, saveJson } from '../lib/storage'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'
import { SpaceportSync } from './SpaceportSync'

type Tab = 'sim' | 'calc' | 'anatomy' | 'library'
const TABS = ['sim', 'calc', 'anatomy', 'library'] as const
const PRESET_KEY = 'fl-satellites-sim'

type SavedSim = OrbitConfig & { warp: number; stationId: string; view: 'orbit' | 'map' }

const DEFAULT_SIM: SavedSim = { altitudeKm: 400, inclinationDeg: 28, eccentricity: 0, planes: 1, satsPerPlane: 1, warp: 20, stationId: 'mid', view: 'orbit' }

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Space', author: 'User', pinned: false, sourceRef: 'satellites' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function teach(question: string, answer: string): string {
  const keyword = question.toLowerCase().replace(/[?]/g, '').slice(0, 80)
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(keyword), answer, category: 'Engineering' as const, source: 'Satellites', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === draft.title)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  recordEvent('Space', 'Satellites', `Saved local Q&A: ${draft.title}`)
  return `Saved “${draft.title}” to local Chat memory.`
}

function fmt(value: number, digits = 2): string {
  return Number.isFinite(value) ? value.toFixed(digits) : '—'
}

function loadSim(): SavedSim {
  const saved = loadJson<Partial<SavedSim>>(PRESET_KEY, DEFAULT_SIM)
  const next = { ...DEFAULT_SIM, ...saved }
  return orbitProblem(next) ? DEFAULT_SIM : next
}

export function SatelliteHub() {
  const [tab, setTab] = useState<Tab>(() => pickSection(TABS, 'sim'))
  const [config, setConfig] = useState<SavedSim>(() => loadSim())
  const [playing, setPlaying] = useState(true)
  const [showFootprint, setShowFootprint] = useState(true)
  const [showEclipse, setShowEclipse] = useState(true)
  const [showLos, setShowLos] = useState(true)
  const [selectedId, setSelectedId] = useState('p0-s0')
  const [telemetry, setTelemetry] = useState<SatState | null>(null)
  const [elev, setElev] = useState<number | null>(null)
  const [calcAlt, setCalcAlt] = useState('400')
  const [calcElev, setCalcElev] = useState('10')
  const [band, setBand] = useState<(typeof BANDS)[number]['id']>('s')
  const [part, setPart] = useState(ANATOMY[0].id)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [linkId, setLinkId] = useState('p0-s0')
  const [packets, setPackets] = useState<{ id: string; text: string }[]>([])
  const packetSeq = useRef(0)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const configRef = useRef(config)
  const playRef = useRef(playing)
  const timeRef = useRef(0)
  const viewRef = useRef(config.view)
  const flagsRef = useRef({ showFootprint, showEclipse, showLos, selectedId })
  const hitsRef = useRef<{ id: string; x: number; y: number }[]>([])

  useEffect(() => {
    configRef.current = config
    playRef.current = playing
    viewRef.current = config.view
    flagsRef.current = { showFootprint, showEclipse, showLos, selectedId }
    saveJson(PRESET_KEY, config)
  }, [config, playing, showFootprint, showEclipse, showLos, selectedId])

  const problem = orbitProblem(config)
  const metrics = orbitMetrics(config)
  const station = GROUND_STATIONS.find((item) => item.id === config.stationId) ?? GROUND_STATIONS[1]
  const calcFoot = footprint(Number(calcAlt), Number(calcElev))
  const calcMetrics = orbitMetrics({ altitudeKm: Number(calcAlt), inclinationDeg: 0, eccentricity: 0, planes: 1, satsPerPlane: 1 })
  const calcPass = passDurationMin(Number(calcAlt), Number(calcElev))
  const chosenBand = BANDS.find((item) => item.id === band) ?? BANDS[1]
  const calcLoss = 'error' in calcFoot ? calcFoot : freeSpacePathLoss(calcFoot.slantKm, chosenBand.mhz)
  const anatomy = ANATOMY.find((item) => item.id === part) ?? ANATOMY[0]
  const guides = SAT_GUIDES.filter((card) => `${card.title} ${card.body}`.toLowerCase().includes(query.trim().toLowerCase()))
  const planeCount = Number.isInteger(config.planes) && config.planes >= 1 && config.planes <= 8 ? config.planes : 1
  const slotCount = Number.isInteger(config.satsPerPlane) && config.satsPerPlane >= 1 && config.satsPerPlane <= 12 ? config.satsPerPlane : 1
  const craftIds = Array.from({ length: planeCount * slotCount }, (_, index) => `p${Math.floor(index / slotCount)}-s${index % slotCount}`)

  const currentCraft = () => {
    const sats = propagate(config, timeRef.current)
    if ('error' in sats) return null
    const id = craftIds.includes(linkId) ? linkId : craftIds[0]
    return sats.find((item) => item.id === id) ?? sats[0] ?? null
  }

  const frameBase = (command: string, sat: SatState) => ({
    simulated: true,
    label: 'SIMULATED',
    command,
    satId: sat.id,
    station: station.name,
  })

  const healthFrame = () => {
    const sat = currentCraft()
    if (!sat) return JSON.stringify({ simulated: true, label: 'SIMULATED', error: problem || 'No simulated satellite is available.' }, null, 2)
    return JSON.stringify({ ...frameBase('Ping Health', sat), health: sat.sunlit ? 'Nominal (Sim)' : 'Eclipse power (Sim)' }, null, 2)
  }

  const telemetryFrame = () => {
    const sat = currentCraft()
    if (!sat) return JSON.stringify({ simulated: true, label: 'SIMULATED', error: problem || 'No simulated satellite is available.' }, null, 2)
    const angle = stationElevation(sat, station)
    const elevDeg = typeof angle === 'number' ? angle : null
    const battery = Math.max(15, Math.min(98, Math.round((sat.sunlit ? 78 : 54) + (sat.slot % 5))))
    const snr = elevDeg === null ? null : Math.round((elevDeg + 12) * 10) / 10
    return JSON.stringify({
      ...frameBase('Pull Telemetry Frame', sat),
      altitudeKm: Number(sat.altitudeKm.toFixed(1)),
      speedKms: Number(sat.speedKms.toFixed(3)),
      power: sat.sunlit ? 'sunlit' : 'eclipse',
      batteryPct: battery,
      snrDb: snr,
      linkMarginDb: snr === null ? null : Number((snr - 6).toFixed(1)),
      latDeg: Number(sat.latDeg.toFixed(2)),
      lonDeg: Number(sat.lonDeg.toFixed(2)),
    }, null, 2)
  }

  const passFrame = () => {
    const sat = currentCraft()
    if (!sat) return JSON.stringify({ simulated: true, label: 'SIMULATED', error: problem || 'No simulated satellite is available.' }, null, 2)
    const angle = stationElevation(sat, station)
    const inView = typeof angle === 'number' && angle >= 0
    return JSON.stringify({
      ...frameBase('Check Ground-Station Pass', sat),
      elevationDeg: typeof angle === 'number' ? Number(angle.toFixed(1)) : null,
      pass: inView ? 'Signal Acquired (Sim)' : 'Out of View (Sim)',
    }, null, 2)
  }

  const pushPacket = (command: string, packet: string) => {
    packetSeq.current += 1
    const id = `sim-${packetSeq.current}`
    setPackets((current) => [{ id, text: packet }, ...current].slice(0, 12))
    setStatus(`${command} recorded as a simulated frame.`)
  }

  const update = (patch: Partial<SavedSim>) => setConfig((current) => ({ ...current, ...patch }))

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || tab !== 'sim') return
    let frame = 0
    let last = performance.now()
    let hudAt = 0
    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      if (playRef.current && !orbitProblem(configRef.current)) timeRef.current += dt * configRef.current.warp
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.fillStyle = '#05070c'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        const sats = propagate(configRef.current, timeRef.current)
        hitsRef.current = []
        if ('error' in sats) {
          ctx.fillStyle = '#d7e6ff'
          ctx.fillText(sats.error, 16, 24)
        } else if (viewRef.current === 'orbit') {
          drawOrbit(ctx, canvas, sats, configRef.current, flagsRef.current, hitsRef.current)
        } else {
          drawMap(ctx, canvas, sats, configRef.current, flagsRef.current, hitsRef.current)
        }
        if (now - hudAt > 200 && !('error' in sats)) {
          hudAt = now
          const chosen = sats.find((item) => item.id === flagsRef.current.selectedId) ?? sats[0]
          setTelemetry(chosen ?? null)
          const stationNow = GROUND_STATIONS.find((item) => item.id === configRef.current.stationId) ?? GROUND_STATIONS[1]
          const angle = chosen ? stationElevation(chosen, stationNow) : null
          setElev(typeof angle === 'number' ? angle : null)
        }
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [tab])

  const onCanvasClick = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height
    let best = ''
    let bestDist = 18
    for (const hit of hitsRef.current) {
      const dist = Math.hypot(hit.x - x, hit.y - y)
      if (dist < bestDist) {
        bestDist = dist
        best = hit.id
      }
    }
    if (best) {
      setSelectedId(best)
      setLinkId(best)
    }
  }

  return (
    <div className="stack">
      <div className="banner warn"><strong>{SAT_NOTE}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. Civilian communications, weather, Earth observation, timing, science, and CubeSat education.</p>
      <SpaceportSync place="Satellites" />
      <div className="row">
        {([
          ['sim', 'Simulator'],
          ['calc', 'Pass & Coverage'],
          ['anatomy', 'Anatomy'],
          ['library', 'Library'],
        ] as const).map(([id, label]) => (
          <button key={id} className={`tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/space' }}>Open Space</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/rockets' }}>Open Rockets & Boosters</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/measurements' }}>Open Measurements</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/space-gps?section=radiation' }}>Open Radiation-Belt Exit Path</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/space' }}>Open Highvane Orbital Station</button>
      </div>

      {tab === 'sim' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Orbital & Constellation Simulator</h2>
          <div className="row">
            <button className={`chip ${config.view === 'orbit' ? 'active' : ''}`} onClick={() => update({ view: 'orbit' })}>Equatorial / Side Orbit View</button>
            <button className={`chip ${config.view === 'map' ? 'active' : ''}`} onClick={() => update({ view: 'map' })}>Equirectangular Ground-Track Map</button>
            <button className="primary" onClick={() => setPlaying((value) => !value)}>{playing ? 'Pause' : 'Play'}</button>
            <button className="ghost" onClick={() => { timeRef.current = 0 }}>Reset</button>
          </div>
          <label className="field">Time warp: {config.warp}×
            <input type="range" min={1} max={200} value={config.warp} onChange={(event) => update({ warp: Number(event.target.value) })} />
          </label>
          <div className="row">
            {ORBIT_PRESETS.map((preset) => (
              <button key={preset.id} className="chip" onClick={() => update({ altitudeKm: preset.altitudeKm, inclinationDeg: preset.inclinationDeg, eccentricity: preset.eccentricity, planes: preset.planes, satsPerPlane: preset.satsPerPlane })}>{preset.label}</button>
            ))}
          </div>
          <div className="row">
            {CONSTELLATION_PRESETS.map((preset) => (
              <button key={preset.id} className="chip" onClick={() => update({ altitudeKm: preset.altitudeKm, inclinationDeg: preset.inclinationDeg, eccentricity: preset.eccentricity, planes: preset.planes, satsPerPlane: preset.satsPerPlane })}>{preset.label}</button>
            ))}
          </div>
          <div className="row">
            <label className="field">Altitude km<input value={String(config.altitudeKm)} onChange={(event) => update({ altitudeKm: Number(event.target.value) })} /></label>
            <label className="field">Inclination deg<input value={String(config.inclinationDeg)} onChange={(event) => update({ inclinationDeg: Number(event.target.value) })} /></label>
            <label className="field">Eccentricity<input value={String(config.eccentricity)} onChange={(event) => update({ eccentricity: Number(event.target.value) })} /></label>
            <label className="field">Planes<input value={String(config.planes)} onChange={(event) => update({ planes: Number(event.target.value) })} /></label>
            <label className="field">Sats / plane<input value={String(config.satsPerPlane)} onChange={(event) => update({ satsPerPlane: Number(event.target.value) })} /></label>
            <label className="field">Ground station
              <select value={config.stationId} onChange={(event) => update({ stationId: event.target.value })}>
                {GROUND_STATIONS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
          </div>
          <div className="row">
            <label className="row"><input type="checkbox" checked={showFootprint} onChange={(event) => setShowFootprint(event.target.checked)} /> Show Ground Footprint</label>
            <label className="row"><input type="checkbox" checked={showEclipse} onChange={(event) => setShowEclipse(event.target.checked)} /> Eclipse Shadow</label>
            <label className="row"><input type="checkbox" checked={showLos} onChange={(event) => setShowLos(event.target.checked)} /> Station Line-of-Sight</label>
          </div>
          {problem ? <p>{problem}</p> : 'error' in metrics ? <p>{metrics.error}</p> : (
            <p>Period {fmt(metrics.periodMin, 2)} min · perigee speed {fmt(metrics.speedKms, 3)} km/s · {config.planes * config.satsPerPlane} craft</p>
          )}
          <canvas ref={canvasRef} className="world-canvas" width={640} height={360} onPointerDown={onCanvasClick} />
          {telemetry && !problem && (
            <div className="hud-grid">
              <div className="card">Altitude {fmt(telemetry.altitudeKm, 1)} km</div>
              <div className="card">Speed {fmt(telemetry.speedKms, 3)} km/s</div>
              <div className="card">Period {'error' in metrics ? '—' : `${fmt(metrics.periodMin, 2)} min`}</div>
              <div className="card">Lat {fmt(telemetry.latDeg, 2)}°</div>
              <div className="card">Lon {fmt(telemetry.lonDeg, 2)}°</div>
              <div className="card">{telemetry.sunlit ? 'Sunlit' : 'Eclipse'}</div>
              <div className="card">Elevation to {station.name}: {elev === null ? '—' : `${fmt(elev, 1)}°`}</div>
            </div>
          )}
          <button className="ghost" onClick={() => {
            if (problem || !telemetry || 'error' in metrics) {
              setStatus(problem || 'Run a valid simulation before saving a snapshot.')
              return
            }
            const body = `${config.altitudeKm} km, inclination ${config.inclinationDeg}°, e=${config.eccentricity}, ${config.planes}×${config.satsPerPlane}. Period ${fmt(metrics.periodMin, 2)} min. Selected ${telemetry.id} at ${fmt(telemetry.latDeg, 2)}, ${fmt(telemetry.lonDeg, 2)}.`
            setStatus(note('Satellite simulation snapshot', body))
            recordEvent('Space', 'Satellites', `Saved orbit snapshot at ${config.altitudeKm} km.`)
          }}>Save Simulation Snapshot to AI Notes</button>
        </section>
      )}

      {tab === 'sim' && (
        <section className="panel stack" id="sat-downlink">
          <h2 style={{ margin: 0 }}>Simulated AI-to-Satellite Telemetry & Downlink Console</h2>
          <div className="banner warn"><strong>Simulated Telemetry Link — No real radio uplink or physical satellite control. Real read-only public satellite data (published TLEs, open weather/imagery feeds) requires a backend connector and licensed stations for any real RF work.</strong></div>
          <p className="muted">Read-only simulated commands only. No API keys, tokens, or credentials are requested.</p>
          <label className="field">Simulated satellite
            <select value={craftIds.includes(linkId) ? linkId : craftIds[0]} onChange={(event) => {
              setLinkId(event.target.value)
              setSelectedId(event.target.value)
            }}>
              {craftIds.map((id) => <option key={id} value={id}>{id}</option>)}
            </select>
          </label>
          <div className="row">
            <button className="ghost" onClick={() => pushPacket('Ping Health', healthFrame())}>Ping Health</button>
            <button className="primary" onClick={() => pushPacket('Pull Telemetry Frame', telemetryFrame())}>Pull Telemetry Frame</button>
            <button className="ghost" onClick={() => pushPacket('Check Ground-Station Pass', passFrame())}>Check Ground-Station Pass</button>
            <button className="ghost" onClick={() => {
              const latest = packets[0]?.text
              if (!latest) { setStatus('Pull a simulated frame before saving a downlink.'); return }
              setStatus(note('Simulated satellite downlink', latest))
              recordEvent('Space', 'Satellites', 'Saved a simulated downlink frame.')
            }}>Save Downlink to AI Notes</button>
          </div>
          <h3 style={{ margin: 0 }}>Simulated packet log</h3>
          {packets.length === 0 && <p className="muted">No simulated frames yet. Choose a satellite and run a read-only command.</p>}
          {packets.map((packet) => (
            <article className="card stack" key={packet.id}>
              <span className="evidence-badge">SIMULATED</span>
              <pre className="console">{packet.text}</pre>
            </article>
          ))}
          <div className="card stack">
            <strong>How Real Read-Only Data Connects</strong>
            <p>Open orbital ephemeris and published TLE sets can be propagated for read-only tracking. Public weather and Earth-observation APIs would connect through a backend connector. Licensed receive-only SDR stations can listen only where the operator is authorized. This console keeps zero unauthorized transmission: it does not transmit, command a spacecraft, or open a real radio link.</p>
          </div>
        </section>
      )}

      {tab === 'calc' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Satellite Pass & Coverage Calculator</h2>
          <div className="row">
            <label className="field">Altitude km<input value={calcAlt} onChange={(event) => setCalcAlt(event.target.value)} /></label>
            <label className="field">Minimum elevation deg<input value={calcElev} onChange={(event) => setCalcElev(event.target.value)} /></label>
            <select value={band} onChange={(event) => setBand(event.target.value as typeof band)}>{BANDS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
          </div>
          {'error' in calcMetrics ? <p>{calcMetrics.error}</p> : <p>Period {fmt(calcMetrics.periodMin, 2)} min · speed {fmt(calcMetrics.speedKms, 3)} km/s</p>}
          {'error' in calcFoot ? <p>{calcFoot.error}</p> : (
            <>
              <p>Max slant range {fmt(calcFoot.slantKm, 1)} km</p>
              <p>Footprint radius {fmt(calcFoot.radiusKm, 1)} km · surface coverage {fmt(calcFoot.coveragePct, 3)}%</p>
            </>
          )}
          <p>Approximate overhead pass: {typeof calcPass === 'number' ? `${fmt(calcPass, 2)} min` : calcPass.error}</p>
          <p>FSPL at {chosenBand.label}: {typeof calcLoss === 'number' ? `${fmt(calcLoss, 2)} dB` : calcLoss.error}</p>
          <p className="muted">Pass duration is an approximate overhead crossing. Free-space path loss is textbook spreading loss only.</p>
        </section>
      )}

      {tab === 'anatomy' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Satellite Subsystem Anatomy</h2>
          <svg className="rocket-svg" viewBox="0 0 280 180" role="img" aria-label="Generic satellite diagram">
            <rect x="110" y="60" width="60" height="50" fill={part === 'bus' ? '#3dd6c6' : '#8aa0b8'} onClick={() => setPart('bus')} />
            <rect x="20" y="70" width="80" height="28" fill={part === 'power' ? '#3dd6c6' : '#f0b429'} onClick={() => setPart('power')} />
            <rect x="180" y="70" width="80" height="28" fill={part === 'power' ? '#3dd6c6' : '#f0b429'} onClick={() => setPart('power')} />
            <circle cx="140" cy="48" r="10" fill={part === 'comms' ? '#3dd6c6' : '#d7e6ff'} onClick={() => setPart('comms')} />
            <rect x="124" y="112" width="32" height="16" fill={part === 'payload' ? '#3dd6c6' : '#6f8f72'} onClick={() => setPart('payload')} />
          </svg>
          <div className="row">
            {ANATOMY.map((item) => <button key={item.id} className={`chip ${part === item.id ? 'active' : ''}`} onClick={() => setPart(item.id)}>{item.title}</button>)}
          </div>
          <article className="card stack">
            <strong>{anatomy.title}</strong>
            <p style={{ margin: 0 }}>{anatomy.body}</p>
          </article>
        </section>
      )}

      {tab === 'library' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Satellite Reference Library</h2>
          <div className="stack">
            {MISSION_CLASSES.map((item) => (
              <article className="card" key={item.id}>{item.name} · {item.orbit} · {item.period} · {item.role}</article>
            ))}
          </div>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search orbit, eclipse, footprint, FSPL..." />
          {guides.map((card) => (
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

function drawOrbit(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  sats: SatState[],
  config: SavedSim,
  flags: { showFootprint: boolean; showEclipse: boolean; showLos: boolean; selectedId: string },
  hits: { id: string; x: number; y: number }[],
) {
  const metrics = orbitMetrics(config)
  if ('error' in metrics) return
  const cx = canvas.width / 2
  const cy = canvas.height / 2
  const scale = 150 / Math.max(metrics.apogeeKm, EARTH_RADIUS_KM + 400)
  const earthR = EARTH_RADIUS_KM * scale
  if (flags.showEclipse) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.fillRect(0, 0, cx, canvas.height)
    ctx.fillStyle = '#d7e6ff'
    ctx.fillText('Sun →', canvas.width - 64, 20)
  }
  ctx.fillStyle = '#1d4e89'
  ctx.beginPath()
  ctx.arc(cx, cy, Math.max(8, earthR), 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(61,214,198,0.7)'
  ctx.beginPath()
  for (let step = 0; step <= 72; step += 1) {
    const sample = propagate({ ...config, planes: 1, satsPerPlane: 1 }, (step / 72) * metrics.periodMin * 60)
    if ('error' in sample || !sample[0]) continue
    const x = cx + sample[0].x * scale
    const y = cy - sample[0].z * scale
    if (step === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  for (const sat of sats) {
    const x = cx + sat.x * scale
    const y = cy - sat.z * scale
    hits.push({ id: sat.id, x, y })
    ctx.fillStyle = sat.id === flags.selectedId ? '#f0b429' : sat.sunlit || !flags.showEclipse ? '#d7e6ff' : '#6b7280'
    ctx.beginPath()
    ctx.arc(x, y, sat.id === flags.selectedId ? 5 : 3, 0, Math.PI * 2)
    ctx.fill()
    if (flags.showFootprint && sat.id === flags.selectedId) {
      ctx.strokeStyle = 'rgba(240,180,41,0.7)'
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(cx, cy)
      ctx.stroke()
    }
  }
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText('Side orbit view. Click a satellite for telemetry.', 12, 18)
}

function drawMap(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  sats: SatState[],
  config: SavedSim,
  flags: { showFootprint: boolean; showEclipse: boolean; showLos: boolean; selectedId: string },
  hits: { id: string; x: number; y: number }[],
) {
  const left = 16
  const top = 28
  const width = canvas.width - 32
  const height = canvas.height - 48
  const project = (lat: number, lon: number) => ({
    x: left + ((lon + 180) / 360) * width,
    y: top + ((90 - lat) / 180) * height,
  })
  ctx.fillStyle = '#0b1c2c'
  ctx.fillRect(left, top, width, height)
  ctx.fillStyle = '#1f6b4a'
  const blobs = [
    [ -100, 45, 28, 16 ],
    [ -60, -10, 16, 22 ],
    [ 20, 50, 18, 12 ],
    [ 20, 5, 18, 20 ],
    [ 80, 50, 30, 16 ],
    [ 135, -25, 14, 10 ],
  ] as const
  for (const [lon, lat, w, h] of blobs) {
    const point = project(lat, lon)
    ctx.beginPath()
    ctx.ellipse(point.x, point.y, (w / 360) * width, (h / 180) * height, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  const station = GROUND_STATIONS.find((item) => item.id === config.stationId) ?? GROUND_STATIONS[1]
  const stationPoint = project(station.latDeg, station.lonDeg)
  ctx.fillStyle = '#f0b429'
  ctx.fillRect(stationPoint.x - 3, stationPoint.y - 3, 6, 6)
  const selected = sats.find((item) => item.id === flags.selectedId) ?? sats[0]
  const metrics = orbitMetrics(config)
  if (selected && !('error' in metrics)) {
    ctx.strokeStyle = 'rgba(61,214,198,0.85)'
    ctx.beginPath()
    let started = false
    for (let step = 0; step <= 90; step += 1) {
      const sample = propagate({ ...config, planes: 1, satsPerPlane: 1 }, timeSafe(step, metrics.periodMin))
      if ('error' in sample || !sample[0]) continue
      const point = project(sample[0].latDeg, sample[0].lonDeg)
      if (!started) {
        ctx.moveTo(point.x, point.y)
        started = true
      } else ctx.lineTo(point.x, point.y)
    }
    ctx.stroke()
  }
  for (const sat of sats) {
    const point = project(sat.latDeg, sat.lonDeg)
    hits.push({ id: sat.id, x: point.x, y: point.y })
    ctx.fillStyle = sat.id === flags.selectedId ? '#f0b429' : '#d7e6ff'
    ctx.beginPath()
    ctx.arc(point.x, point.y, sat.id === flags.selectedId ? 5 : 3, 0, Math.PI * 2)
    ctx.fill()
    if (flags.showFootprint && sat.id === flags.selectedId) {
      const print = footprint(Math.max(160, sat.altitudeKm), 0)
      if (!('error' in print)) {
        ctx.strokeStyle = 'rgba(240,180,41,0.8)'
        ctx.beginPath()
        ctx.ellipse(point.x, point.y, (print.lambdaDeg / 360) * width, (print.lambdaDeg / 180) * height, 0, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
    if (flags.showLos && sat.id === flags.selectedId) {
      const angle = stationElevation(sat, station)
      if (typeof angle === 'number' && angle >= 0) {
        ctx.strokeStyle = '#3dd6c6'
        ctx.beginPath()
        ctx.moveTo(stationPoint.x, stationPoint.y)
        ctx.lineTo(point.x, point.y)
        ctx.stroke()
      }
    }
  }
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText('Simplified ground-track map. Continents are schematic.', 12, 18)
}

function timeSafe(step: number, periodMin: number): number {
  const time = (step / 90) * periodMin * 60
  return Number.isFinite(time) ? time : 0
}

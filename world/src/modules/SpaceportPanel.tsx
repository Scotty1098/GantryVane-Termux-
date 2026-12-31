import { useEffect, useRef, useState } from 'react'
import { COUNTRY_GUIDE } from '../lib/countries'
import { autoSaveNote, recordEvent } from '../lib/aiLog'
import { loadCivic, saveCivic, SPACEPORT_PROPOSALS } from '../lib/civic'
import { uid } from '../lib/storage'
import {
  DEFAULT_DECK_NAME,
  DEFAULT_HEAVY_NAME,
  DEFAULT_HOPPER_NAME,
  DEFAULT_SPACEPORT_NAME,
  LAUNCH_MISSIONS,
  SPACEPORT_ID,
  SPACEPORT_NOTE,
  SPACEPORT_ROLES,
  assignSpaceportCrew,
  launchSnapshot,
  pauseSimulatedLaunch,
  renameSpaceport,
  resetSimulatedLaunch,
  spaceportNameProblem,
  startSimulatedLaunch,
  tickSpaceport,
  vehicleLabel,
  type LaunchMission,
  type LaunchVehicle,
  type SpaceportRole,
} from '../lib/spaceport'
import type { WorldSave } from '../lib/worldModel'
import { FounderCard } from './FounderCard'
import { hostLaunchBriefing } from '../lib/founder'

type Props = {
  world: WorldSave
  persist: (next: WorldSave) => void
  visitSettlement: (id: string) => void
  setStatus: (text: string) => void
  openOtherWorlds: () => void
}

function drawLaunch(canvas: HTMLCanvasElement, world: WorldSave, now: number) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const snap = launchSnapshot(world.spaceportLaunch, now)
  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#071526')
  sky.addColorStop(1, '#123044')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#1d6f8a'
  ctx.fillRect(0, h * 0.78, w, h * 0.22)
  ctx.fillStyle = '#2f8f55'
  ctx.fillRect(0, h * 0.72, w * 0.34, h * 0.1)
  ctx.fillStyle = '#c9b48f'
  ctx.fillRect(w * 0.04, h * 0.74, 18, 8)
  ctx.fillRect(w * 0.12, h * 0.74, 18, 8)
  ctx.fillStyle = '#d7b07a'
  ctx.fillRect(w * 0.2, h * 0.7, 22, 16)
  const watching = snap.phase !== 'Idle'
  const citizens = (world.settlements.find((item) => item.id === SPACEPORT_ID)?.residents ?? world.residents).slice(0, 6)
  citizens.forEach((citizen, index) => {
    const x = w * 0.06 + index * 16
    const y = h * 0.7 - (watching ? Math.sin(now / 280 + index) * 2 : 0)
    ctx.fillStyle = citizen.color
    ctx.beginPath()
    ctx.arc(x, y, 5, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText('Launch Viewing Park', 12, h * 0.68)
  ctx.fillText('Simulated', w - 78, 18)

  const padX = w * 0.52
  const padY = h * 0.74
  ctx.fillStyle = '#6d7c8b'
  ctx.fillRect(padX - 28, padY, 56, 10)
  ctx.strokeStyle = '#d7e6ff'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(padX + 34, padY + 8)
  ctx.lineTo(padX + 34, padY - 92)
  ctx.stroke()
  const armOut = snap.phase === 'Idle' || snap.phase === 'T-10' ? 1 - (snap.phase === 'T-10' ? snap.phaseT : 0) : 0
  ctx.strokeStyle = '#f0b429'
  ctx.beginPath()
  ctx.moveTo(padX + 34, padY - 58)
  ctx.lineTo(padX + 34 - 28 * armOut, padY - 58)
  ctx.stroke()

  const deckX = w * 0.82
  const deckY = h * 0.8
  ctx.fillStyle = '#3d8fd1'
  ctx.fillRect(deckX - 26, deckY, 52, 10)
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText(world.deckName || DEFAULT_DECK_NAME, deckX - 34, deckY + 24)

  let rocketY = padY - 8
  let boosterY = padY - 8
  let boosterX = padX
  let showBooster = false
  let showUpper = true
  if (snap.phase === 'Ignition') rocketY = padY - 8 - snap.phaseT * 10
  if (snap.phase === 'Ascent') rocketY = padY - 18 - snap.phaseT * (h * 0.42)
  if (snap.phase === 'Stage Separation') {
    rocketY = padY - 18 - h * 0.42 - snap.phaseT * 36
    boosterY = padY - 18 - h * 0.42 + snap.phaseT * 20
    boosterX = padX + snap.phaseT * (deckX - padX)
    showBooster = true
  }
  if (snap.phase === 'Vertical Booster Landing' || snap.phase === 'Complete') {
    rocketY = 28
    showUpper = snap.phase !== 'Complete' || world.spaceportLaunch?.mission !== 'Citizen Orbital Loop'
    const landT = snap.phase === 'Complete' ? 1 : snap.phaseT
    boosterY = padY - 70 + landT * 62
    boosterX = deckX
    showBooster = true
  }
  if (snap.phase === 'Ignition' || snap.phase === 'Ascent') {
    ctx.fillStyle = 'rgba(215, 230, 255, 0.35)'
    for (let i = 0; i < 7; i += 1) {
      const puff = (now / 180 + i * 17) % 28
      ctx.beginPath()
      ctx.arc(padX - 16 + i * 6, padY - puff, 7 + (i % 3), 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = '#f0b429'
    ctx.beginPath()
    ctx.moveTo(padX - 6, rocketY)
    ctx.lineTo(padX + 6, rocketY)
    ctx.lineTo(padX, rocketY + 16 + snap.phaseT * 10)
    ctx.fill()
  }
  if (snap.phase !== 'Idle') {
    ctx.fillStyle = '#f4f7fb'
    ctx.fillRect(padX - 5, rocketY - 36, 10, 36)
    ctx.fillStyle = '#7aa2ff'
    ctx.beginPath()
    ctx.moveTo(padX - 5, rocketY - 36)
    ctx.lineTo(padX, rocketY - 48)
    ctx.lineTo(padX + 5, rocketY - 36)
    ctx.fill()
  } else {
    ctx.fillStyle = '#f4f7fb'
    ctx.fillRect(padX - 5, padY - 44, 10, 44)
  }
  if (showBooster && snap.phase !== 'Ascent' && snap.phase !== 'Ignition') {
    ctx.fillStyle = '#c9d4e0'
    ctx.fillRect(boosterX - 5, boosterY - 28, 10, 28)
    if (snap.phase === 'Vertical Booster Landing' && snap.phaseT > 0.7) {
      ctx.fillStyle = '#f0b429'
      ctx.fillRect(boosterX - 3, boosterY, 6, 10)
    }
  }
  if (!showUpper && snap.phase === 'Complete') {
    ctx.fillStyle = '#7ee0a3'
    ctx.fillText('Crew loop sketch', padX + 16, 36)
  }
  ctx.fillStyle = '#ffffff'
  ctx.font = '16px sans-serif'
  const title = snap.phase === 'T-10' ? `T-${snap.countdown}` : snap.phase
  ctx.fillText(title, 12, 24)
  ctx.font = '12px sans-serif'
  ctx.fillText(`${vehicleLabel(world, world.spaceportLaunch?.vehicle ?? 'hopper')} · ${world.spaceportLaunch?.mission ?? 'Comm Satellite Deploy'}`, 12, 42)
  if (world.spaceportLaunch?.paused) ctx.fillText('Paused', 12, 58)
}

export function SpaceportPanel({ world, persist, visitSettlement, setStatus, openOtherWorlds }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const worldRef = useRef(world)
  const persistRef = useRef(persist)
  const statusRef = useRef(setStatus)
  const [vehicle, setVehicle] = useState<LaunchVehicle>(world.spaceportLaunch?.vehicle ?? 'hopper')
  const [mission, setMission] = useState<LaunchMission>(world.spaceportLaunch?.mission ?? 'Comm Satellite Deploy')
  const [nameDraft, setNameDraft] = useState(world.spaceportName || DEFAULT_SPACEPORT_NAME)
  const [hopperDraft, setHopperDraft] = useState(world.hopperName || DEFAULT_HOPPER_NAME)
  const [heavyDraft, setHeavyDraft] = useState(world.heavyName || DEFAULT_HEAVY_NAME)
  const [deckDraft, setDeckDraft] = useState(world.deckName || DEFAULT_DECK_NAME)
  const [crewId, setCrewId] = useState('')
  const [crewRole, setCrewRole] = useState<SpaceportRole>('Flight Director')
  useEffect(() => {
    worldRef.current = world
    persistRef.current = persist
    statusRef.current = setStatus
  }, [world, persist, setStatus])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0
    const draw = () => {
      drawLaunch(canvas, worldRef.current, Date.now())
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = worldRef.current
      const ticked = tickSpaceport(current)
      if (!ticked) return
      persistRef.current(ticked.world)
      if (ticked.note) {
        recordEvent('Space', 'Spaceport', ticked.note)
        recordEvent('Jobs', 'Spaceport', ticked.note)
        autoSaveNote('Simulated launch', ticked.note, 'Space', 'world')
        statusRef.current(ticked.note)
      }
    }, 200)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (world.spaceportWeatherHold !== true) return
    const phase = world.spaceportLaunch?.phase
    if (!phase || phase === 'Idle' || phase === 'Complete') return
    persistRef.current(resetSimulatedLaunch(worldRef.current))
    statusRef.current('Scrubbed / Weather Hold. Go / No-Go Weather Check: No-Go.')
  }, [world.spaceportWeatherHold, world.spaceportLaunch?.phase])

  const campus = world.settlements.find((item) => item.id === SPACEPORT_ID)
  const founder = world.settlements.flatMap((item) => item.residents).find((item) => item.id === 'owen-vane')
  const citizens = [
    ...(founder ? [founder] : []),
    ...(campus?.residents ?? []),
    ...world.settlements.filter((item) => item.id !== SPACEPORT_ID).flatMap((item) => item.residents.slice(0, 2)),
  ].filter((item, index, list) => list.findIndex((other) => other.id === item.id) === index).slice(0, 24)
  const snap = launchSnapshot(world.spaceportLaunch)
  const telemetry = snap.phase === 'Idle' ? 'Standby' : snap.phase === 'T-10' ? `Countdown T-${snap.countdown}` : snap.phase

  const saveName = (field: 'spaceportName' | 'hopperName' | 'heavyName' | 'deckName', value: string, label: string) => {
    const problem = spaceportNameProblem(value, label)
    if (problem) {
      setStatus(problem)
      return
    }
    if (field === 'spaceportName') {
      const renamed = renameSpaceport(world, value)
      if (typeof renamed === 'string') {
        setStatus(renamed)
        return
      }
      persist(renamed)
      setStatus(`Renamed the fictional campus to ${value.trim()}.`)
      return
    }
    persist({ ...world, [field]: value.trim() })
    setStatus(`Updated the fictional ${label.toLowerCase()}.`)
  }

  return (
    <section className="panel stack" id="spaceport-panel">
      <h2 style={{ margin: 0 }}>{world.spaceportName || DEFAULT_SPACEPORT_NAME}</h2>
      <div className="banner warn"><strong>{SPACEPORT_NOTE}</strong></div>
      <p className="muted">Coastal campus near fictional Spindlebay. Highway spur, bridge access, and an EV shuttle stop. For real emergencies, call 911 or contact your local law enforcement.</p>
      <canvas ref={canvasRef} className="world-canvas" width={720} height={320} aria-label="VaneOrbit Spaceport launch canvas" />
      <div className="row">
        <button className="ghost" onClick={() => document.getElementById('atmosphere-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Open Atmosphere Layers</button>
        <button className="ghost" onClick={() => document.getElementById('station-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Crew Rotation to HV-1</button>
      </div>
      <FounderCard world={world} persist={persist} visitSettlement={visitSettlement} setStatus={setStatus} compact />
      <div className="row">
        <button className="ghost" onClick={() => {
          const result = hostLaunchBriefing(world)
          persist(result.world)
          recordEvent('Space', 'Spaceport', result.note)
          autoSaveNote('Launch briefing', result.note, 'Space', 'world')
          setStatus(result.note)
        }}>Host Launch Briefing</button>
      </div>
      <article className="card stack">
        <strong>Simulated countdown & telemetry</strong>
        <span>Simulated · {telemetry}</span>
        <span>Go / No-Go Weather Check: {world.spaceportWeatherHold ? 'No-Go · Scrubbed / Weather Hold' : 'Go'}</span>
        <span>Vehicle: {vehicleLabel(world, world.spaceportLaunch?.vehicle ?? vehicle)}</span>
        <span>Mission: {world.spaceportLaunch?.mission ?? mission}</span>
        <span>Recovery deck: {world.deckName || DEFAULT_DECK_NAME}</span>
        <span>Fictional satellites deployed: {world.deployedSats?.length ?? 0}</span>
        <span className="muted">Illustrative numbers only. No live telemetry uplink and no real RF commanding.</span>
      </article>
      <div className="row">
        <button className="ghost" onClick={() => visitSettlement(SPACEPORT_ID)}>Visit Spaceport Campus</button>
        <label className="field">Vehicle
          <select value={vehicle} onChange={(event) => setVehicle(event.target.value as LaunchVehicle)}>
            <option value="hopper">{world.hopperName || DEFAULT_HOPPER_NAME}</option>
            <option value="heavy">{world.heavyName || DEFAULT_HEAVY_NAME}</option>
          </select>
        </label>
        <label className="field">Mission Type
          <select value={mission} onChange={(event) => setMission(event.target.value as LaunchMission)}>
            {LAUNCH_MISSIONS.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <button className="primary" onClick={() => {
          if (world.spaceportWeatherHold) {
            setStatus('Scrubbed / Weather Hold. Go / No-Go Weather Check: No-Go. Citizens wait safely until the simulated weather clears.')
            return
          }
          if (world.spaceportLaunch && world.spaceportLaunch.phase !== 'Idle' && world.spaceportLaunch.phase !== 'Complete') {
            setStatus('A simulated launch is already running. Pause or reset first.')
            return
          }
          const next = startSimulatedLaunch(world, vehicle, mission)
          persist(next)
          const note = `Started a simulated civilian launch: ${vehicleLabel(next, vehicle)} · ${mission}. T-10 countdown. Viewing park citizens gathered outside the buffer.`
          recordEvent('Space', 'Spaceport', note)
          autoSaveNote('Simulated launch start', note, 'Space', 'world')
          setStatus(note)
        }}>Run Simulated Launch</button>
        <button className="ghost" onClick={() => {
          const next = pauseSimulatedLaunch(world)
          persist(next)
          setStatus(next.spaceportLaunch?.paused ? 'Paused the simulated launch.' : 'Resumed the simulated launch.')
        }}>{world.spaceportLaunch?.paused ? 'Resume' : 'Pause'}</button>
        <button className="ghost" onClick={() => {
          persist(resetSimulatedLaunch(world))
          setStatus('Reset the simulated launch.')
        }}>Reset</button>
      </div>
      <div className="row">
        <label className="field">Spaceport name<input value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} /></label>
        <button className="ghost" onClick={() => saveName('spaceportName', nameDraft, 'Spaceport name')}>Save campus name</button>
        <label className="field">Crew / cargo craft<input value={hopperDraft} onChange={(event) => setHopperDraft(event.target.value)} /></label>
        <button className="ghost" onClick={() => saveName('hopperName', hopperDraft, 'Vehicle name')}>Save craft name</button>
        <label className="field">Super-heavy concept<input value={heavyDraft} onChange={(event) => setHeavyDraft(event.target.value)} /></label>
        <button className="ghost" onClick={() => saveName('heavyName', heavyDraft, 'Vehicle name')}>Save heavy name</button>
        <label className="field">Recovery deck<input value={deckDraft} onChange={(event) => setDeckDraft(event.target.value)} /></label>
        <button className="ghost" onClick={() => saveName('deckName', deckDraft, 'Recovery deck name')}>Save deck name</button>
      </div>
      <div className="row">
        <label className="row"><input type="checkbox" checked={world.showOrbitalPad === true} onChange={(event) => persist({ ...world, showOrbitalPad: event.target.checked })} /> Secondary orbital-pad pin</label>
        <label className="field">Pad host
          <select value={world.orbitalPadHost || 'quarryfen'} onChange={(event) => persist({ ...world, orbitalPadHost: event.target.value, showOrbitalPad: true })}>
            <option value="brightvane">Brightvane</option>
            <option value="quarryfen">Quarryfen</option>
            {COUNTRY_GUIDE.map((country) => <option key={country.name} value={country.name}>{country.name}</option>)}
          </select>
        </label>
      </div>
      <h3 style={{ margin: 0 }}>Simulated crew</h3>
      <div className="row">
        <select value={crewId} onChange={(event) => setCrewId(event.target.value)}>
          <option value="">Choose a fictional citizen</option>
          {citizens.map((citizen) => <option key={citizen.id} value={citizen.id}>{citizen.name} · {citizen.role}</option>)}
        </select>
        <select value={crewRole} onChange={(event) => setCrewRole(event.target.value as SpaceportRole)}>
          {SPACEPORT_ROLES.map((role) => <option key={role}>{role}</option>)}
        </select>
        <button className="ghost" onClick={() => {
          if (!crewId) {
            setStatus('Choose a fictional citizen for the spaceport crew.')
            return
          }
          const next = assignSpaceportCrew(world, crewId, crewRole)
          persist(next)
          const citizen = citizens.find((item) => item.id === crewId)
          const note = `Assigned ${citizen?.name ?? 'a citizen'} as ${crewRole} for the fictional spaceport. Virtual role only.`
          recordEvent('Jobs', 'Spaceport', note)
          autoSaveNote('Spaceport crew', note, 'Village & Jobs', 'world')
          setStatus(note)
        }}>Assign crew role</button>
      </div>
      {Object.entries(world.spaceportCrew ?? {}).map(([id, role]) => {
        const citizen = citizens.find((item) => item.id === id) ?? campus?.residents.find((item) => item.id === id)
        return <div className="card" key={id}>{citizen?.name ?? id} · {role}</div>
      })}
      <h3 style={{ margin: 0 }}>Launch Viewing Park</h3>
      <p className="muted">Benches, food kiosk, picnic tables, and a pet-friendly lawn outside the simulated safety buffer.</p>
      {(campus?.residents ?? []).map((citizen) => (
        <div className="card" key={citizen.id}>{citizen.name} · {citizen.activity || 'Launch Viewing Park'}</div>
      ))}
      <h3 style={{ margin: 0 }}>Launch history</h3>
      {(world.launchHistory ?? []).slice(0, 6).map((item) => (
        <div className="card" key={item.id}>{item.vehicle} · {item.mission} · {item.result}</div>
      ))}
      {(world.launchHistory ?? []).length === 0 && <p className="muted">No simulated launches yet.</p>}
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/satellites' }}>Open Satellites</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/space-gps' }}>Open Space GPS</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/rockets' }}>Open Rockets & Boosters</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/space' }}>Open Space</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/spacecraft' }}>Open Spacecraft</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/life-support' }}>Open Life Support</button>
        <button className="ghost" onClick={() => document.getElementById('station-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Open Highvane Orbital Station</button>
        <button className="ghost" onClick={openOtherWorlds}>Open Other Worlds</button>
        <button className="ghost" onClick={() => {
          const civic = loadCivic(world)
          const title = SPACEPORT_PROPOSALS[1]
          if (!civic.proposals.some((item) => item.title === title) && civic.proposals.length < 30) {
            saveCivic({ ...civic, proposals: [{ id: uid('prop'), title, status: 'open', votes: {} }, ...civic.proposals] })
          }
          window.location.hash = '#/village-gov'
        }}>Propose expansion in Town / City Gov</button>
        <button className="ghost" onClick={() => {
          const entry = {
            id: uid('safe'),
            at: Date.now(),
            kind: 'Spaceport buffer',
            text: `Community Safety buffer-zone check for ${world.spaceportName || DEFAULT_SPACEPORT_NAME}. The viewing park stays outside the simulated safety buffer.`,
          }
          persist({ ...world, safetyLog: [entry, ...(world.safetyLog ?? [])].slice(0, 40) })
          recordEvent('Village', 'Safety', entry.text)
          setStatus(entry.text)
        }}>Community Safety buffer check</button>
      </div>
      <p className="muted">Place a Spaceport Pad from + Build on any fictional town map. Pads stay in this world save.</p>
    </section>
  )
}

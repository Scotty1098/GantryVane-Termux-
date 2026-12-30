import { useEffect, useRef, useState } from 'react'
import { autoSaveNote, recordEvent } from '../lib/aiLog'
import { loadWorldSave, saveWorldSave, SAFETY_EMERGENCY, type WorldSave } from '../lib/worldModel'
import { treasuryBalances } from '../lib/worldTax'
import {
  ATMOSPHERE_BANNER,
  STATION_CALLSIGN,
  STATION_EXPERIMENTS,
  STATION_NAME,
  ensureOrbit,
  fundOrbitalGrant,
  harvestStationGreens,
  launchStationCrew,
  payStationCrew,
  renameStation,
  returnStationCrew,
  runStationExperiment,
  stationPoint,
  type OrbitWorld,
} from '../lib/worldOrbit'

const MODULES = [
  ['cupola', 'Crew Quarters & Cupola'],
  ['solar', 'Solar Wing Arrays & Battery Bank'],
  ['garden', 'Hydroponic Greenhouse & Life Support'],
  ['lab', 'Science & Microgravity Lab'],
  ['dock', 'Docking Node'],
] as const

export function StationPanel({ world, persist, setStatus }: { world?: WorldSave; persist?: (world: WorldSave) => void; setStatus?: (note: string) => void }) {
  const [local, setLocal] = useState(() => ensureOrbit(world ?? loadWorldSave()))
  const [nameDraft, setNameDraft] = useState(local.stationName || STATION_NAME)
  const [picked, setPicked] = useState<string[]>([])
  const [owen, setOwen] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => { if (world) setLocal(ensureOrbit(world)) }, [world])
  const orbit = local as WorldSave & OrbitWorld
  const save = (next: WorldSave) => {
    const ready = ensureOrbit(next)
    setLocal(ready)
    if (persist) persist(ready)
    else saveWorldSave(ready)
  }
  const run = (result: { world?: WorldSave; error?: string; note?: string }, title: string) => {
    if (result.error || !result.world) {
      setStatus?.(result.error || 'Could not update the fictional station.')
      return
    }
    save(result.world)
    const note = result.note || title
    recordEvent('Space', title, note)
    autoSaveNote(title, note, 'Space', 'world')
    setStatus?.(note)
  }
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    const draw = (now: number) => {
      const phase = reduce ? (orbit.stationPhase ?? 0) : ((orbit.stationPhase ?? 0) + now / 80000) % 1
      ctx.fillStyle = '#071018'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.strokeStyle = 'rgba(140, 200, 255, 0.8)'
      ctx.lineWidth = 2
      ctx.strokeRect(16, 28, canvas.width - 32, canvas.height - 48)
      MODULES.forEach(([id, label], index) => {
        const x = 28 + (index % 3) * ((canvas.width - 56) / 3)
        const y = 48 + Math.floor(index / 3) * 70
        ctx.fillStyle = orbit.stationModule === id ? '#1d4f6e' : '#123044'
        ctx.fillRect(x, y, (canvas.width - 80) / 3, 56)
        ctx.fillStyle = '#e7f3ff'
        ctx.font = '12px sans-serif'
        ctx.fillText(label.slice(0, 22), x + 8, y + 24)
      })
      const point = stationPoint(phase)
      ctx.fillStyle = '#9ad7ff'
      ctx.beginPath()
      ctx.arc(canvas.width - 46, 46, 16, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#d7f5e8'
      ctx.fillText('Earth', canvas.width - 92, 50)
      ctx.fillStyle = '#f0e0a0'
      ctx.fillText(`${STATION_CALLSIGN} ${point.lat.toFixed(0)}°`, 24, canvas.height - 16)
      if (!reduce) frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [orbit.stationModule, orbit.stationPhase])

  const citizens = orbit.settlements.flatMap((item) => item.residents).filter((item) => item.id !== 'owen-vane').slice(0, 12)
  const treasury = treasuryBalances(orbit, 'vaneorbit')
  const sunlit = ((orbit.stationPhase ?? 0) % 1) < 0.62

  return (
    <section className="panel stack" id="station-panel">
      <h2 style={{ margin: 0 }}>{orbit.stationName || STATION_NAME}</h2>
      <span className="alliance-banner">{ATMOSPHERE_BANNER}</span>
      <p>Callsign {STATION_CALLSIGN}. Peaceful civilian science, botany, Earth observation, and education. {SAFETY_EMERGENCY}</p>
      <div className="row">
        <label className="field">Station name<input aria-label="Station name" value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} /></label>
        <button className="ghost" onClick={() => run(renameStation(orbit, nameDraft), 'Rename station')}>Save station name</button>
        <label className="row"><input type="checkbox" checked={orbit.stationSpotter !== false} onChange={(event) => save({ ...orbit, stationSpotter: event.target.checked })} /> Station Passing Overhead toast</label>
      </div>
      <canvas ref={canvasRef} className="world-canvas" width={640} height={220} aria-label="Highvane Orbital Station deck view" />
      <div className="row">
        {MODULES.map(([id, label]) => <button key={id} className={`chip ${orbit.stationModule === id ? 'active' : ''}`} onClick={() => save({ ...orbit, stationModule: id })}>{label}</button>)}
      </div>
      {orbit.stationModule === 'cupola' && <p>Cupola view: simulated Earth below, atmosphere rim, Brightvane night lights, and cloud cover. Orbital phase {(orbit.stationPhase ?? 0).toFixed(2)}.</p>}
      {orbit.stationModule === 'solar' && <p>Orbital power {orbit.stationPower ?? 84}% · {sunlit ? 'Sunlit solar wing arrays' : 'Eclipse shadow, battery bank carrying the station'}.</p>}
      {orbit.stationModule === 'garden' && (
        <div className="stack">
          <p>Life support · O₂ {orbit.stationO2 ?? 96}% · CO₂ Scrubber {orbit.stationCO2 ?? 92}% · Water Recycling {orbit.stationWater ?? 88}% · Greens {orbit.stationGreens ?? 0}</p>
          <button className="primary" onClick={() => { save(harvestStationGreens(orbit)); setStatus?.('Harvested fresh greens.') }}>Harvest Fresh Greens</button>
          <button className="ghost" onClick={() => { window.location.hash = '#/life-support' }}>Open Life Support</button>
        </div>
      )}
      {orbit.stationModule === 'lab' && (
        <div className="stack">
          <p>Science score {orbit.stationScience ?? 40}.</p>
          <div className="row">
            {STATION_EXPERIMENTS.map((kind) => <button key={kind} className="ghost" onClick={() => run(runStationExperiment(orbit, kind), kind)}>{kind}</button>)}
          </div>
          <button className="ghost" onClick={() => { window.location.hash = '#/astrobiology' }}>Open Astrobiology</button>
          {(orbit.stationExperiments ?? []).slice(0, 4).map((item) => <span key={item.id}>{item.kind}: {item.note}</span>)}
        </div>
      )}
      {orbit.stationModule === 'dock' && <p>Docking node linked to VaneOrbit Spaceport. Docked craft: {orbit.stationCraft || 'none'}. {orbit.stationDocked ? 'A fictional craft is docked.' : 'Dock is clear.'}</p>}
      <h3 style={{ margin: 0 }}>Send Citizens to Orbit</h3>
      <div className="row">
        {citizens.map((citizen) => (
          <label className="row" key={citizen.id}><input type="checkbox" checked={picked.includes(citizen.id)} onChange={(event) => setPicked((current) => event.target.checked ? [...current, citizen.id].slice(0, 6) : current.filter((id) => id !== citizen.id))} /> {citizen.name}</label>
        ))}
      </div>
      <label className="row"><input type="checkbox" checked={owen} onChange={(event) => setOwen(event.target.checked)} /> Owen Vane as optional visiting engineer</label>
      <div className="row">
        <button className="primary" onClick={() => run(launchStationCrew(orbit, picked, owen), 'Crew rotation')}>Crew Rotation / Resupply Mission</button>
        <button className="ghost" onClick={() => run(returnStationCrew(orbit), 'Return crew')}>Return to Brightvane</button>
        <button className="ghost" onClick={() => run(payStationCrew(orbit), 'Station crew pay')}>Pay Station Crew</button>
        <button className="ghost" onClick={() => run(fundOrbitalGrant(orbit), 'Orbital science grant')}>Co-fund Joint Orbital Science Grant</button>
      </div>
      <p>Crew aboard: {(orbit.stationCrew ?? []).map((item) => `${item.name} · In Low Orbit — HV-1`).join(', ') || 'none'}.</p>
      <p>VaneOrbit treasury total {treasury.total}. Mission budgets use virtual tax and the fictional bank.</p>
      {orbit.stationNote && <p className="muted">{orbit.stationNote}</p>}
    </section>
  )
}

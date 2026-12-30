import { useEffect, useState } from 'react'
import { autoSaveNote, recordEvent } from '../lib/aiLog'
import { loadWorldSave, saveWorldSave, SAFETY_EMERGENCY, type WorldSave } from '../lib/worldModel'
import { placeWeather } from '../lib/worldWeather'
import {
  ATMOSPHERE_BANNER,
  airSample,
  atmosphereLayer,
  atmosphereReadout,
  ensureOrbit,
  setAtmosphereAltitude,
  stationOverhead,
  type OrbitWorld,
} from '../lib/worldOrbit'

export function AtmospherePanel({ world, persist, setStatus }: { world?: WorldSave; persist?: (world: WorldSave) => void; setStatus?: (note: string) => void }) {
  const [local, setLocal] = useState(() => ensureOrbit(world ?? loadWorldSave()))
  useEffect(() => {
    if (world) setLocal(ensureOrbit(world))
  }, [world])
  const orbit = local as WorldSave & OrbitWorld
  const km = orbit.atmosphereAltitudeKm ?? 2
  const layer = atmosphereLayer(km)
  const readout = atmosphereReadout(km)
  const air = airSample(orbit)
  const weather = placeWeather(orbit, orbit.activeSettlementId)
  const save = (next: WorldSave) => {
    const ready = ensureOrbit(next)
    setLocal(ready)
    if (persist) persist(ready)
    else saveWorldSave(ready)
  }
  return (
    <section className="panel stack" id="atmosphere-panel">
      <h2 style={{ margin: 0 }}>Atmosphere Layers & Altitude Explorer</h2>
      <span className="alliance-banner">{ATMOSPHERE_BANNER}</span>
      <p className="muted">Simulated educational cross-section from the surface to 600+ km. {SAFETY_EMERGENCY}</p>
      <p>Air & Atmosphere · Air Quality {air.quality} · Surface Pressure {air.pressure} · Ozone Protection {air.ozone} · Visibility {air.visibility}</p>
      <label className="field">Altitude {Math.round(km)} km
        <input aria-label="Altitude explorer" type="range" min={0} max={650} step={1} value={km} onChange={(event) => {
          const next = setAtmosphereAltitude(orbit, Number(event.target.value))
          save(next)
          setStatus?.(`Altitude ${event.target.value} km · ${atmosphereLayer(Number(event.target.value)).name}.`)
        }} />
      </label>
      <div className="row">
        {[
          ['Troposphere', 6],
          ['Stratosphere', 30],
          ['Mesosphere', 68],
          ['Thermosphere', 408],
          ['Exosphere', 620],
        ].map(([name, value]) => (
          <button key={name} className={`chip ${layer.name === name ? 'active' : ''}`} onClick={() => save(setAtmosphereAltitude(orbit, Number(value)))}>{name}</button>
        ))}
      </div>
      <article className="card stack">
        <strong>{layer.name} · {layer.range}</strong>
        <span>{layer.note}</span>
        {layer.name === 'Troposphere' && <span>Active season {orbit.seasonId ?? 'Summer'} · simulated weather {weather?.kind ?? 'Sunny & Clear'}.</span>}
        {km >= 98 && km <= 104 && <span>Kármán line near 100 km.</span>}
        {Math.abs(km - 408) < 8 && <span>Highvane Orbital Station simulated orbit near 408 km.</span>}
        <span>Altitude {Math.round(km)} km · Relative Air Pressure {readout.pressure} · Temperature Curve {readout.tempC}°C</span>
        <span>Breathability: {readout.breath}</span>
        <span>Radiation Shielding Note: {readout.radiation}</span>
        <span className="muted">{readout.science}</span>
      </article>
      {orbit.stationSpotter !== false && stationOverhead(orbit.stationPhase ?? 0) && <p>Station Passing Overhead!</p>}
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/terraforming' }}>Open Terraforming</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/life-support' }}>Open Life Support</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/satellites' }}>Open Satellites</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/space-gps?section=radiation' }}>Open Van Allen exit path</button>
        <button className="ghost" onClick={() => {
          const note = `${layer.name} at ${Math.round(km)} km. ${readout.science} ${ATMOSPHERE_BANNER}`
          recordEvent('Space', 'Atmosphere', note)
          autoSaveNote('Atmosphere explorer', note, 'Space', 'world')
          setStatus?.(note)
        }}>Log Altitude Note</button>
      </div>
    </section>
  )
}

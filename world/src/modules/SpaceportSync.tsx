import { loadWorldSave } from '../lib/worldModel'
import { spaceportStatusLine } from '../lib/spaceport'

export function SpaceportSync({ place }: { place: string }) {
  const world = loadWorldSave()
  return (
    <section className="panel stack">
      <h2 style={{ margin: 0 }}>VaneOrbit simulated launch sync</h2>
      <p className="muted">{place} reads the shared AI World save. Civilian simulation only. No live telemetry uplink.</p>
      <p>{spaceportStatusLine(world)}</p>
      {(world.deployedSats ?? []).slice(0, 6).map((sat) => (
        <div className="card" key={sat.id}>{sat.name} · {sat.mission} · {sat.altitudeKm} km sketch · Simulated</div>
      ))}
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/world' }}>Open VaneOrbit Spaceport</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/satellites' }}>Open Satellites</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/space-gps' }}>Open Space GPS</button>
      </div>
    </section>
  )
}

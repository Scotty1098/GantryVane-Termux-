import { useState } from 'react'
import { autoSaveNote, recordEvent } from '../lib/aiLog'
import {
  HOME_COUNTRY_ID,
  MAP_LAYERS,
  STATE_BANNER,
  STATE_INITIATIVES,
  assignTown,
  countryKeyForSettlement,
  countryLabel,
  createState,
  deleteState,
  runStateInitiative,
  stateSummary,
  updateState,
  type MapLayer,
  type StateInitiative,
} from '../lib/states'
import { alignmentLabel } from '../lib/drama'
import { AlignmentEditor, AlignmentMeter } from './DramaPanel'
import type { WorldSave } from '../lib/worldModel'

type Props = {
  world: WorldSave
  persist: (world: WorldSave) => void
  setStatus: (status: string) => void
}

export function StateBoard({ world, persist, setStatus }: Props) {
  const states = world.fictionalStates ?? []
  const focus = states.find((item) => item.id === world.stateFocus) ?? states[0]
  const countries = [HOME_COUNTRY_ID, ...(world.fictionalCountries ?? []).map((item) => item.id), ...new Set(world.settlements.map((item) => item.country).filter((item): item is string => Boolean(item) && !(world.fictionalCountries ?? []).some((country) => country.name === item)))]
  const [name, setName] = useState('Lumen Vale')
  const [color, setColor] = useState('#3dd6c6')
  const [specialty, setSpecialty] = useState('Valley civic province')
  const [countryId, setCountryId] = useState(HOME_COUNTRY_ID)
  const [hubId, setHubId] = useState('brightvane')
  const [spawnTown, setSpawnTown] = useState(true)
  const [picked, setPicked] = useState<string[]>([])
  const [assignId, setAssignId] = useState(world.settlements[0]?.id ?? 'brightvane')
  if (!focus) return <p className="muted">No fictional states yet.</p>
  const summary = stateSummary(world, focus.id)
  const towns = world.settlements.filter((item) => countryKeyForSettlement(world, item) === countryId)
  const finish = (result: { world?: WorldSave; error?: string; note?: string }, title: string) => {
    if (result.error || !result.world) {
      setStatus(result.error || 'Could not update that fictional state.')
      return
    }
    persist(result.world)
    const note = result.note || title
    recordEvent('Civic', 'State', note)
    autoSaveNote(title, `${STATE_BANNER} ${note}`, 'Village & Jobs', 'village-gov')
    setStatus(note)
  }
  return (
    <section className="panel stack" id="state-board">
      <span className="alliance-banner">{STATE_BANNER}</span>
      <p className="muted">Fictional state and province learning only. Owen Vane stays Chief Engineer & Founder. Hierarchy: Neighborhood → Town / City → State / Province → Country → Continent / Globe.</p>
      <div className="row">
        {states.map((item) => (
          <button key={item.id} className={`chip ${focus.id === item.id ? 'active' : ''}`} style={{ borderColor: item.color }} onClick={() => persist({ ...world, stateFocus: item.id })}>{item.name}</button>
        ))}
      </div>
      <article className="card stack">
        <strong style={{ color: focus.color }}>{focus.name}</strong>
        <p style={{ margin: 0 }}>{countryLabel(world, focus.countryId)} · {focus.specialty}</p>
        <p>Member towns: {summary.members.map((item) => item.name).join(', ') || 'None yet'}.</p>
        <p>Population: {summary.population}. Housing capacity: {summary.housing}. Jobs open: {summary.open}. Jobs filled: {summary.filled}. Schools: {summary.schools}. Airports: {summary.airports}. Parks: {summary.parks}. State budget: {focus.budget} virtual credits.</p>
        <AlignmentMeter score={summary.alignment} />
        <p className="muted">Average alignment / goodwill: {summary.alignment} · {alignmentLabel(summary.alignment)}</p>
        <AlignmentEditor world={world} persist={persist} setStatus={setStatus} kind="state" id={focus.id} name={focus.name} />
        <label className="field">State name
          <input value={focus.name} onChange={(event) => {
            const result = updateState(world, focus.id, { name: event.target.value })
            if (result.world) persist(result.world)
            else if (result.error) setStatus(result.error)
          }} />
        </label>
        <label className="field">Color Accent
          <input type="color" value={focus.color} onChange={(event) => {
            const result = updateState(world, focus.id, { color: event.target.value })
            if (result.world) persist(result.world)
          }} />
        </label>
        <label className="field">Biome / Specialty
          <input value={focus.specialty} onChange={(event) => {
            const result = updateState(world, focus.id, { specialty: event.target.value })
            if (result.world) persist(result.world)
          }} />
        </label>
        <label className="field">Capital / Hub Town
          <select value={focus.hubId} onChange={(event) => {
            const result = updateState(world, focus.id, { hubId: event.target.value })
            if (result.world) persist(result.world)
            else if (result.error) setStatus(result.error)
          }}>
            {summary.members.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <div className="row">
          {STATE_INITIATIVES.map((title) => (
            <button key={title} className="ghost" onClick={() => finish(runStateInitiative(world, focus.id, title as StateInitiative), title)}>{title}</button>
          ))}
        </div>
        {(focus.initiatives ?? []).slice(0, 4).map((item) => <div className="card" key={item.id}>{item.note}</div>)}
        <label className="field">Reassign town
          <select value={assignId} onChange={(event) => setAssignId(event.target.value)}>
            {world.settlements.filter((item) => countryKeyForSettlement(world, item) === focus.countryId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <button className="ghost" onClick={() => finish(assignTown(world, focus.id, assignId), 'Reassign town')}>Assign town to this state</button>
        {focus.custom && !focus.settlementIds.length && <button className="ghost" onClick={() => finish(deleteState(world, focus.id), 'Delete empty state')}>Delete empty custom state</button>}
      </article>
      <article className="card stack" id="create-state">
        <strong>+ Create State / Province</strong>
        <label className="field">Name
          <input value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className="field">Color Accent
          <input type="color" value={color} onChange={(event) => setColor(event.target.value)} />
        </label>
        <label className="field">Biome / Specialty
          <input value={specialty} onChange={(event) => setSpecialty(event.target.value)} />
        </label>
        <label className="field">Country
          <select value={countryId} onChange={(event) => { setCountryId(event.target.value); setPicked([]); setHubId('') }}>
            {countries.map((item) => <option key={item} value={item}>{countryLabel(world, item)}</option>)}
          </select>
        </label>
        <label className="field">Capital / Hub Town
          <select value={hubId} onChange={(event) => setHubId(event.target.value)}>
            <option value="">Spawn or choose later</option>
            {towns.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <div className="row">
          {towns.map((item) => (
            <label className="row alliance-pick" key={`pick-${item.id}`}>
              <input type="checkbox" checked={picked.includes(item.id)} onChange={(event) => setPicked(event.target.checked ? [...picked, item.id] : picked.filter((id) => id !== item.id))} />
              {item.name}
            </label>
          ))}
        </div>
        <label className="row"><input type="checkbox" checked={spawnTown} onChange={(event) => setSpawnTown(event.target.checked)} /> Spawn a starter town</label>
        <button className="primary" onClick={() => finish(createState(world, { name, color, specialty, countryId, hubId, settlementIds: picked, spawnTown }), 'Create State / Province')}>+ Create State / Province</button>
      </article>
      <p className="muted">Map layers: {MAP_LAYERS.join(' · ')}</p>
    </section>
  )
}

export function stateBoardTitle(world: WorldSave): string {
  const state = (world.fictionalStates ?? []).find((item) => item.id === world.stateFocus)
  return state ? `State Board — ${state.name}` : 'State Board'
}

export type { MapLayer }

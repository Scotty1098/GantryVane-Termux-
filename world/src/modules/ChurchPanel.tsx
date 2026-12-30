import { useState } from 'react'
import { autoSaveNote, recordEvent } from '../lib/aiLog'
import {
  CHURCH_ACTIONS,
  CHURCH_BANNER,
  CHURCH_ROLES,
  PLACE_TYPES,
  WEEK_DAYS,
  assignChurchRole,
  buildChurch,
  churchFlavor,
  churchesFor,
  runChurchAction,
  seasonChurchDecoration,
  updateChurch,
  type ChurchAction,
  type ChurchRole,
  type PlaceType,
} from '../lib/churches'
import type { WorldSave } from '../lib/worldModel'

type Props = {
  world: WorldSave
  persist: (world: WorldSave) => void
  setStatus: (status: string) => void
  selectedId?: string
  onSelect?: (id: string) => void
  onRing?: (churchId: string) => void
}

export function ChurchPanel({ world, persist, setStatus, selectedId, onSelect, onRing }: Props) {
  const local = churchesFor(world, world.activeSettlementId)
  const church = local.find((item) => item.id === (selectedId || world.churchFocus)) ?? local[0]
  const [buildName, setBuildName] = useState('Lantern Quiet Chapel')
  const [buildType, setBuildType] = useState<PlaceType>('Quiet Chapel')
  const [buildTown, setBuildTown] = useState(world.settlements.find((item) => item.id !== world.activeSettlementId)?.id ?? world.activeSettlementId)
  const [panelNote, setPanelNote] = useState('')
  const finish = (result: { world?: WorldSave; error?: string; note?: string }, title: string) => {
    if (result.error || !result.world) {
      const error = result.error || 'Could not update that fictional church or chapel.'
      setPanelNote(error)
      setStatus(error)
      return
    }
    persist(result.world)
    const note = result.note || title
    setPanelNote(note)
    const reveal = () => document.getElementById('church-action-note')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    window.requestAnimationFrame(() => window.requestAnimationFrame(reveal))
    window.setTimeout(reveal, 280)
    recordEvent('Village', 'Churches', note)
    autoSaveNote(title, `${CHURCH_BANNER} ${note}`, 'Village & Jobs', 'world')
    setStatus(note)
  }
  return (
    <section className="panel stack" id="churches-panel">
      <h2 style={{ margin: 0 }}>Churches & Community Chapels</h2>
      <span className="alliance-banner">{CHURCH_BANNER}</span>
      <p className="muted">Gatherings, study circles, and community service are optional and respectful. Seasonal decoration: {seasonChurchDecoration(world.seasonId)}.</p>
      <div className="row">
        {local.map((item) => (
          <button key={item.id} className={`chip ${church?.id === item.id ? 'active' : ''}`} onClick={() => { persist({ ...world, churchFocus: item.id }); onSelect?.(item.id) }}>{item.name}</button>
        ))}
      </div>
      {church && <ChurchInspector key={church.id} world={world} church={church} finish={finish} onRing={onRing} note={panelNote} />}
      <h3 style={{ margin: 0 }}>+ Build Church / Chapel</h3>
      <div className="row">
        <input value={buildName} onChange={(event) => setBuildName(event.target.value)} placeholder="Fictional church or chapel name" aria-label="New church name" />
        <select aria-label="New place type" value={buildType} onChange={(event) => setBuildType(event.target.value as PlaceType)}>
          {PLACE_TYPES.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select aria-label="New church settlement" value={world.settlements.some((item) => item.id === buildTown) ? buildTown : world.activeSettlementId} onChange={(event) => setBuildTown(event.target.value)}>
          {world.settlements.map((item) => <option key={item.id} value={item.id}>{item.name}{item.country ? ` · ${item.country}` : ''}</option>)}
        </select>
        <button className="primary" onClick={() => finish(buildChurch(world, { settlementId: world.settlements.some((item) => item.id === buildTown) ? buildTown : world.activeSettlementId, name: buildName, placeType: buildType }), 'Build Church / Chapel')}>+ Build Church / Chapel</button>
      </div>
      {panelNote && !church && <p className="banner" id="church-action-note">{panelNote}</p>}
      {(world.churchDrives ?? []).slice(0, 3).map((drive) => <div className="card" key={drive.id}>{drive.note}</div>)}
    </section>
  )
}

function ChurchInspector({ world, church, finish, onRing, note }: { world: WorldSave; church: NonNullable<WorldSave['churches']>[number]; finish: (result: { world?: WorldSave; error?: string; note?: string }, title: string) => void; onRing?: (churchId: string) => void; note: string }) {
  const settlement = world.settlements.find((item) => item.id === church.settlementId)
  const citizens = (settlement?.residents ?? world.residents).filter((item) => item.id !== 'owen-vane')
  const [name, setName] = useState(church.name)
  const [architecture, setArchitecture] = useState(church.architecture)
  const [seats, setSeats] = useState(String(church.seats))
  const [beds, setBeds] = useState(String(church.gardenBeds))
  const [calendar, setCalendar] = useState(church.calendar)
  const [role, setRole] = useState<ChurchRole>('Caretaker')
  const [citizenId, setCitizenId] = useState(citizens[0]?.id ?? '')
  const save = (patch: Parameters<typeof updateChurch>[2], title: string, note?: string) => {
    const result = updateChurch(world, church.id, patch)
    if (result.world) finish({ world: result.world, note: note || title }, title)
    else finish({ error: result.error }, title)
  }
  return (
    <article className="card stack" id={`church-${church.id}`}>
      <strong>{church.name}</strong>
      <p style={{ margin: 0 }}>{churchFlavor(church, world.seasonId)}</p>
      <p className="muted">{settlement?.name ?? church.settlementId} · {church.placeType}</p>
      <label className="field">Name
        <input value={name} onChange={(event) => setName(event.target.value)} onBlur={() => { if (name.trim() !== church.name) save({ name }, 'Rename church', `Renamed a fictional place to ${name.trim()}.`) }} />
      </label>
      <label className="field">Place Type
        <select value={church.placeType} onChange={(event) => save({ placeType: event.target.value as PlaceType }, 'Place type', `Updated the fictional place type to ${event.target.value}.`)}>
          {PLACE_TYPES.map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label className="field">Architecture
        <input value={architecture} onChange={(event) => setArchitecture(event.target.value)} onBlur={() => { if (architecture !== church.architecture) save({ architecture }, 'Architecture') }} />
      </label>
      <label className="field">Seating capacity
        <input type="number" min={1} max={240} value={seats} onChange={(event) => setSeats(event.target.value)} onBlur={() => { if (Number(seats) !== church.seats) save({ seats: Number(seats) }, 'Seating') }} />
      </label>
      <label className="field">Garden / flower beds
        <input type="number" min={0} max={12} value={beds} onChange={(event) => setBeds(event.target.value)} onBlur={() => { if (Number(beds) !== church.gardenBeds) save({ gardenBeds: Number(beds) }, 'Garden beds') }} />
      </label>
      <label className="row"><input type="checkbox" checked={church.bellEnabled} onChange={(event) => save({ bellEnabled: event.target.checked }, 'Bell toggle', event.target.checked ? 'Bell chime animation is ready. It stays silent until Ring Bell.' : 'Bell chime animation is muted.')} /> Bell chime animation</label>
      <button className="ghost" onClick={() => {
        if (!church.bellEnabled) {
          finish({ error: 'Turn on the bell chime animation before ringing the fictional bell.' }, 'Ring Bell')
          return
        }
        onRing?.(church.id)
        finish({ world, note: `A gentle silent ring wave played at fictional ${church.name}.` }, 'Ring Bell')
      }}>Ring Bell</button>
      <div className="stack">
        <strong>Weekly simulated calendar</strong>
        {calendar.map((item, index) => (
          <label className="field" key={`${church.id}-${item.day}-${index}`}>{item.day}
            <input value={item.title} onChange={(event) => setCalendar(calendar.map((entry, entryIndex) => entryIndex === index ? { ...entry, title: event.target.value } : entry))} onBlur={() => save({ calendar }, 'Calendar')} />
          </label>
        ))}
        <p className="muted">Calendar days: {WEEK_DAYS.join(', ')}.</p>
      </div>
      <div className="row">
        <button className="ghost" onClick={() => document.getElementById('kjv-reader')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Open KJV Bible Study Reader</button>
        <button className="ghost" onClick={() => document.getElementById('values-traditions')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Open Values & Traditions</button>
      </div>
      <div className="row">
        {CHURCH_ACTIONS.map((action) => (
          <button key={action} className="ghost" onClick={() => finish(runChurchAction(world, church.id, action as ChurchAction), action)}>{action}</button>
        ))}
      </div>
      {note && <p className="banner" id="church-action-note">{note}</p>}
      <label className="field">Simulated role
        <select value={role} onChange={(event) => setRole(event.target.value as ChurchRole)}>
          {CHURCH_ROLES.map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label className="field">Citizen
        <select value={citizenId} onChange={(event) => setCitizenId(event.target.value)}>
          {citizens.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <button className="ghost" onClick={() => finish(assignChurchRole(world, church.id, role, citizenId), 'Assign church role')}>Assign role</button>
      {church.staff.map((item) => <p key={`${church.id}-${item.role}`} className="muted">{item.role}: {item.citizenName}</p>)}
    </article>
  )
}

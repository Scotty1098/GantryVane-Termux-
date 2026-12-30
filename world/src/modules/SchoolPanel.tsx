import { useState } from 'react'
import { autoSaveNote, recordEvent } from '../lib/aiLog'
import {
  SCHOOL_ACTIONS,
  SCHOOL_BANNER,
  SCHOOL_KINDS,
  SCHOOL_SUBJECTS,
  STAFF_ROLES,
  assignSchoolStaff,
  buildSchool,
  educationAccess,
  enrollLearner,
  renameSchool,
  runSchoolAction,
  schoolFlavor,
  schoolsFor,
  updateSchool,
  type SchoolAction,
  type SchoolKind,
  type StaffRole,
} from '../lib/schools'
import type { WorldSave } from '../lib/worldModel'
import { placeWeather, schoolWeatherNote, type WeatherWorld } from '../lib/worldWeather'

const LAB_LINKS = [
  ['#/lab', 'Programming'],
  ['#/math', 'Mathematics'],
  ['#/battery-lab', 'Battery Lab'],
  ['#/solar-power', 'Solar Power Lab'],
  ['#/language-lab', 'Language Forge'],
  ['#/machine-code', 'Machine Code Lab'],
  ['#/watch-ai-code', 'Watch AI Code'],
] as const

type Props = {
  world: WorldSave
  persist: (world: WorldSave) => void
  setStatus: (status: string) => void
  selectedId?: string
  onSelect?: (id: string) => void
}

export function SchoolPanel({ world, persist, setStatus, selectedId, onSelect }: Props) {
  const local = schoolsFor(world, world.activeSettlementId)
  const [schoolId, setSchoolId] = useState(selectedId || local[0]?.id || '')
  const school = (world.schools ?? []).find((item) => item.id === (selectedId || schoolId)) ?? local[0]
  const [buildName, setBuildName] = useState('')
  const [buildKind, setBuildKind] = useState<SchoolKind>('Elementary')
  const [buildTown, setBuildTown] = useState(world.activeSettlementId)

  const finish = (result: { world?: WorldSave; error?: string; note?: string }) => {
    if (result.error || !result.world) {
      setStatus(result.error || 'Could not update that fictional school.')
      return
    }
    persist(result.world)
    const text = result.note || 'Updated a fictional school.'
    recordEvent('Village', 'Schools', text)
    autoSaveNote('Fictional school', text, 'Village & Jobs', 'world')
    setStatus(text)
  }

  return (
    <section className="panel stack" id="schools-panel">
      <h2 style={{ margin: 0 }}>Schools, Libraries & Trade Academies</h2>
      <p className="muted">{SCHOOL_BANNER}</p>
      <p>Education & Library Access for this settlement: {educationAccess(world, world.activeSettlementId)}.</p>
      <p>{schoolWeatherNote(placeWeather(world as WorldSave & WeatherWorld, world.activeSettlementId)?.kind)}</p>
      {world.settlements.find((item) => item.id === world.activeSettlementId && (item.biome === 'High-Desert Solar' || item.biome === 'Desert Oasis' || item.country === 'Sunder Steppe')) && <p className="muted">Heat and shade tip: fictional desert schools keep sample shade canopies, water breaks, and shorter outdoor play in the simulated heat.</p>}
      <div className="row">
        {local.map((item) => <button key={item.id} className={`chip ${school?.id === item.id ? 'active' : ''}`} onClick={() => { setSchoolId(item.id); onSelect?.(item.id) }}>{item.name}</button>)}
      </div>
      {school && <SchoolInspector key={school.id} world={world} school={school} finish={finish} />}
      <h3 style={{ margin: 0 }}>+ Build School</h3>
      <div className="row">
        <input value={buildName} onChange={(event) => setBuildName(event.target.value)} placeholder="Fictional school name" aria-label="New school name" />
        <select aria-label="New school type" value={buildKind} onChange={(event) => setBuildKind(event.target.value as SchoolKind)}>
          {SCHOOL_KINDS.filter((item) => item !== 'Schoolhouse').map((item) => <option key={item}>{item}</option>)}
        </select>
        <select aria-label="New school settlement" value={buildTown} onChange={(event) => setBuildTown(event.target.value)}>
          {world.settlements.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <button className="primary" onClick={() => finish(buildSchool(world, { settlementId: buildTown, name: buildName, kind: buildKind }))}>+ Build School</button>
      </div>
    </section>
  )
}

function SchoolInspector({ world, school, finish }: { world: WorldSave; school: NonNullable<WorldSave['schools']>[number]; finish: (result: { world?: WorldSave; error?: string; note?: string }) => void }) {
  const [name, setName] = useState(school.name)
  const [kind, setKind] = useState<SchoolKind>(school.kind)
  const [seats, setSeats] = useState(String(school.seats))
  const [libraryCount, setLibraryCount] = useState(String(school.libraryCount))
  const [lunch, setLunch] = useState(school.lunch)
  const [lunchCost, setLunchCost] = useState(String(school.lunchCost))
  const [busRoute, setBusRoute] = useState(school.busRoute)
  const [role, setRole] = useState<StaffRole>('School Teacher')
  const [citizenId, setCitizenId] = useState('')
  const citizens = world.settlements.flatMap((settlement) => settlement.residents.map((resident) => ({ id: resident.id, name: resident.name, town: settlement.name, settlementId: settlement.id })))
  const localCitizens = citizens.filter((item) => item.settlementId === school.settlementId)

  return (
    <article className="card stack">
      <strong>{school.name}</strong>
      <span>{school.kind} · Stage {school.stage} · {school.enrolled} / {school.seats} seats</span>
      <span className="muted">{schoolFlavor(school)}</span>
      <span>Subjects and clubs: {school.subjects.join(', ')}</span>
      <span>Library count: {school.libraryCount}. Lunch: {school.lunch} · {school.lunchCost} virtual credits. Community Food {world.stewardship.food}%.</span>
      <span>EV school bus route preview: {school.busRoute}. Streets & Highways keep this as a simulated loop.</span>
      {school.crosswalk && <span className="mood-pill">Crosswalk Safety badge · synced with Community Safety</span>}
      <span className="muted">Staff: {school.staff.map((item) => `${item.role} ${item.citizenName}`).join(' · ') || 'None assigned yet'}.</span>
      <span className="muted">Fictional learners: {school.learnerIds.length}. No real student records, grades, or contact details are stored.</span>
      <div className="row">
        <input value={name} onChange={(event) => setName(event.target.value)} aria-label="School name" />
        <button className="ghost" onClick={() => finish(renameSchool(world, school.id, name || school.name))}>Save school name</button>
      </div>
      <div className="row">
        <select aria-label="School type" value={kind} onChange={(event) => setKind(event.target.value as SchoolKind)}>
          {SCHOOL_KINDS.map((item) => <option key={item}>{item}</option>)}
        </select>
        <input value={seats} onChange={(event) => setSeats(event.target.value)} aria-label="School capacity" inputMode="numeric" />
        <input value={libraryCount} onChange={(event) => setLibraryCount(event.target.value)} aria-label="Library count" inputMode="numeric" />
      </div>
      <div className="row">
        <input value={lunch} onChange={(event) => setLunch(event.target.value)} aria-label="School lunch menu" />
        <input value={lunchCost} onChange={(event) => setLunchCost(event.target.value)} aria-label="Lunch virtual credits" inputMode="numeric" />
        <input value={busRoute} onChange={(event) => setBusRoute(event.target.value)} aria-label="EV school bus route" />
        <button className="ghost" onClick={() => finish(updateSchool(world, school.id, { kind, seats: Number(seats), libraryCount: Number(libraryCount), lunch, lunchCost: Number(lunchCost), busRoute }))}>Save school details</button>
      </div>
      <div className="row">
        {SCHOOL_SUBJECTS.map((subject) => (
          <button
            key={subject}
            className={`chip ${school.subjects.includes(subject) ? 'active' : ''}`}
            onClick={() => finish(updateSchool(world, school.id, { subjects: school.subjects.includes(subject) ? school.subjects.filter((item) => item !== subject) : [...school.subjects, subject] }))}
          >
            {subject}
          </button>
        ))}
      </div>
      <div className="row">
        <select aria-label="Staff role" value={role} onChange={(event) => setRole(event.target.value as StaffRole)}>{STAFF_ROLES.map((item) => <option key={item}>{item}</option>)}</select>
        <select aria-label="Staff citizen" value={citizenId} onChange={(event) => setCitizenId(event.target.value)}>
          <option value="">Choose a fictional citizen</option>
          {(localCitizens.length ? localCitizens : citizens).slice(0, 80).map((item) => <option key={item.id} value={item.id}>{item.name} · {item.town}</option>)}
        </select>
        <button className="ghost" onClick={() => finish(assignSchoolStaff(world, school.id, role, citizenId))}>Assign staff</button>
        <button className="ghost" onClick={() => finish(enrollLearner(world, school.id))}>Enroll fictional learner</button>
      </div>
      <div className="row">
        {SCHOOL_ACTIONS.map((action) => <button key={action} className="ghost" onClick={() => finish(runSchoolAction(world, school.id, action as SchoolAction))}>{action}</button>)}
      </div>
      {school.kind === 'Trade/Tech Academy' && (
        <div className="row">
          {LAB_LINKS.map(([href, label]) => <button key={href} className="ghost" onClick={() => { window.location.hash = href }}>{label}</button>)}
        </div>
      )}
    </article>
  )
}

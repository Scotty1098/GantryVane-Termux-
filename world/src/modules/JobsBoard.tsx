import { useMemo, useState } from 'react'
import { autoSaveNote, recordEvent } from '../lib/aiLog'
import {
  CAREER_CATEGORIES,
  COMMUTE_MODES,
  JOBS_BANNER,
  assignCareer,
  careerCitizens,
  developingJob,
  homeRegionJob,
  postCareerJob,
  runCareerShift,
  spawnCareerWorker,
  type CareerCategory,
  type CareerOpening,
  type CommuteMode,
} from '../lib/careers'
import { convertCredits, localPrice } from '../lib/strategy'
import type { WorldSave } from '../lib/worldModel'

type Props = {
  world: WorldSave
  persist: (world: WorldSave) => void
  setStatus: (status: string) => void
  settlementId?: string
  country?: string
  compact?: boolean
}

export function JobsBoard({ world, persist, setStatus, settlementId, country, compact = false }: Props) {
  const [scope, setScope] = useState(settlementId ? 'settlement' : 'all')
  const [continent, setContinent] = useState('All')
  const [countryFilter, setCountryFilter] = useState(country ?? 'All')
  const [town, setTown] = useState(settlementId ?? 'All')
  const [category, setCategory] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [remoteOnly, setRemoteOnly] = useState(false)
  const [query, setQuery] = useState('')
  const [citizenId, setCitizenId] = useState('')
  const [mode, setMode] = useState<CommuteMode>('shuttle')
  const [title, setTitle] = useState('')
  const [postCategory, setPostCategory] = useState<CareerCategory>('Dining & Hospitality')
  const [postTown, setPostTown] = useState(settlementId ?? world.activeSettlementId)
  const [remotePost, setRemotePost] = useState(false)

  const continents = useMemo(() => ['All', ...new Set((world.careerOpenings ?? []).map((job) => job.continent))], [world.careerOpenings])
  const countries = useMemo(() => ['All', ...new Set((world.careerOpenings ?? []).map((job) => job.country))], [world.careerOpenings])
  const jobs = (world.careerOpenings ?? []).filter((job) => {
    if (scope === 'home' && !homeRegionJob(job)) return false
    if (scope === 'developing' && !developingJob(world, job)) return false
    if (scope === 'settlement' && settlementId && job.settlementId !== settlementId) return false
    if (continent !== 'All' && job.continent !== continent) return false
    if (countryFilter !== 'All' && job.country !== countryFilter) return false
    if (town !== 'All' && job.settlementId !== town) return false
    if (category !== 'All' && job.category !== category) return false
    if (statusFilter !== 'All' && job.status !== statusFilter.toLowerCase()) return false
    if (remoteOnly && !job.remote) return false
    if (query.trim() && !`${job.title} ${job.category} ${job.country}`.toLowerCase().includes(query.trim().toLowerCase())) return false
    return true
  }).slice(0, compact ? 8 : 40)

  const note = (text: string) => {
    recordEvent('Jobs', 'Careers', text)
    autoSaveNote('Fictional jobs board', text, 'Village & Jobs', 'world')
    setStatus(text)
  }

  const act = (result: { world?: WorldSave; error?: string; note?: string }) => {
    if (result.error || !result.world) {
      setStatus(result.error || 'Could not update the fictional jobs board.')
      return
    }
    persist(result.world)
    note(result.note || 'Updated the fictional jobs board.')
  }

  return (
    <section className="panel stack">
      <h2 style={{ margin: 0 }}>Global Jobs & Careers Board</h2>
      <p className="muted">{JOBS_BANNER}</p>
      <div className="row">
        <button className={`chip ${scope === 'all' ? 'active' : ''}`} onClick={() => setScope('all')}>All Globe</button>
        <button className={`chip ${scope === 'home' ? 'active' : ''}`} onClick={() => setScope('home')}>Home Region</button>
        <button className={`chip ${scope === 'developing' ? 'active' : ''}`} onClick={() => setScope('developing')}>Developing Nations</button>
        {settlementId && <button className={`chip ${scope === 'settlement' ? 'active' : ''}`} onClick={() => setScope('settlement')}>This settlement</button>}
      </div>
      <div className="row">
        <select aria-label="Continent filter" value={continent} onChange={(event) => setContinent(event.target.value)}>{continents.map((item) => <option key={item}>{item}</option>)}</select>
        <select aria-label="Country filter" value={countryFilter} onChange={(event) => setCountryFilter(event.target.value)}>{countries.map((item) => <option key={item}>{item}</option>)}</select>
        <select aria-label="Settlement filter" value={town} onChange={(event) => setTown(event.target.value)}>
          <option value="All">All settlements</option>
          {world.settlements.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <select aria-label="Category filter" value={category} onChange={(event) => setCategory(event.target.value)}>
          <option>All</option>
          {CAREER_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select aria-label="Open or filled" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option>All</option>
          <option>Open</option>
          <option>Filled</option>
        </select>
        <label className="row"><input type="checkbox" checked={remoteOnly} onChange={(event) => setRemoteOnly(event.target.checked)} /> Remote-Friendly</label>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search jobs" aria-label="Search jobs" />
      </div>
      <p className="muted">{jobs.length} fictional openings shown. Open {(world.careerOpenings ?? []).filter((job) => job.status === 'open').length} · Filled {(world.careerOpenings ?? []).filter((job) => job.status === 'filled').length}.</p>
      <div className="row">
        <select aria-label="Citizen to assign" value={citizenId} onChange={(event) => setCitizenId(event.target.value)}>
          <option value="">Choose a fictional citizen</option>
          {careerCitizens(world).slice(0, 80).map((item) => <option key={item.id} value={item.id}>{item.name} · {item.town}</option>)}
        </select>
        <select aria-label="Commute mode" value={mode} onChange={(event) => setMode(event.target.value as CommuteMode)}>
          {COMMUTE_MODES.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>
      {jobs.map((job) => <JobCard key={job.id} job={job} town={world.settlements.find((item) => item.id === job.settlementId)?.name ?? job.settlementId} world={world} onAssign={() => act(assignCareer(world, job.id, citizenId, mode))} onSpawn={() => act(spawnCareerWorker(world, job.id))} onShift={() => act(runCareerShift(world, job.id))} />)}
      <h3 style={{ margin: 0 }}>+ Post New Job</h3>
      <div className="row">
        <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Fictional job title" aria-label="New job title" />
        <select aria-label="New job category" value={postCategory} onChange={(event) => setPostCategory(event.target.value as CareerCategory)}>{CAREER_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select>
        <select aria-label="New job settlement" value={postTown} onChange={(event) => setPostTown(event.target.value)}>{world.settlements.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        <label className="row"><input type="checkbox" checked={remotePost} onChange={(event) => setRemotePost(event.target.checked)} /> Remote-Friendly</label>
        <button className="primary" onClick={() => {
          act(postCareerJob(world, { title, category: postCategory, settlementId: postTown, remote: remotePost, wage: 5 }))
          setTitle('')
        }}>+ Post New Job</button>
      </div>
    </section>
  )
}

function JobCard({ job, town, world, onAssign, onSpawn, onShift }: { job: CareerOpening; town: string; world: WorldSave; onAssign: () => void; onSpawn: () => void; onShift: () => void }) {
  return (
    <article className="card stack">
      <strong>{job.title} · {job.status === 'open' ? 'Open' : 'Filled'}</strong>
      <span>{job.category} · {town} · {job.country}</span>
          <span className="muted">Virtual wage {job.wage} · local price {localPrice(world, job.wage)} · {convertCredits(world, job.wage, job.settlementId)} · {job.remote ? 'Remote-Friendly' : 'On site'} · Skill {job.skill}{job.assigneeName ? ` · ${job.assigneeName}` : ''}</span>
      <div className="row">
        {job.status === 'open' && <button className="ghost" onClick={onAssign}>Assign / Hire Citizen</button>}
        {job.status === 'open' && <button className="ghost" onClick={onSpawn}>Spawn resident worker</button>}
        {job.status === 'filled' && <button className="primary" onClick={onShift}>Run simulated shift</button>}
      </div>
    </article>
  )
}

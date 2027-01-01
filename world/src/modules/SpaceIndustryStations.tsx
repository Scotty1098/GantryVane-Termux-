import { useEffect, useState } from 'react'

type ProviderAssignment = { id: string; name: string; country: string; focus: string; status: string; report?: string; error?: string; createdAt?: number }

type Station = {
  id: 'nasa' | 'spacex'
  name: string
  subtitle: string
  mission: string
  source: string
  sourceLabel: string
  areas: { label: string; description: string; assignment: string }[]
  accent: string
}

const STATIONS: Station[] = [
  {
    id: 'nasa', name: 'NASA Research & Mission Station', subtitle: 'Civil space science · aeronautics · exploration · technology',
    mission: 'Independent GANTRY research environment modelled on NASA’s public mission areas. Work covers Earth and space science, human exploration, aeronautics, space operations, and technology development.',
    source: 'https://www.nasa.gov/directorates/', sourceLabel: 'NASA mission directorates',
    accent: '#63c8ff',
    areas: [
      { label: 'Science & Earth observation', description: 'Planetary science, astrophysics, Earth systems, remote sensing, and evidence review.', assignment: 'NASA-inspired science and Earth observation research: identify a clear question, relevant public datasets or mission instruments, known evidence, uncertainty, and a proposed analysis plan.' },
      { label: 'Human spaceflight & Artemis', description: 'Crew systems, lunar exploration architecture, mission planning, and human factors.', assignment: 'NASA-inspired human spaceflight systems study: review public Artemis and crew exploration context, identify system dependencies, crew safety considerations, mission risks, and open engineering questions.' },
      { label: 'Aeronautics research', description: 'Aircraft efficiency, emissions, noise reduction, flight safety, and advanced concepts.', assignment: 'NASA-inspired aeronautics research: assess an aircraft technology topic, performance objectives, safety constraints, environmental impacts, and a testable research plan.' },
      { label: 'Space technology & propulsion', description: 'Power, propulsion, communications, navigation, robotics, and technology maturation.', assignment: 'NASA-inspired space technology development study: evaluate a propulsion, power, robotics, communications, or navigation concept, its maturity, key risks, and a staged validation roadmap.' },
      { label: 'Mission operations & systems', description: 'Mission phases, operations concepts, anomaly response principles, and systems engineering.', assignment: 'NASA-inspired mission operations tabletop: define mission objectives, phases, roles, telemetry categories, decision gates, safe-mode principles, and a simulated anomaly response. Do not issue real commands.' },
    ],
  },
  {
    id: 'spacex', name: 'SpaceX Launch & Transportation Station', subtitle: 'Reusable launch · spacecraft · connectivity · multiplanetary transport',
    mission: 'Independent GANTRY engineering environment modelled on SpaceX’s publicly described work: reusable launch vehicles, Dragon crew and cargo transport, Starship development, satellite connectivity, and launch/recovery operations.',
    source: 'https://www.spacex.com/', sourceLabel: 'SpaceX official public overview',
    accent: '#ffb36b',
    areas: [
      { label: 'Falcon launch systems', description: 'Launch vehicle architecture, payload integration, flight phases, and reliability.', assignment: 'SpaceX-inspired launch systems engineering study focused on publicly documented Falcon-class launch operations: architecture, payload integration, flight phases, reliability factors, and a non-operational systems review.' },
      { label: 'Reusable booster & recovery', description: 'Re-entry environments, landing systems, refurbishment, and turnaround engineering.', assignment: 'SpaceX-inspired reusable booster study: examine recovery and refurbishment workflow, thermal and structural loads at a conceptual level, inspection gates, turnaround metrics, and reliability tradeoffs. No real vehicle control.' },
      { label: 'Dragon crew & cargo', description: 'Crew/cargo transportation, rendezvous concepts, life support, and return logistics.', assignment: 'SpaceX-inspired Dragon transportation systems study: map crew or cargo mission phases, rendezvous and docking concepts, life-support dependencies, cargo logistics, abort/safety considerations, and return operations.' },
      { label: 'Starship & deep-space transport', description: 'Fully reusable transport architecture, orbital refuelling concepts, lunar and Mars logistics.', assignment: 'SpaceX-inspired Starship architecture study: evaluate public concepts for reusable transport, launch and landing phases, orbital refuelling dependencies, payload and crew logistics, lunar/Mars mission constraints, and technology uncertainties.' },
      { label: 'Starlink & space connectivity', description: 'Satellite network architecture, coverage, ground infrastructure, and resilient communications.', assignment: 'SpaceX-inspired satellite connectivity study: analyse public Starlink architecture at a high level, coverage and ground-segment dependencies, spectrum and congestion considerations, resilience, and potential applications.' },
    ],
  },
]

export function SpaceIndustryStations() {
  const [stationId, setStationId] = useState<'nasa' | 'spacex'>('nasa')
  const [areaIndex, setAreaIndex] = useState(0)
  const [assignments, setAssignments] = useState<ProviderAssignment[]>([])
  const [busy, setBusy] = useState(false)
  const [expanded, setExpanded] = useState('')
  const [notice, setNotice] = useState('Sign in to run private AI research assignments from either station.')
  const station = STATIONS.find((item) => item.id === stationId) || STATIONS[0]
  const area = station.areas[areaIndex]

  useEffect(() => {
    const token = localStorage.getItem('gv_session_token')
    if (!token) return
    let active = true
    fetch('/api/world/ai-assignments', { headers: { Authorization: 'Bearer ' + token } })
      .then((response) => { if (!response.ok) throw new Error('Unable to load station work.'); return response.json() })
      .then((payload) => {
        if (active && Array.isArray(payload.assignments)) {
          setAssignments(payload.assignments.filter((item: ProviderAssignment) => item.focus.startsWith('[NASA Station]') || item.focus.startsWith('[SpaceX Station]')))
          setNotice('Private GANTRY station workspace connected.')
        }
      })
      .catch(() => { if (active) setNotice('Station reports are temporarily unavailable. Sign in and check the AI service connection.') })
    return () => { active = false }
  }, [])

  const runWork = async () => {
    const token = localStorage.getItem('gv_session_token')
    if (!token) { setNotice('Sign in to GANTRY Personal AI to run and save station research.'); return }
    setBusy(true)
    try {
      const prefix = stationId === 'nasa' ? '[NASA Station]' : '[SpaceX Station]'
      const response = await fetch('/api/world/ai-assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          country: stationId === 'nasa' ? 'United States · NASA public mission context' : 'United States · SpaceX public commercial spaceflight context',
          focus: prefix + ' ' + area.label + ': ' + area.assignment,
        }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'The station AI could not start this assignment.')
      setAssignments((current) => [payload.assignment, ...current])
      setNotice(payload.assignment.name + ' started a ' + station.name + ' research assignment.')
      const refresh = async () => {
        const result = await fetch('/api/world/ai-assignments', { headers: { Authorization: 'Bearer ' + token } })
        const data = await result.json()
        if (result.ok && Array.isArray(data.assignments)) {
          const relevant = data.assignments.filter((item: ProviderAssignment) => item.focus.startsWith('[NASA Station]') || item.focus.startsWith('[SpaceX Station]'))
          setAssignments(relevant)
          const latest = relevant.find((item: ProviderAssignment) => item.id === payload.assignment.id)
          if (latest?.status === 'completed') setNotice(latest.name + ' completed the station research task.')
          if (latest?.status === 'failed') setNotice(latest.name + ' could not complete the task: ' + (latest.error || 'AI provider error'))
        }
      }
      window.setTimeout(() => { void refresh().catch(() => {}) }, 2500)
      window.setTimeout(() => { void refresh().catch(() => {}) }, 6500)
      window.setTimeout(() => { void refresh().catch(() => {}) }, 12000)
    } catch (reason) { setNotice(reason instanceof Error ? reason.message : 'Station task failed.') }
    finally { setBusy(false) }
  }

  const stationAssignments = assignments.filter((item) => item.focus.startsWith(stationId === 'nasa' ? '[NASA Station]' : '[SpaceX Station]'))

  return (
    <section className="industry-stations">
      <style>{`
        .industry-stations{max-width:1360px;margin:0 auto;padding:1.1rem;color:#e6f4ff}.industry-stations *{box-sizing:border-box}.station-head{display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;flex-wrap:wrap}.station-eyebrow{font-size:.67rem;letter-spacing:.2em;color:#83cfff;font-weight:800}.station-head h2{margin:.35rem 0;font-size:1.55rem}.station-head p{max-width:850px;color:#a9c2dc;font-size:.86rem}.station-switch{display:flex;gap:.5rem;flex-wrap:wrap;margin:1rem 0}.station-switch button,.station-area button,.station-run{border:1px solid #315675;border-radius:9px;background:#0a1c30;color:#d9edff;padding:.7rem .9rem;cursor:pointer}.station-switch button.active{border-color:#70cfff;background:#103b5b;box-shadow:inset 0 0 0 1px #70cfff55}.station-grid{display:grid;grid-template-columns:minmax(240px,.8fr) minmax(0,1.5fr);gap:1rem}.station-card{border:1px solid #285577;border-radius:14px;background:linear-gradient(145deg,#0b2239,#050e1a);padding:1rem;min-width:0}.station-card h3{margin:.1rem 0 .8rem}.station-area{display:grid;gap:.45rem}.station-area button{text-align:left}.station-area button.active{border-color:#77cfff;background:#103b5b}.station-area button strong,.station-area button span{display:block}.station-area button span{color:#9ebbd4;font-size:.75rem;margin-top:.2rem}.station-detail{border-left:3px solid var(--station-accent);padding-left:1rem}.station-detail p{color:#b2c8dc;line-height:1.5}.station-run{background:linear-gradient(120deg,#075985,#1265a2);border-color:#4db7f5;color:#fff;font-weight:800}.station-run:disabled{opacity:.6;cursor:wait}.station-source{font-size:.78rem;color:#9fc3df}.station-source a{color:#89d6ff}.station-notice{margin-top:1rem;padding:.75rem 1rem;border-left:3px solid #4cb8f2;background:#0a263c;border-radius:7px;font-size:.83rem}.station-work{margin-top:1rem}.station-work-item{border-top:1px solid #24445f;padding:.8rem 0}.station-work-item button{margin-top:.45rem}.station-report{white-space:pre-wrap;overflow-wrap:anywhere;max-height:360px;overflow:auto;padding:.8rem;background:#030b14;border:1px solid #24445f;border-radius:8px;color:#d7eaff;font:.78rem/1.5 system-ui}.station-disclaimer{font-size:.74rem;color:#8da9c2;line-height:1.5;margin-top:1rem}@media(max-width:800px){.station-grid{grid-template-columns:1fr}.station-head h2{font-size:1.3rem}}
      `}</style>
      <header className="station-head">
        <div><div className="station-eyebrow">SPACE INDUSTRY · RESEARCH & ENGINEERING</div><h2>NASA & SpaceX Operations Stations</h2><p>Two separate AI work environments based on each organisation’s publicly described real-world responsibilities. GANTRY AI performs research, planning exercises, and engineering analysis—not live agency or company operations.</p></div>
      </header>
      <nav className="station-switch" aria-label="Space industry station">
        <button className={stationId === 'nasa' ? 'active' : ''} onClick={() => { setStationId('nasa'); setAreaIndex(0) }}>NASA Research Station</button>
        <button className={stationId === 'spacex' ? 'active' : ''} onClick={() => { setStationId('spacex'); setAreaIndex(0) }}>SpaceX Launch & Transport Station</button>
      </nav>
      <div className="station-grid" style={{ ['--station-accent' as string]: station.accent }}>
        <aside className="station-card">
          <h3>{station.name}</h3><p className="station-source">{station.subtitle}</p>
          <div className="station-area">{station.areas.map((item,index) => <button key={item.label} className={index === areaIndex ? 'active' : ''} onClick={() => setAreaIndex(index)}><strong>{item.label}</strong><span>{item.description}</span></button>)}</div>
        </aside>
        <article className="station-card">
          <div className="station-detail">
            <div className="station-eyebrow">{station.id === 'nasa' ? 'CIVIL SPACE AGENCY RESEARCH MODEL' : 'COMMERCIAL SPACE TRANSPORT MODEL'}</div>
            <h3>{area.label}</h3><p>{station.mission}</p><p>{area.description}</p>
            <button className="station-run" disabled={busy} onClick={runWork}>{busy ? 'AI is preparing the work cycle…' : 'Assign GANTRY AI to this work area'}</button>
            <p className="station-source">Public reference: <a href={station.source} target="_blank" rel="noreferrer">{station.sourceLabel}</a></p>
          </div>
          <div className="station-work"><h3>AI work reports · {station.id === 'nasa' ? 'NASA' : 'SpaceX'}</h3>
            {stationAssignments.length === 0 ? <p className="station-source">No assignments yet for this station.</p> : stationAssignments.map((item) => <div className="station-work-item" key={item.id}><strong>{item.name}</strong><div className="station-source">{item.status} · {item.focus.replace(/^\[(NASA|SpaceX) Station\] /,'')}</div>{item.error && <p className="station-source">{item.error}</p>}{item.report && <button className="station-switch" onClick={() => setExpanded((current) => current === item.id ? '' : item.id)}>{expanded === item.id ? 'Hide report' : 'Open report'}</button>}{expanded === item.id && item.report && <pre className="station-report">{item.report}</pre>}</div>)}
          </div>
        </article>
      </div>
      <div className="station-notice" role="status">{notice}</div>
      <p className="station-disclaimer">Independent GANTRYVANE demonstration. NASA and SpaceX names identify the public subject matter only; these stations are not operated by, connected to, endorsed by, or authorised by NASA or SpaceX. No live telemetry, launch commands, spacecraft control, private company data, official logins, or real-world task execution is available here. AI reports are generated research outputs and must be checked against cited primary sources before use.</p>
    </section>
  )
}

import { useEffect, useMemo, useState } from 'react'

type Country = { id: string; name: string; capitalCity?: string; region?: { value?: string } }
type TravelState = { country: string; startedAt: string; status: string }
type AgentState = { id: string; name: string; country: string; focus: string; status: string; report?: string; error?: string; createdAt?: number; updatedAt?: number }

const COUNTRIES_URL = 'https://api.worldbank.org/v2/country?format=json&per_page=400'
const PROFILE_KEY = 'gv-world-traveller-profile-v1'

function readJson<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback } catch { return fallback }
}

export function GlobalMobilityHub() {
  const [countries, setCountries] = useState<Country[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [profile, setProfile] = useState(() => readJson<{ displayName: string; avatar: string; country?: string }>(PROFILE_KEY, { displayName: '', avatar: '', country: '' }))
  const [destination, setDestination] = useState('Japan')
  const [userTrip, setUserTrip] = useState<TravelState | null>(null)
  const [agents, setAgents] = useState<AgentState[]>([])
  const [agentFocus, setAgentFocus] = useState('Country research and technology opportunities')
  const [notice, setNotice] = useState('Choose a destination to prepare your travel workspace.')
  const [reportOpen, setReportOpen] = useState('')
  const [agentBusy, setAgentBusy] = useState(false)
  const [accountConnected, setAccountConnected] = useState(false)
  const [profileReady, setProfileReady] = useState(false)

  useEffect(() => {
    let active = true
    fetch(COUNTRIES_URL).then((response) => {
      if (!response.ok) throw new Error('Country directory is temporarily unavailable.')
      return response.json()
    }).then((payload) => {
      const rows = Array.isArray(payload?.[1]) ? payload[1] as Country[] : []
      if (active) setCountries(rows.filter((row) => row.id && row.name && row.region?.value !== 'Aggregates').sort((a,b) => a.name.localeCompare(b.name)))
    }).catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : 'Could not load country directory.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const token = localStorage.getItem('gv_session_token')
    if (!token) { setProfileReady(true); return }
    let active = true
    fetch('/api/world/travel-profile', { headers: { Authorization: 'Bearer ' + token } })
      .then((response) => { if (!response.ok) throw new Error('Could not load travel profile.'); return response.json() })
      .then((payload) => {
        if (!active || !payload.profile) return
        setProfile({ displayName: payload.profile.displayName || '', avatar: payload.profile.avatar || '', country: payload.profile.country || '' })
        if (payload.profile.country) {
          setDestination(payload.profile.country)
          setUserTrip({ country: payload.profile.country, startedAt: new Date(payload.profile.updatedAt || Date.now()).toISOString(), status: 'Current in-world location' })
        }
        setAccountConnected(true)
        setProfileReady(true)
      })
      .catch(() => { if (active) setProfileReady(true) })
    return () => { active = false }
  }, [])
  useEffect(() => {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
    const token = localStorage.getItem('gv_session_token')
    if (!token || !profileReady) return
    const timer = window.setTimeout(() => {
      void fetch('/api/world/travel-profile', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ displayName: profile.displayName, avatar: profile.avatar, country: profile.country || '' }) })
        .then((response) => { if (!response.ok) setNotice('Could not save your avatar profile to your GANTRY account.') })
        .catch(() => setNotice('Travel profile sync is temporarily unavailable.'))
    }, 500)
    return () => window.clearTimeout(timer)
  }, [profile, profileReady])
  useEffect(() => {
    const token = localStorage.getItem('gv_session_token')
    if (!token) return
    let active = true
    fetch('/api/world/ai-assignments', { headers: { Authorization: 'Bearer ' + token } })
      .then((response) => { if (!response.ok) throw new Error('Could not load account AI assignments.'); return response.json() })
      .then((payload) => { if (active && Array.isArray(payload.assignments)) { setAgents(payload.assignments); setAccountConnected(true) } })
      .catch(() => { if (active) setNotice('Sign in to GANTRY Personal AI to use private server-side AI assignments.') })
    return () => { active = false }
  }, [])

  const selected = useMemo(() => countries.find((country) => country.name === destination), [countries, destination])
  const handleAvatar = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) { setNotice('Please choose an image file.'); return }
    if (file.size > 1024 * 1024) { setNotice('Please choose an image under 1 MB for secure account storage.'); return }
    const reader = new FileReader()
    reader.onload = () => setProfile((current) => ({ ...current, avatar: String(reader.result || '') }))
    reader.readAsDataURL(file)
  }
  const startUserTrip = () => {
    if (!destination) return
    setUserTrip({ country: destination, startedAt: new Date().toISOString(), status: 'Travel workspace active' })
    setProfile((current) => ({ ...current, country: destination }))
    setNotice(`Your avatar travel workspace is now set to ${destination}. This is an in-world location change, not a real-world booking.`)
  }
  const dispatchAgent = async () => {
    if (!destination || agentBusy) return
    const token = localStorage.getItem('gv_session_token')
    if (!token) { setNotice('Sign in to GANTRY Personal AI before assigning an autonomous AI collaborator.'); return }
    setAgentBusy(true)
    try {
      const response = await fetch('/api/world/ai-assignments', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ country: destination, focus: agentFocus }) })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Could not start the AI assignment.')
      const assignment = payload.assignment as AgentState
      setAgents((current) => [assignment, ...current.filter((item) => item.id !== assignment.id)].slice(0, 30))
      setNotice(assignment.name + ' is working independently in ' + destination + '. The server will save its progress to your GANTRY account.')
      const refresh = async () => {
        try {
          const result = await fetch('/api/world/ai-assignments', { headers: { Authorization: 'Bearer ' + token } })
          const data = await result.json()
          if (result.ok && Array.isArray(data.assignments)) {
            setAgents(data.assignments)
            const latest = data.assignments.find((item: AgentState) => item.id === assignment.id)
            if (latest && latest.status === 'completed') setNotice(latest.name + ' completed its research assignment in ' + latest.country + '.')
            if (latest && latest.status === 'failed') setNotice(latest.name + ' could not complete the assignment: ' + (latest.error || 'AI provider error'))
          }
        } catch { /* keep the last confirmed server state */ }
      }
      window.setTimeout(() => { void refresh() }, 1800)
      window.setTimeout(() => { void refresh() }, 5000)
      window.setTimeout(() => { void refresh() }, 10000)
    } catch (reason) { setNotice(reason instanceof Error ? reason.message : 'Could not start the AI assignment.') }
    finally { setAgentBusy(false) }
  }

  return (
    <section className="mobility-hub">
      <header className="mobility-heading">
        <div><div className="mobility-eyebrow">GLOBAL MOBILITY · EARTH NETWORK</div><h2>Travel & Autonomous AI Operations</h2><p>People and AI collaborators can work in different countries at the same time.</p></div>
        <span className="mobility-status">COUNTRY NETWORK</span>
      </header>
      <div className="mobility-grid">
        <article className="mobility-panel">
          <h3>Your traveller identity</h3>
          <div className="mobility-profile">
            {profile.avatar ? <img src={profile.avatar} alt="Your uploaded traveller avatar" /> : <div className="mobility-avatar-placeholder">{(profile.displayName || 'Y').slice(0,1).toUpperCase()}</div>}
            <div><strong>{profile.displayName || 'Your avatar'}</strong><p>Personal identity for your AI World presence</p></div>
          </div>
          <label>Display name<input value={profile.displayName} onChange={(event) => setProfile((current) => ({ ...current, displayName: event.target.value }))} placeholder="Name shown in AI World" maxLength={48} /></label>
          <label>Upload a picture<input type="file" accept="image/*" onChange={(event) => handleAvatar(event.target.files?.[0])} /></label>
          <button type="button" className="mobility-secondary" onClick={() => setProfile((current) => ({ ...current, avatar: '' }))}>Use default avatar</button>
          <p className="mobility-footnote">When signed in, your avatar and current in-world country are saved to your private GANTRY account.</p>
        </article>
        <article className="mobility-panel">
          <h3>Travel to another country</h3>
          <label>Destination country
            <select value={destination} onChange={(event) => setDestination(event.target.value)}>
              {countries.length ? countries.map((country) => <option key={country.id} value={country.name}>{country.name}</option>) : <option value="Japan">Japan</option>}
            </select>
          </label>
          <div className="mobility-country-facts"><strong>{selected?.name || destination}</strong><span>{selected?.capitalCity || 'Capital information loads with country directory'}</span><span>{selected?.region?.value || 'Global destination'}</span></div>
          <button type="button" className="mobility-primary" onClick={startUserTrip}>Travel with my avatar</button>
          {userTrip && <div className="mobility-trip"><strong>{userTrip.status}</strong><span>Current in-world location: {userTrip.country}</span><small>Started {new Date(userTrip.startedAt).toLocaleString()}</small></div>}
          <p className="mobility-footnote">This changes your location inside the GANTRY environment. It does not book flights, cross borders, or provide immigration clearance.</p>
        </article>
        <article className="mobility-panel mobility-agent-panel">
          <h3>Autonomous AI work & travel</h3>
          <p>AI collaborators receive their own assignment, destination, and work status. They do not need your avatar to travel with them.</p>
          <label>Independent work focus
            <select value={agentFocus} onChange={(event) => setAgentFocus(event.target.value)}>
              <option>Country research and technology opportunities</option><option>Climate, energy and infrastructure research</option><option>Scientific and academic collaboration</option><option>Local innovation and engineering support</option><option>Community needs and development research</option>
            </select>
          </label>
          <button type="button" className="mobility-primary" disabled={agentBusy} onClick={dispatchAgent}>{agentBusy ? "Starting AI assignment…" : "Assign AI to work in " + destination}</button>
          <p className="mobility-footnote">{accountConnected ? "Private account connection active. Assignments and reports are stored server-side." : "Sign in is required. Assignments are private to your GANTRY account."}</p>
          <div className="mobility-agent-list"><h4>Independent AI collaborators</h4>
            {agents.length === 0 ? <p className="mobility-muted">No account AI assignments yet.</p> : agents.map((agent) => <div className="mobility-agent" key={agent.id}><div className="mobility-agent-orb">AI</div><div><strong>{agent.name}</strong><span>{agent.country} · {agent.focus}</span><small>{agent.status}</small>{agent.error && <small>{agent.error}</small>}{agent.report && <button type="button" className="mobility-secondary" onClick={() => setReportOpen((current) => current === agent.id ? "" : agent.id)}>{reportOpen === agent.id ? "Hide report" : "Read work report"}</button>}{reportOpen === agent.id && agent.report && <pre className="mobility-report">{agent.report}</pre>}</div></div>)}
          </div>
          <p className="mobility-footnote">AI research work runs server-side using the configured GANTRY AI provider and saves private reports to your account. It performs desk research only; it does not physically travel, contact people, or access external private systems. Continuous multi-agent presence and real-time collaboration are future capabilities.</p>
        </article>
      </div>
      <div className="mobility-notice" role="status">{loading ? 'Loading the global country directory…' : error || notice}</div>
      <style>{`
        .mobility-hub{max-width:1320px;margin:0 auto;padding:1.2rem;color:#e6f4ff}.mobility-heading{display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;margin-bottom:1rem}.mobility-eyebrow{font-size:.68rem;letter-spacing:.2em;color:#7dd3fc;font-weight:800}.mobility-heading h2{margin:.35rem 0;font-size:1.45rem}.mobility-heading p,.mobility-agent-panel>p{color:#a9c2dc;font-size:.86rem}.mobility-status{border:1px solid #287b68;border-radius:999px;padding:.4rem .7rem;color:#a4f1d7;font-size:.68rem;letter-spacing:.1em}.mobility-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem}.mobility-panel{min-width:0;padding:1rem;border:1px solid rgba(91,161,220,.28);border-radius:14px;background:linear-gradient(145deg,rgba(8,28,48,.98),rgba(5,12,24,.98))}.mobility-panel h3{margin:.1rem 0 1rem}.mobility-panel label{display:grid;gap:.4rem;margin:.85rem 0;color:#d8eaff;font-size:.84rem}.mobility-panel input,.mobility-panel select{width:100%;min-width:0;padding:.7rem;border:1px solid #315675;border-radius:8px;background:#07192b;color:#f2f8ff}.mobility-profile{display:flex;align-items:center;gap:.8rem;margin-bottom:1rem}.mobility-profile img,.mobility-avatar-placeholder{width:68px;height:68px;object-fit:cover;border-radius:50%;border:2px solid #65c7ff}.mobility-avatar-placeholder{display:grid;place-items:center;background:#0d3454;color:#b9edff;font-size:1.6rem;font-weight:800}.mobility-profile p,.mobility-footnote{color:#91a9c0;font-size:.72rem}.mobility-primary,.mobility-secondary{padding:.72rem .9rem;border-radius:9px;font-weight:750;cursor:pointer}.mobility-primary{border:1px solid #53b8ff;background:linear-gradient(120deg,#075985,#1265a2);color:white}.mobility-secondary{border:1px solid #315675;background:#0b2035;color:#cceaff}.mobility-country-facts,.mobility-trip{display:grid;gap:.3rem;padding:.8rem;margin:.8rem 0;border:1px solid rgba(91,161,220,.22);border-radius:10px;background:#07192b}.mobility-country-facts span,.mobility-trip span,.mobility-trip small{color:#9fb9d1;font-size:.8rem}.mobility-agent-list{margin-top:1rem}.mobility-agent-list h4{margin-bottom:.5rem}.mobility-agent{display:flex;gap:.7rem;align-items:center;padding:.7rem 0;border-top:1px solid rgba(91,161,220,.18)}.mobility-agent-orb{display:grid;place-items:center;flex:0 0 38px;height:38px;border:1px solid #69c9ff;border-radius:50%;color:#9ee4ff;font-weight:800}.mobility-agent div:last-child{display:grid;gap:.18rem;min-width:0}.mobility-report{white-space:pre-wrap;overflow-wrap:anywhere;max-height:320px;overflow:auto;padding:.7rem;background:#04101d;border:1px solid #244765;border-radius:8px;color:#d4eaff;font:.75rem/1.5 system-ui}.mobility-agent span,.mobility-agent small,.mobility-muted{color:#9fb9d1;font-size:.72rem}.mobility-notice{margin-top:1rem;padding:.8rem 1rem;border-left:3px solid #38a9f5;border-radius:6px;background:rgba(13,54,83,.55);color:#d9efff;font-size:.84rem}@media(max-width:900px){.mobility-grid{grid-template-columns:1fr}} 
      `}</style>
    </section>
  )
}

import { useEffect, useState } from 'react'

type Apod = { title?: string; date?: string; explanation?: string; url?: string; image_url?: string; media_type?: string }
type Neo = { id: string; name: string; is_potentially_hazardous_asteroid: boolean; close_approach_data?: Array<{ close_approach_date: string; miss_distance: { kilometers: string }; relative_velocity: { kilometers_per_hour: string } }> }
type EventItem = { id: string; title: string; categories?: Array<{ title: string }>; geometry?: Array<{ date?: string; type?: string }> }
type Cme = { activityID?: string; startTime?: string; note?: string; link?: string }

const NASA_KEY = 'DEMO_KEY'
const NASA_LINKS = [
  ['NASA Missions', 'https://www.nasa.gov/missions/'],
  ['Artemis Moon to Mars', 'https://www.nasa.gov/humans-in-space/artemis/'],
  ['International Space Station', 'https://www.nasa.gov/international-space-station/'],
  ['NASA Science', 'https://science.nasa.gov/'],
  ['NASA Image and Video Library', 'https://images.nasa.gov/'],
  ['NASA Eyes 3D Explorer', 'https://science.nasa.gov/eyes/'],
  ['JPL Solar System Dynamics', 'https://ssd.jpl.nasa.gov/'],
  ['NASA Earthdata', 'https://www.earthdata.nasa.gov/'],
  ['NASA Exoplanet Archive', 'https://exoplanetarchive.ipac.caltech.edu/'],
  ['NASA Astrobiology', 'https://astrobiology.nasa.gov/'],
  ['NASA Space Weather', 'https://science.nasa.gov/heliophysics/space-weather/'],
]
const SPACEX_LINKS = [
  ['SpaceX Launches', 'https://www.spacex.com/launches/'],
  ['SpaceX Starship', 'https://www.spacex.com/vehicles/starship/'],
  ['SpaceX Falcon 9', 'https://www.spacex.com/vehicles/falcon-9/'],
  ['SpaceX Falcon Heavy', 'https://www.spacex.com/vehicles/falcon-heavy/'],
  ['Dragon spacecraft', 'https://www.spacex.com/vehicles/dragon/'],
  ['Starlink', 'https://www.starlink.com/'],
  ['Human Spaceflight', 'https://www.spacex.com/human-spaceflight/'],
]

export function SpaceAgencyHub() {
  const [apod, setApod] = useState<Apod | null>(null)
  const [neos, setNeos] = useState<Neo[]>([])
  const [events, setEvents] = useState<EventItem[]>([])
  const [cmes, setCmes] = useState<Cme[]>([])
  const [launches, setLaunches] = useState<Array<{ name: string; date_utc?: string; success?: boolean | null; details?: string | null; links?: { webcast?: string | null } }>>([])
  const [busy, setBusy] = useState(true)
  const [messages, setMessages] = useState<string[]>([])

  useEffect(() => {
    let active = true
    const today = new Date()
    const date = (d: Date) => d.toISOString().slice(0, 10)
    const start = new Date(today.getTime() - 6 * 86400000)
    const from = date(start)
    const to = date(today)
    const failures: string[] = []
    const load = async <T,>(url: string, label: string, init?: RequestInit): Promise<T | null> => {
      try {
        const response = await fetch(url, init)
        if (!response.ok) throw new Error(String(response.status))
        return await response.json() as T
      } catch {
        failures.push(label)
        return null
      }
    }
    Promise.all([
      load<Apod[] | Apod>('https://science.nasa.gov/wp-json/wp/v2/apod-basic?per_page=1', 'NASA Astronomy Picture of the Day'),
      load<{ near_earth_objects?: Record<string, Neo[]> }>(`https://api.nasa.gov/neo/rest/v1/feed?start_date=${from}&end_date=${to}&api_key=${NASA_KEY}`, 'NASA near-Earth asteroid feed'),
      load<{ events?: EventItem[] }>('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=8', 'NASA Earth Observatory events'),
      load<Cme[]>(`https://api.nasa.gov/DONKI/CME?startDate=${from}&endDate=${to}&api_key=${NASA_KEY}`, 'NASA space-weather CME feed'),
      load<Array<{ name: string; date_utc?: string; success?: boolean | null; details?: string | null; links?: { webcast?: string | null } }>>('https://api.spacexdata.com/v4/launches/query', 'SpaceX historical launch data', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: {}, options: { limit: 8, sort: { date_utc: 'desc' } } }) }),
    ]).then(([picture, neoData, earthData, cmeData, launchData]) => {
      if (!active) return
      const pic = Array.isArray(picture) ? picture[0] : picture
      setApod(pic ?? null)
      setNeos(Object.values(neoData?.near_earth_objects ?? {}).flat().slice(0, 12))
      setEvents(earthData?.events ?? [])
      setCmes((cmeData ?? []).slice(0, 6))
      setLaunches(launchData ?? [])
      setMessages(failures)
    }).finally(() => { if (active) setBusy(false) })
    return () => { active = false }
  }, [])

  const allLinks = (items: string[][]) => items.map(([label, url]) => <a key={url} href={url} target="_blank" rel="noreferrer">{label}</a>)
  return (
    <section className="panel stack">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
        <div><h3 style={{ margin: 0 }}>NASA + SpaceX Mission & Science Center</h3><p className="muted" style={{ margin: '4px 0 0' }}>Live public feeds, mission archives, spacecraft, science and exploration resources.</p></div>
        <span className="pill">PUBLIC DATA FEEDS</span>
      </div>
      {busy && <p className="muted">Connecting to public space-science feeds…</p>}
      {messages.length > 0 && <p className="muted">Some live feeds did not respond: {messages.join(', ')}. Official source links remain available below.</p>}
      {apod && <article className="card stack">
        <strong>NASA Astronomy Picture of the Day · {apod.date ?? 'Latest'}</strong>
        <h4 style={{ margin: 0 }}>{apod.title}</h4>
        {(apod.url || apod.image_url) && (apod.media_type === 'image' || !apod.media_type) && <img src={apod.url ?? apod.image_url} alt={apod.title ?? 'NASA astronomy image'} loading="lazy" style={{ width: '100%', maxHeight: 300, objectFit: 'contain', borderRadius: 10 }} />}
        <p style={{ margin: 0 }}>{apod.explanation}</p>
        <a href="https://science.nasa.gov/skywatching/night-sky-network/" target="_blank" rel="noreferrer">Explore NASA skywatching</a>
      </article>}
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 }}>
        <article className="card stack"><strong>Near-Earth asteroids · last 7 days</strong><strong style={{ fontSize: 28 }}>{neos.length}</strong><span className="muted">Objects returned in the current feed sample</span>{neos.slice(0, 5).map((item) => <div key={item.id} className="row" style={{ justifyContent: 'space-between' }}><span>{item.name}</span><span className="muted">{item.is_potentially_hazardous_asteroid ? 'Potentially hazardous' : 'Tracked'}</span></div>)}<a href="https://cneos.jpl.nasa.gov/" target="_blank" rel="noreferrer">NASA/JPL CNEOS</a></article>
        <article className="card stack"><strong>Earth events · active feed</strong><strong style={{ fontSize: 28 }}>{events.length}</strong><span className="muted">Current event records returned</span>{events.slice(0, 5).map((item) => <div key={item.id}>{item.title}</div>)}<a href="https://eonet.gsfc.nasa.gov/" target="_blank" rel="noreferrer">NASA EONET</a></article>
        <article className="card stack"><strong>Solar activity · CMEs</strong><strong style={{ fontSize: 28 }}>{cmes.length}</strong><span className="muted">Coronal mass ejection records in the latest 7-day query</span>{cmes.slice(0, 5).map((item) => <div key={item.activityID}>{item.startTime ?? item.activityID}</div>)}<a href="https://kauai.ccmc.gsfc.nasa.gov/DONKI/" target="_blank" rel="noreferrer">NASA DONKI space weather</a></article>
      </div>
      <article className="card stack">
        <strong>SpaceX launch archive · community-maintained data</strong>
        <p className="muted" style={{ margin: 0 }}>Historical launch records are retrieved from the open r/SpaceX API. It is not an official SpaceX service and its repository was archived in 2026; use SpaceX’s own launch page for authoritative current schedules.</p>
        {launches.slice(0, 6).map((item, index) => <div key={item.name + index} className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}><span>{item.name}</span><span className="muted">{item.date_utc ? new Date(item.date_utc).toLocaleDateString() : 'Date unavailable'} · {item.success === true ? 'Success' : item.success === false ? 'Unsuccessful' : 'Status unknown'}</span></div>)}
        <a href="https://www.spacex.com/launches/" target="_blank" rel="noreferrer">Official SpaceX launch schedule and mission pages</a>
      </article>
      <div className="card stack"><strong>NASA exploration, science and data</strong><div className="row" style={{ flexWrap: 'wrap', gap: 12 }}>{allLinks(NASA_LINKS)}</div></div>
      <div className="card stack"><strong>SpaceX vehicles, missions and services</strong><div className="row" style={{ flexWrap: 'wrap', gap: 12 }}>{allLinks(SPACEX_LINKS)}</div></div>
      <p className="muted">NASA and SpaceX are independent organizations. This educational hub links their public information and selected public data feeds; it is not affiliated with or endorsed by either organization. Feed availability, update cadence, licensing, and attribution requirements vary by source.</p>
    </section>
  )
}

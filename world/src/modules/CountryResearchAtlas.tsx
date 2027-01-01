import { useEffect, useMemo, useState } from 'react'

type WBRow = {
  id: string
  iso2Code: string
  name: string
  capitalCity?: string
  region?: { id?: string; value?: string }
  incomeLevel?: { id?: string; value?: string }
  longitude?: string
  latitude?: string
}
type Metric = { date: string; value: number | null }
type CountryDetail = { row: WBRow; metrics: Record<string, Metric[]> }
const INDICATORS = [
  { id: 'SP.POP.TOTL', label: 'Population', unit: 'people', format: (n:number) => Math.round(n).toLocaleString() },
  { id: 'NY.GDP.PCAP.CD', label: 'GDP per capita', unit: 'current US dollars', format: (n:number) => '$' + Math.round(n).toLocaleString() },
  { id: 'EG.ELC.ACCS.ZS', label: 'Access to electricity', unit: 'percent of population', format: (n:number) => n.toFixed(1) + '%' },
  { id: 'IT.NET.USER.ZS', label: 'Internet use', unit: 'percent of population', format: (n:number) => n.toFixed(1) + '%' },
  { id: 'EG.FEC.RNEW.ZS', label: 'Renewable energy consumption', unit: 'percent of total final energy', format: (n:number) => n.toFixed(1) + '%' },
  { id: 'EN.ATM.CO2E.PC', label: 'CO₂ emissions per capita', unit: 'metric tons per person', format: (n:number) => n.toFixed(2) + ' t' },
]
const SOURCES = [
  { label: 'World Bank country metadata', url: 'https://datahelpdesk.worldbank.org/knowledgebase/articles/898590-country-api-queries' },
  { label: 'World Bank development indicators', url: 'https://data.worldbank.org/indicator' },
  { label: 'United Nations member states', url: 'https://research.un.org/en/unmembers/' },
  { label: 'UN World Population Prospects', url: 'https://population.un.org/wpp/' },
]
function latestMetric(items: Metric[] = []) {
  return [...items].filter((item) => item.value !== null).sort((a,b) => Number(b.date)-Number(a.date))[0]
}

export function CountryResearchAtlas() {
  const [countries, setCountries] = useState<WBRow[]>([])
  const [query, setQuery] = useState('')
  const [region, setRegion] = useState('All regions')
  const [selectedCode, setSelectedCode] = useState('')
  const [detail, setDetail] = useState<CountryDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetch('https://api.worldbank.org/v2/country?format=json&per_page=400')
      .then((response) => { if (!response.ok) throw new Error('Country catalogue request failed'); return response.json() })
      .then((payload) => {
        const rows = (Array.isArray(payload?.[1]) ? payload[1] : []) as WBRow[]
        const usable = rows.filter((item) => item.id && item.region?.id && item.region.id !== 'NA')
          .sort((a,b) => a.name.localeCompare(b.name))
        if (active) {
          setCountries(usable)
          setSelectedCode((current) => current || usable.find((item) => item.id === 'USA')?.id || usable[0]?.id || '')
          setError('')
        }
      })
      .catch(() => { if (active) setError('Live country catalogue is temporarily unavailable. Check your connection and retry.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!selectedCode) return
    let active = true
    const row = countries.find((item) => item.id === selectedCode)
    if (!row) return
    setDetailLoading(true)
    Promise.all(INDICATORS.map(async (indicator) => {
      const response = await fetch(`https://api.worldbank.org/v2/country/${selectedCode}/indicator/${indicator.id}?format=json&per_page=10&date=2018:2026`)
      if (!response.ok) throw new Error('Indicator request failed')
      const payload = await response.json()
      const metrics = (Array.isArray(payload?.[1]) ? payload[1] : []).map((item: {date:string;value:number|null}) => ({ date:item.date, value:item.value }))
      return [indicator.id, metrics] as const
    })).then((entries) => {
      if (active) setDetail({ row, metrics: Object.fromEntries(entries) })
    }).catch(() => { if (active) setDetail({ row, metrics: {} }) })
      .finally(() => { if (active) setDetailLoading(false) })
    return () => { active = false }
  }, [selectedCode, countries])

  const regions = useMemo(() => ['All regions', ...Array.from(new Set(countries.map((item) => item.region?.value || 'Other'))).sort()], [countries])
  const filtered = useMemo(() => countries.filter((item) =>
    (region === 'All regions' || item.region?.value === region) &&
    item.name.toLowerCase().includes(query.trim().toLowerCase())
  ), [countries, query, region])

  return (
    <section className="panel stack country-atlas" aria-labelledby="country-atlas-title">
      <div className="country-atlas-heading">
        <div><div className="eyebrow">GLOBAL RESEARCH NETWORK</div><h2 id="country-atlas-title">Country Research Atlas</h2><p className="muted">Explore country and economy profiles using internationally comparable public datasets.</p></div>
        <div className="country-count"><strong>{countries.length || '—'}</strong><span>country & economy profiles</span></div>
      </div>
      <div className="country-atlas-controls">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search any country or economy…" aria-label="Search country profiles" />
        <select value={region} onChange={(event) => setRegion(event.target.value)} aria-label="Filter by region">{regions.map((item) => <option key={item}>{item}</option>)}</select>
      </div>
      {loading && <p className="muted">Loading the international country catalogue…</p>}
      {error && <p className="country-atlas-error" role="alert">{error}</p>}
      <div className="country-atlas-layout">
        <div className="country-atlas-list" aria-label="Country profiles">
          {filtered.map((item) => <button key={item.id} className={selectedCode === item.id ? 'selected' : ''} onClick={() => setSelectedCode(item.id)}>
            <span><strong>{item.name}</strong><small>{item.region?.value || 'Region not classified'}</small></span><span>›</span>
          </button>)}
          {!loading && filtered.length === 0 && <p className="muted">No matching profiles.</p>}
        </div>
        <div className="country-atlas-detail">
          {detail && detail.row.id === selectedCode ? <>
            <div className="eyebrow">COUNTRY / ECONOMY PROFILE</div>
            <h3>{detail.row.name}</h3>
            <div className="country-meta">
              <span>Region: {detail.row.region?.value || 'Not reported'}</span>
              <span>Income group: {detail.row.incomeLevel?.value || 'Not classified'}</span>
              <span>Capital: {detail.row.capitalCity || 'Not reported'}</span>
              {detail.row.latitude && detail.row.longitude && <span>Reference coordinates: {Number(detail.row.latitude).toFixed(2)}, {Number(detail.row.longitude).toFixed(2)}</span>}
            </div>
            <div className="country-indicators">
              {INDICATORS.map((indicator) => {
                const latest = latestMetric(detail.metrics[indicator.id])
                return <article key={indicator.id}><span>{indicator.label}</span><strong>{latest?.value === undefined || latest?.value === null ? 'No recent value' : indicator.format(latest.value)}</strong><small>{latest ? `Reference year: ${latest.date}` : indicator.unit}</small></article>
              })}
            </div>
            {detailLoading && <p className="muted">Refreshing indicators…</p>}
            <p className="country-disclaimer">Indicators show the latest value returned by the source within the requested year range. Reporting years differ by indicator and country. Missing data is not interpreted as zero. GDP per capita is nominal/current US dollars, not purchasing-power parity.</p>
          </> : <p className="muted">Select a country to load its research profile.</p>}
        </div>
      </div>
      <div className="country-source-list"><strong>Research sources</strong>{SOURCES.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.label} ↗</a>)}</div>
      <p className="country-disclaimer">Coverage follows the World Bank country/economy catalogue and includes territories and economies as well as sovereign states. It is not a list of sovereign countries only. Antarctica is a separate research region, not a country. Political status and recognition questions are not inferred from the catalogue.</p>
      <style>{`
        .country-atlas { border:1px solid rgba(72,169,255,.42); background:linear-gradient(145deg,rgba(7,25,44,.98),rgba(3,10,20,.98)); }
        .country-atlas-heading { display:flex; justify-content:space-between; align-items:center; gap:1rem; flex-wrap:wrap; }
        .country-atlas .eyebrow { color:#7dd3fc; font-size:.68rem; letter-spacing:.2em; font-weight:800; }
        .country-atlas h2 { margin:.25rem 0; }
        .country-count { display:grid; text-align:right; color:#a8c9e8; font-size:.72rem; }
        .country-count strong { color:#8bd5ff; font-size:1.7rem; }
        .country-atlas-controls { display:grid; grid-template-columns:minmax(0,2fr) minmax(180px,1fr); gap:.6rem; }
        .country-atlas-controls input,.country-atlas-controls select { min-width:0; width:100%; padding:.75rem; border:1px solid #315675; border-radius:9px; background:#07192b; color:#f2f8ff; }
        .country-atlas-layout { display:grid; grid-template-columns:minmax(190px,.72fr) minmax(0,1.6fr); gap:.8rem; min-height:430px; }
        .country-atlas-list { max-height:560px; overflow:auto; border:1px solid #1c3d59; border-radius:10px; background:#041321; }
        .country-atlas-list button { width:100%; display:flex; justify-content:space-between; align-items:center; gap:.5rem; padding:.65rem .75rem; border:0; border-bottom:1px solid #153149; background:transparent; color:#e5f3ff; text-align:left; }
        .country-atlas-list button.selected { background:#103858; box-shadow:inset 3px 0 #45b6ff; }
        .country-atlas-list small { display:block; margin-top:.2rem; color:#88a9c5; font-size:.68rem; }
        .country-atlas-detail { min-width:0; padding:1rem; border:1px solid #1c3d59; border-radius:10px; background:rgba(4,17,31,.72); }
        .country-atlas-detail h3 { margin:.25rem 0 .6rem; font-size:1.45rem; }
        .country-meta { display:flex; flex-wrap:wrap; gap:.4rem; margin-bottom:1rem; }
        .country-meta span { padding:.35rem .5rem; border:1px solid #254966; border-radius:7px; color:#b8d6ed; font-size:.72rem; }
        .country-indicators { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.55rem; }
        .country-indicators article { display:grid; gap:.25rem; padding:.7rem; border:1px solid #21435e; border-radius:9px; background:#081d30; }
        .country-indicators article span { color:#9fbad1; font-size:.73rem; }
        .country-indicators article strong { color:#e8f6ff; font-size:1.1rem; }
        .country-indicators article small { color:#7897b2; font-size:.66rem; }
        .country-disclaimer { color:#8fa9c0; font-size:.7rem; line-height:1.5; }
        .country-source-list { display:flex; flex-wrap:wrap; gap:.7rem; align-items:center; font-size:.75rem; }
        .country-source-list a { color:#8bd5ff; text-decoration:underline; }
        .country-atlas-error { color:#ffd2b4; }
        @media(max-width:720px) { .country-atlas-layout { grid-template-columns:1fr; } .country-atlas-list { max-height:260px; } .country-atlas-controls { grid-template-columns:1fr; } }
      `}</style>
    </section>
  )
}

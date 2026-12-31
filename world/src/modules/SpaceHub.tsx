import { useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import { ASTRO_LIBRARY, ORBIT_CARDS, SPACE_TAB_NOTE, travelCompare } from '../lib/spaceLab'
import { pickSection } from '../lib/sectionJump'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'
import { SolarSystem3D } from './SolarSystem3D'
import { SpaceportSync } from './SpaceportSync'
import { AtmospherePanel } from './AtmospherePanel'
import { StationPanel } from './StationPanel'

type Tab = 'view' | 'travel' | 'orbits' | 'library'

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Space', author: 'User', pinned: false, sourceRef: 'space' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function teach(question: string, answer: string): string {
  const keyword = question.toLowerCase().replace(/[?]/g, '').slice(0, 80)
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(keyword), answer, category: 'General' as const, source: 'Space', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === draft.title)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  recordEvent('Space', 'Space', `Saved local Q&A: ${draft.title}`)
  return `Saved “${draft.title}” to local Chat memory.`
}

function openWorld(target: 'globe' | 'space') {
  localStorage.setItem('fl-world-open', JSON.stringify(target))
  window.location.hash = '#/world'
}

export function SpaceHub() {
  const [tab, setTab] = useState<Tab>(() => pickSection(['view', 'travel', 'orbits', 'library'] as const, 'view'))
  const [mass, setMass] = useState('70')
  const [speed, setSpeed] = useState('20')
  const [orbit, setOrbit] = useState(ORBIT_CARDS[0].id)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const travel = travelCompare(Number(mass), Number(speed))
  const selected = ORBIT_CARDS.find((card) => card.id === orbit) ?? ORBIT_CARDS[0]
  const cards = ASTRO_LIBRARY.filter((card) => `${card.title} ${card.body} ${card.category} ${card.stance}`.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <div className="stack">
      <div className="banner warn"><strong>{SPACE_TAB_NOTE}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. Space View shares the same local world save as AI World.</p>
      <SpaceportSync place="Space" />
      <AtmospherePanel />
      <StationPanel />
      <div className="row">
        {([
          ['view', 'Shared Space View'],
          ['travel', 'Travel calculator'],
          ['orbits', 'Orbits'],
          ['library', 'Library'],
        ] as const).map(([id, label]) => (
          <button key={id} className={`tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/rockets' }}>Open Rockets & Boosters</button>
        <button className="ghost" onClick={() => openWorld('globe')}>Open Earth Globe</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/notes' }}>Open AI Log & Notes</button>
      </div>

      {tab === 'view' && (
        <div className="stack">
          <SolarSystem3D />
          <div className="row">
            <button className="ghost" onClick={() => { window.location.hash = '#/world' }}>Return to AI World · Earth</button>
          </div>
        </div>
      )}

      {tab === 'travel' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Gravity, Weight & Interplanetary Travel Time</h2>
          <p className="muted">Approximate educational distances from Earth. Cruise speed is a straight-line sketch, not a mission plan.</p>
          <div className="row">
            <label className="field">Sample mass kg<input value={mass} onChange={(event) => setMass(event.target.value)} /></label>
            <label className="field">Cruise speed km/s<input value={speed} onChange={(event) => setSpeed(event.target.value)} /></label>
          </div>
          {'error' in travel ? <p>{travel.error}</p> : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Body</th><th>Weight N</th><th>Escape km/s</th><th>Distance km</th><th>Travel hours</th></tr></thead>
                <tbody>
                  {travel.rows.map((row) => (
                    <tr key={row.name}>
                      <td>{row.name}</td>
                      <td>{row.weightN.toFixed(1)}</td>
                      <td>{row.escapeKms}</td>
                      <td>{row.distanceKm.toLocaleString()}</td>
                      <td>{row.hours === null ? '—' : row.hours.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'orbits' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Orbits, Satellites & Lagrange Points</h2>
          <svg className="rocket-svg" viewBox="0 0 360 220" role="img" aria-label="Generic orbit diagram">
            <circle cx="180" cy="110" r="18" fill="#3d8fd1" />
            <circle cx="180" cy="110" r="42" fill="none" stroke={orbit === 'leo' ? '#3dd6c6' : '#8aa0b8'} onClick={() => setOrbit('leo')} />
            <circle cx="180" cy="110" r="68" fill="none" stroke={orbit === 'meo' ? '#3dd6c6' : '#8aa0b8'} onClick={() => setOrbit('meo')} />
            <circle cx="180" cy="110" r="92" fill="none" stroke={orbit === 'geo' ? '#3dd6c6' : '#8aa0b8'} onClick={() => setOrbit('geo')} />
            <ellipse cx="180" cy="110" rx="28" ry="100" fill="none" stroke={orbit === 'polar' ? '#3dd6c6' : '#f0b429'} onClick={() => setOrbit('polar')} />
            <circle cx="70" cy="110" r="6" fill={orbit === 'l1' ? '#3dd6c6' : '#f0b429'} onClick={() => setOrbit('l1')} />
            <circle cx="290" cy="110" r="6" fill={orbit === 'l2' ? '#3dd6c6' : '#f0b429'} onClick={() => setOrbit('l2')} />
            <circle cx="40" cy="40" r="6" fill={orbit === 'l3' ? '#3dd6c6' : '#f0b429'} onClick={() => setOrbit('l3')} />
            <circle cx="250" cy="40" r="6" fill={orbit === 'l4' ? '#3dd6c6' : '#f0b429'} onClick={() => setOrbit('l4')} />
            <circle cx="250" cy="180" r="6" fill={orbit === 'l5' ? '#3dd6c6' : '#f0b429'} onClick={() => setOrbit('l5')} />
          </svg>
          <div className="row">
            {ORBIT_CARDS.map((card) => (
              <button key={card.id} className={`chip ${orbit === card.id ? 'active' : ''}`} onClick={() => setOrbit(card.id)}>{card.title}</button>
            ))}
          </div>
          <article className="card stack">
            <strong>{selected.title}</strong>
            <p style={{ margin: 0 }}>{selected.body}</p>
          </article>
        </section>
      )}

      {tab === 'library' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Astronomy & Cosmology Reference Library</h2>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search astronomy cards" />
          {cards.map((card) => (
            <article className="card stack" key={card.id}>
              <strong>{card.title}</strong>
              <span className="evidence-badge">{card.stance}</span>
              <span className="muted">{card.category}</span>
              <p style={{ margin: 0 }}>{card.body}</p>
              <div className="row">
                <button className="ghost" onClick={() => speakAloud(`${card.title}. ${card.body}`, loadVoicePrefs())}>Read Aloud</button>
                <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
                <button className="ghost" onClick={() => setStatus(note(card.title, card.body))}>Save to AI Notes</button>
                <button className="ghost" onClick={() => setStatus(teach(card.question, card.answer))}>Add Q&A to Teach GantryVane</button>
              </div>
            </article>
          ))}
        </section>
      )}
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

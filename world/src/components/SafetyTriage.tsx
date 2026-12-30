import { useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { loadJson, saveJson, uid } from '../lib/storage'
import {
  DEMO_ANOMALIES,
  INCIDENT_CATEGORIES,
  LIMITATION_NOTES,
  PRESERVE_ITEMS,
  SAFETY_BANNER,
  SAMPLE_PHISHING,
  analyzeScamText,
  exportIncidentsJson,
  exportIncidentsMarkdown,
  incidentProblem,
  type IncidentCategory,
  type IncidentEntry,
  type ScamResult,
} from '../lib/triage'

const LOG_KEY = 'fl-incident-log'
const CHECK_KEY = 'fl-incident-preserve'
const TRIAGE_KEY = 'fl-anomaly-triage'

function download(filename: string, text: string, type: string) {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function SafetyTriage() {
  const [text, setText] = useState('')
  const [result, setResult] = useState<ScamResult | null>(null)
  const [decisions, setDecisions] = useState<Record<string, string>>(() => loadJson(TRIAGE_KEY, {}))
  const [entries, setEntries] = useState<IncidentEntry[]>(() => loadJson(LOG_KEY, []))
  const [draft, setDraft] = useState({ at: '', category: 'Scam/Phishing' as IncidentCategory, notes: '' })
  const [checks, setChecks] = useState<Record<string, boolean>>(() => loadJson(CHECK_KEY, {}))
  const [confirmClear, setConfirmClear] = useState(false)
  const [status, setStatus] = useState('')

  const persistEntries = (next: IncidentEntry[]) => {
    setEntries(next)
    saveJson(LOG_KEY, next)
  }

  return (
    <section className="panel stack" id="security-triage">
      <h2 style={{ margin: 0 }}>Incident, Scam & Anomaly Triage</h2>
      <div className="banner danger"><strong>{SAFETY_BANNER}</strong></div>
      <p className="muted">GantryVane is an independent prototype. It is not a police, government, or emergency service, and it uses no official seals or badges.</p>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/security?section=cameras' }}>Open Security Cameras</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/notes' }}>Open AI Log & Notes</button>
      </div>

      <h3 style={{ margin: 0 }}>Digital Scam, Phishing & Fraud Text Checker</h3>
      <p>Local heuristic only. Do not paste passwords, SSNs, card numbers, or 2FA codes. The text stays in this browser and is not uploaded.</p>
      <textarea value={text} onChange={(event) => setText(event.target.value)} placeholder="Paste suspicious email, SMS, or DM text" />
      <div className="row">
        <button className="ghost" onClick={() => setText(SAMPLE_PHISHING)}>Load sample phishing text</button>
        <button className="primary" onClick={() => {
          const next = analyzeScamText(text)
          setResult(next)
          setStatus(next.blocked || 'Checked local indicators only.')
        }}>Check indicators</button>
      </div>
      {result && !result.blocked && (
        <div className="card stack">
          <strong>Risk Signal Level: {result.level}</strong>
          <p>Indicators only, not proof. This count does not decide whether a message is a crime or what someone intended.</p>
          <p>Matched cues: {result.cues.length ? result.cues.map((item) => `${item.group}: ${item.cue}`).join(' · ') : 'None of the listed cues matched.'}</p>
          <p>Safe next steps: do not click or reply. Call the organization using a number from its official published site, card, or statement. If a password may be compromised, change it from a clean device. Report fraud through official consumer-protection channels.</p>
        </div>
      )}

      <h3 style={{ margin: 0 }}>Simulated Camera/Sensor Anomaly Triage Queue</h3>
      <p className="muted">Demo / Sample only. No facial recognition, suspect labels, or crime verdicts.</p>
      {DEMO_ANOMALIES.map((item) => (
        <article className="card stack" key={item.id}>
          <strong>{item.title}</strong>
          <span className="evidence-badge">Demo / Sample · {item.camera}</span>
          <p>{item.detail}</p>
          <p><strong>Prompt for Human Review — Not Proof of a Crime</strong></p>
          <div className="row">
            {(['False Alarm', 'Saved Note', 'Needs Human Follow-Up'] as const).map((choice) => (
              <button key={choice} className="ghost" onClick={() => {
                const next = { ...decisions, [item.id]: choice }
                setDecisions(next)
                saveJson(TRIAGE_KEY, next)
                recordEvent('Notes', 'Safety Triage', `Demo anomaly ${item.title}: ${choice}. Not proof of a crime.`)
                setStatus(`Logged ${choice} for ${item.title}.`)
              }}>{choice}</button>
            ))}
          </div>
          {decisions[item.id] && <p className="muted">Local decision: {decisions[item.id]}</p>}
        </article>
      ))}

      <h3 style={{ margin: 0 }}>Personal Incident Log</h3>
      <p>Factual observations only. Do not store accusations, faces, SSNs, or street addresses.</p>
      <div className="row">
        <input type="datetime-local" value={draft.at} onChange={(event) => setDraft({ ...draft, at: event.target.value })} />
        <select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value as IncidentCategory })}>
          {INCIDENT_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>
      <textarea value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} placeholder="What you observed, without names, addresses, or accusations" />
      <button className="ghost" onClick={() => {
        const problem = incidentProblem(draft)
        if (problem) { setStatus(problem); return }
        persistEntries([{ id: uid('inc'), at: draft.at, category: draft.category, notes: draft.notes.trim() }, ...entries].slice(0, 40))
        setDraft({ at: '', category: 'Scam/Phishing', notes: '' })
        setStatus('Saved a local incident note.')
      }}>Save incident note</button>
      {entries.map((entry) => (
        <article className="card" key={entry.id}>{entry.at} · {entry.category} · {entry.notes}</article>
      ))}
      <div className="row">
        <button className="ghost" onClick={() => download('gantryvane-incident-log.json', exportIncidentsJson(entries), 'application/json')}>Export JSON</button>
        <button className="ghost" onClick={() => download('gantryvane-incident-log.md', exportIncidentsMarkdown(entries), 'text/markdown')}>Export Markdown</button>
        <button className="ghost" onClick={() => {
          const body = entries.map((entry) => `${entry.at} · ${entry.category} · ${entry.notes}`).join('\n') || 'No incident notes yet.'
          const saved = saveNote({ title: 'Incident log', body: body.slice(0, 2000), category: 'Ideas', author: 'User', pinned: false, sourceRef: 'security-triage' })
          setStatus(typeof saved === 'string' ? saved : 'Saved to AI Notes.')
        }}>Save to AI Notes</button>
        {!confirmClear
          ? <button className="ghost" onClick={() => setConfirmClear(true)}>Clear incident log</button>
          : <button className="ghost" onClick={() => { persistEntries([]); setConfirmClear(false); setStatus('Incident log cleared.') }}>Confirm clear incident log</button>}
      </div>

      <h3 style={{ margin: 0 }}>Safety & Evidence-Preservation Checklist</h3>
      {PRESERVE_ITEMS.map((item) => (
        <label className="check-row" key={item}>
          <input type="checkbox" checked={Boolean(checks[item])} onChange={() => {
            const next = { ...checks, [item]: !checks[item] }
            setChecks(next)
            saveJson(CHECK_KEY, next)
          }} />
          {item}
        </label>
      ))}

      <div className="card stack">
        <strong>AI Limitations & Responsible Safety</strong>
        {LIMITATION_NOTES.map((item) => <p key={item} style={{ margin: 0 }}>{item}</p>)}
      </div>
      {status && <p className="muted">{status}</p>}
    </section>
  )
}

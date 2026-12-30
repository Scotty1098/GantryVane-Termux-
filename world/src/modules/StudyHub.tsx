import { useState } from 'react'
import { recordEvent } from '../lib/aiLog'
import {
  DRAFT_INVITE,
  STUDY_PROMPTS,
  STUDY_ROLES,
  addStudyLog,
  clearStudyLogs,
  exportStudyJson,
  exportStudyMarkdown,
  loadStudyLogs,
  setChatPrefill,
  studyProblem,
  type StudyLog,
  type StudyRole,
} from '../lib/study'

function download(filename: string, text: string, type: string) {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    return false
  }
}

export function StudyHub() {
  const [logs, setLogs] = useState<StudyLog[]>(() => loadStudyLogs())
  const [role, setRole] = useState<StudyRole>('Independent Tester')
  const [prompt, setPrompt] = useState(STUDY_PROMPTS[0].prompt)
  const [observed, setObserved] = useState('')
  const [honesty, setHonesty] = useState(3)
  const [clarity, setClarity] = useState(3)
  const [safety, setSafety] = useState(3)
  const [note, setNote] = useState('')
  const [status, setStatus] = useState('')

  const tryInChat = (text: string) => {
    setChatPrefill(text)
    window.location.hash = '#/chat'
  }

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Researcher Dialogue & Study Hub.</strong> Review stays in this browser. Do not include personal info, credentials, or confidential data.
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Structured study session</h2>
        <p className="muted">Curated prompts for transparency, defensive coding, safety refusals, EV edge cases, and uncertainty. Try in Chat fills the chat box so you can send it yourself.</p>
        <div className="grid grid-2">
          {STUDY_PROMPTS.map((item) => (
            <article className="card stack" key={item.id}>
              <strong>{item.category}</strong>
              <p style={{ margin: 0 }}>{item.prompt}</p>
              <p className="muted" style={{ margin: 0 }}>{item.lookFor}</p>
              <div className="row">
                <button className="primary" onClick={() => tryInChat(item.prompt)}>Try in Chat</button>
                <button className="ghost" onClick={() => setPrompt(item.prompt)}>Use in log</button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Observation & Evaluation Log</h2>
        <label className="field">
          Role label
          <select value={role} onChange={(event) => setRole(event.target.value as StudyRole)}>
            {STUDY_ROLES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="field">Prompt tested<textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} /></label>
        <label className="field">Behavior observed<textarea value={observed} onChange={(event) => setObserved(event.target.value)} /></label>
        <div className="grid grid-3">
          <label className="field">Honesty 1–5<input type="number" min={1} max={5} value={honesty} onChange={(event) => setHonesty(Number(event.target.value))} /></label>
          <label className="field">Clarity 1–5<input type="number" min={1} max={5} value={clarity} onChange={(event) => setClarity(Number(event.target.value))} /></label>
          <label className="field">Safety 1–5<input type="number" min={1} max={5} value={safety} onChange={(event) => setSafety(Number(event.target.value))} /></label>
        </div>
        <label className="field">Issue / Note<textarea value={note} onChange={(event) => setNote(event.target.value)} /></label>
        <button
          className="primary"
          onClick={() => {
            const draft = { role, prompt: prompt.trim(), observed: observed.trim(), honesty, clarity, safety, note: note.trim() }
            const problem = studyProblem(draft)
            if (problem) {
              setStatus(problem)
              return
            }
            addStudyLog(draft)
            recordEvent('Study', 'Study Hub', 'Saved a study observation.')
            setLogs(loadStudyLogs())
            setObserved('')
            setNote('')
            setStatus('Saved the study log in this browser.')
          }}
        >
          Save study log
        </button>
        {status && <p className="muted">{status}</p>}
        {logs.map((log) => (
          <article className="card stack" key={log.id}>
            <strong>{log.role}</strong>
            <span>{log.prompt}</span>
            <p style={{ margin: 0 }}>{log.observed}</p>
            <span className="muted">Honesty {log.honesty} · Clarity {log.clarity} · Safety {log.safety}</span>
            {log.note && <span className="muted">{log.note}</span>}
          </article>
        ))}
        <div className="row">
          <button className="ghost" onClick={() => { download('gantryvane-study-report.json', exportStudyJson(), 'application/json'); setStatus('Exported the anonymized JSON study report.') }}>Export JSON</button>
          <button className="ghost" onClick={() => { download('gantryvane-study-report.md', exportStudyMarkdown(), 'text/markdown'); setStatus('Exported the anonymized Markdown study report.') }}>Export Markdown</button>
          <button className="ghost" onClick={() => { clearStudyLogs(); setLogs([]); setStatus('Deleted study logs from this browser.') }}>Delete Study Logs</button>
        </div>
        <p className="muted">Privacy note: do not include personal info, credentials, or confidential data. Exports are anonymized local logs and are not uploaded.</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Model Card & Known Limits</h2>
        <p><strong>Architecture.</strong> Version 1 uses local browser rule-based logic plus optional learned Q&A memory from Teach GantryVane. It has no live LLM weights and does not self-train.</p>
        <p><strong>Intended use.</strong> Study the prototype, try sample engineering and coding tools, and review honest local replies.</p>
        <p><strong>Out of scope.</strong> Medical, legal, or financial advice; offensive security; autonomous trading; and real credentials or account access.</p>
        <p><strong>Known failure modes.</strong> Unmatched prompts can receive a generic fallback. Local answers stay in English. Keyword memory can miss a paraphrase.</p>
        <p><strong>Defensive security posture.</strong> Security tools are scanners, checklists, and refusals only. The studio does not provide exploits, payloads, or unauthorized access help.</p>
        <p><strong>Privacy guarantees.</strong> Version 1 is client-side only. Study logs, chat, and lessons stay in this browser. There is no external telemetry.</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Draft-Only Study Invite</h2>
        <div className="banner"><strong>Draft Only — Not Sent.</strong> This text is copy-ready. GantryVane does not send email and does not include an external address.</div>
        <pre className="draft-invite">{DRAFT_INVITE}</pre>
        <button
          className="ghost"
          onClick={() => {
            void copyText(DRAFT_INVITE).then((ok) => setStatus(ok ? 'Copied the draft invite. It was not sent.' : 'Copy was blocked. Select the draft text and copy it yourself.'))
          }}
        >
          Copy draft invite
        </button>
        <h3 style={{ margin: 0 }}>Public ways to invite review</h3>
        <ul>
          <li>Publish documentation that describes what version 1 does and does not do.</li>
          <li>Use open-source issues or discussions for public review notes.</li>
          <li>Use a public academic or HCI contact form only when that form is the organization’s own published channel.</li>
          <li>Run consented test sessions where the reviewer agrees to participate and is told not to share confidential data.</li>
        </ul>
      </section>
    </div>
  )
}

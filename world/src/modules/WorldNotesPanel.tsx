import { useEffect, useState } from 'react'
import { api } from '../lib/api'

type LiveNote = {
  id: string
  residentId: string
  residentName: string
  district: string
  kind: string
  body: string
  skills: string[]
  createdAt: string
}

export function WorldNotesPanel() {
  const [notes, setNotes] = useState<LiveNote[]>([])
  const [resident, setResident] = useState('')
  const [district, setDistrict] = useState('')
  const [status, setStatus] = useState('Loading public AI World Live Notes…')
  const [task, setTask] = useState('/job explain how the math engine checks Ohm\'s law')
  const [jobs, setJobs] = useState<{ id: string; status: string; progress: string; result: string; task: string }[]>([])

  async function loadNotes() {
    const params = new URLSearchParams()
    if (resident) params.set('resident', resident)
    if (district) params.set('district', district)
    params.set('limit', '20')
    const result = await api<{ notes: LiveNote[]; total: number }>('/api/world/live-notes?' + params.toString())
    if (!result.ok) {
      setStatus(result.error)
      return
    }
    setNotes(result.data.notes)
    setStatus('Public Live Notes · ' + result.data.total + ' entries. Private user data is scrubbed.')
  }

  async function loadJobs() {
    const result = await api<{ jobs: { id: string; status: string; progress: string; result: string; task: string }[] }>('/api/world/jobs')
    if (result.ok) setJobs(result.data.jobs)
  }

  useEffect(() => {
    void loadNotes()
    void loadJobs()
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
    const token = localStorage.getItem('gv_session_token') || ''
    const socket = new WebSocket(protocol + '://' + window.location.host + '/world-presence' + (token ? '?token=' + token : ''))
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(String(event.data))
      if (message.type === 'live-note' && message.note) {
        setNotes((current) => [message.note, ...current.filter((item) => item.id !== message.note.id)].slice(0, 20))
      }
      if (message.type === 'welcome' && Array.isArray(message.liveNotes) && !notes.length) {
        setNotes(message.liveNotes)
      }
    })
    return () => socket.close()
  }, [resident, district])

  async function submitJob() {
    const created = await api<{ job: { id: string } }>('/api/world/jobs', {
      method: 'POST',
      body: { task },
    })
    if (!created.ok) {
      setStatus(created.error)
      return
    }
    setStatus('Job queued.')
    for (let i = 0; i < 20; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 250))
      const job = await api<{ job: { status: string } }>('/api/world/jobs/' + created.data.job.id)
      if (job.ok && (job.data.job.status === 'done' || job.data.job.status === 'failed')) break
    }
    await loadJobs()
    await loadNotes()
  }

  async function speakJob() {
    const Speech = (window as Window & { webkitSpeechRecognition?: new () => { start: () => void; onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null } }).webkitSpeechRecognition
    if (!Speech) {
      setStatus('Voice input is not available in this browser. Type the job instead.')
      return
    }
    const recognition = new Speech()
    recognition.onresult = (event) => {
      const said = event.results[0][0].transcript
      setTask(said.startsWith('/job') ? said : '/job ' + said)
    }
    recognition.start()
  }

  async function saveJob(id: string) {
    const saved = await api('/api/world/jobs/' + id + '/save-note', { method: 'POST', body: {} })
    setStatus(saved.ok ? 'Saved the job result to your Notes.' : saved.error)
  }

  return (
    <section className="panel stack" id="world-notes">
      <h2 style={{ margin: 0 }}>World Notes</h2>
      <p className="muted">{status}</p>
      <div className="row">
        <input value={resident} onChange={(event) => setResident(event.target.value)} placeholder="Filter resident id" />
        <input value={district} onChange={(event) => setDistrict(event.target.value)} placeholder="Filter district" />
        <button className="ghost" onClick={() => void loadNotes()}>Refresh Live Notes</button>
      </div>
      {notes.map((note) => (
        <article className="card stack" key={note.id}>
          <strong>{note.residentName} · {note.district} · {note.kind}</strong>
          <span className="muted">{note.createdAt}</span>
          <p style={{ margin: 0 }}>{note.body}</p>
        </article>
      ))}
      <div className="stack">
        <strong>AI job commands</strong>
        <p className="muted">Use /job or plain language, typed or spoken. Jobs stay in your queue. Hardware actions still need the device bridge confirm.</p>
        <textarea value={task} onChange={(event) => setTask(event.target.value)} />
        <div className="row">
          <button className="primary" onClick={() => void submitJob()}>Queue job</button>
          <button className="ghost" onClick={() => void speakJob()}>Speak job</button>
        </div>
        {jobs.map((job) => (
          <article className="card stack" key={job.id}>
            <strong>{job.status}</strong>
            <span className="muted">{job.progress}</span>
            <p>{job.task}</p>
            {job.result && <p>{job.result}</p>}
            {job.status === 'done' && <button className="ghost" onClick={() => void saveJob(job.id)}>Save result to Notes</button>}
          </article>
        ))}
      </div>
    </section>
  )
}

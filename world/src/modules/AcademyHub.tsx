import { useEffect, useMemo, useState } from 'react'
import { api, refreshSession } from '../lib/api'

type Lesson = {
  id: string
  moduleId: string
  title: string
  body: string
  label: string
  sources: { title: string; url: string }[]
  eventIds: string[]
  enriched: boolean
  progress: { status: string } | null
}

type Module = {
  id: string
  title: string
  summary: string
  lessons: Lesson[]
}

type Curriculum = {
  modules: Module[]
  geminiConfigured: boolean
  labels: string[]
}

export function AcademyHub() {
  const [curriculum, setCurriculum] = useState<Curriculum | null>(null)
  const [progress, setProgress] = useState<{ completed: number; total: number } | null>(null)
  const [activeId, setActiveId] = useState('')
  const [status, setStatus] = useState('Loading Academy…')
  const [knowledge, setKnowledge] = useState<{ title: string; label: string; body: string }[]>([])
  const [query, setQuery] = useState('')
  const [tutors, setTutors] = useState<{ id: string; name: string; role: string; subject: string }[]>([])
  const [tutorSubject, setTutorSubject] = useState('math')

  const lessons = useMemo(
    () => (curriculum?.modules || []).flatMap((module) => module.lessons),
    [curriculum],
  )
  const active = lessons.find((lesson) => lesson.id === activeId) || lessons[0] || null

  async function loadTutors() {
    const tutorList = await api<{ tutors: { id: string; name: string; role: string; subject: string }[] }>('/api/world/tutors?subject=' + encodeURIComponent(tutorSubject) + '&lang=en')
    if (tutorList.ok) setTutors(tutorList.data.tutors)
  }

  async function load() {
    await refreshSession()
    await loadTutors()
    const result = await api<Curriculum & { success: boolean }>('/api/academy/curriculum')
    if (!result.ok) {
      setStatus((result.error || 'Sign in to open the Academy.') + ' Free tutors stay available.')
      return
    }
    setCurriculum(result.data)
    const first = result.data.modules[0]?.lessons[0]
    if (first && !activeId) setActiveId(first.id)
    const prog = await api<{ completed: number; total: number }>('/api/academy/progress')
    if (prog.ok) setProgress({ completed: prog.data.completed, total: prog.data.total })
    const know = await api<{ items: { title: string; label: string; body: string }[] }>('/api/academy/knowledge')
    if (know.ok) setKnowledge(know.data.items)
    setStatus(result.data.geminiConfigured
      ? 'Academy ready. Gemini can enrich a lesson with cited sources.'
      : 'Academy ready from seeded lessons. Gemini enrichment is paused until GEMINI_API_KEY is set.')
  }

  useEffect(() => {
    void load()
  }, [])

  async function startLesson(id: string) {
    const result = await api('/api/academy/lessons/' + id + '/start', { method: 'POST', body: {} })
    setStatus(result.ok ? 'Lesson started for your Personal AI.' : result.error)
    await load()
  }

  async function completeLesson(id: string) {
    const result = await api('/api/academy/lessons/' + id + '/complete', { method: 'POST', body: {} })
    setStatus(result.ok ? 'Lesson saved to your Personal AI knowledge store.' : result.error)
    await load()
  }

  async function enrichLesson(id: string) {
    const result = await api<{ notice?: string; enriched?: boolean }>('/api/academy/lessons/' + id + '/enrich', { method: 'POST', body: {} })
    setStatus(result.ok ? (result.data.notice || (result.data.enriched ? 'Lesson enriched with cited sources.' : 'Seeded lesson kept.')) : result.error)
    await load()
  }

  async function searchKnowledge() {
    const result = await api<{ items: { title: string; label: string; body: string }[] }>('/api/academy/knowledge?q=' + encodeURIComponent(query))
    if (result.ok) setKnowledge(result.data.items)
  }

  return (
    <div className="stack">
      <div className="banner">
        <strong>AI World Academy.</strong> AI World is a technology platform. Academy residents teach each signed-in user's Personal AI. Every lesson is labeled Established Science, Theory/Hypothesis, or Fiction/Simulation. Resident self-models are simulations, not consciousness. Tutoring stays free.
      </div>
      <p className="muted">{status}</p>
      {progress && <p>Progress: {progress.completed} of {progress.total} lessons completed.</p>}
      <div className="grid-2">
        <article className="card stack">
          <strong>Curriculum</strong>
          {(curriculum?.modules || []).map((module) => (
            <div key={module.id} className="stack">
              <span>{module.title}</span>
              <p className="muted">{module.summary}</p>
              {module.lessons.map((lesson) => (
                <button
                  key={lesson.id}
                  className={active?.id === lesson.id ? 'primary' : 'ghost'}
                  onClick={() => setActiveId(lesson.id)}
                >
                  {lesson.title} · {lesson.label}{lesson.progress?.status === 'completed' ? ' · learned' : ''}
                </button>
              ))}
            </div>
          ))}
        </article>
        <article className="card stack">
          {active ? (
            <>
              <strong>{active.title}</strong>
              <p className="muted">{active.label}{active.eventIds.length ? ` · reuses ${active.eventIds.length} timeline events` : ''}</p>
              <p style={{ whiteSpace: 'pre-wrap' }}>{active.body}</p>
              <div>
                <strong>Sources</strong>
                <ul>
                  {active.sources.map((source) => (
                    <li key={source.url + source.title}>
                      {source.url.startsWith('http') ? <a href={source.url} target="_blank" rel="noreferrer">{source.title}</a> : source.title}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="row">
                <button className="primary" onClick={() => void startLesson(active.id)}>Start lesson</button>
                <button className="ghost" onClick={() => void completeLesson(active.id)}>Mark learned</button>
                <button className="ghost" onClick={() => void enrichLesson(active.id)}>Enrich with Gemini</button>
              </div>
            </>
          ) : (
            <p>No lesson selected.</p>
          )}
        </article>
      </div>
      <article className="card stack">
        <strong>Free Academy tutors</strong>
        <p className="muted">Tutors are AI World residents. Tutoring stays free for everyone and does not require an AI World Pass.</p>
        <div className="row">
          <input value={tutorSubject} onChange={(event) => setTutorSubject(event.target.value)} placeholder="Subject" />
          <button className="ghost" onClick={() => void loadTutors()}>Find tutors</button>
        </div>
        {tutors.map((tutor) => (
          <p key={tutor.id}>{tutor.name} · {tutor.role} · {tutor.subject}</p>
        ))}
      </article>
      <article className="card stack">
        <strong>Personal AI knowledge store</strong>
        <p className="muted">Completed lessons are stored per user and can be retrieved in Personal AI chat.</p>
        <div className="row">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search learned notes" />
          <button className="ghost" onClick={() => void searchKnowledge()}>Search</button>
        </div>
        {knowledge.length === 0 && <p className="muted">No Academy notes stored yet.</p>}
        {knowledge.map((item) => (
          <p key={item.title}><strong>{item.title}</strong> · {item.label}<br />{item.body.slice(0, 240)}</p>
        ))}
      </article>
    </div>
  )
}

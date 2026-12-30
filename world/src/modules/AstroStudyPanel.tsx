import { useEffect, useState } from 'react'
import { ASTRO_STUDY_NOTE, ASTRO_TOPICS, saveAstroStudied } from '../lib/astroStudy'
import { recordEvent, saveNote } from '../lib/aiLog'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'

type Props = {
  studied: string[]
  onStudied: (next: string[]) => void
}

export function AstroStudyPanel({ studied, onStudied }: Props) {
  const [openId, setOpenId] = useState(ASTRO_TOPICS[0].id)
  const [auto, setAuto] = useState(false)
  const [paused, setPaused] = useState(false)
  const [status, setStatus] = useState('')
  const open = ASTRO_TOPICS.find((topic) => topic.id === openId) ?? ASTRO_TOPICS[0]
  const count = ASTRO_TOPICS.filter((topic) => studied.includes(topic.id)).length

  const mark = (id: string) => {
    if (studied.includes(id)) return
    const next = [...studied, id].slice(0, 7)
    saveAstroStudied(next)
    onStudied(next)
  }

  const studyNext = () => {
    mark(open.id)
    const index = ASTRO_TOPICS.findIndex((topic) => topic.id === open.id)
    const next = ASTRO_TOPICS[(index + 1) % ASTRO_TOPICS.length]
    setOpenId(next.id)
    recordEvent('Study', 'Astrobiology', `Studied ${open.title}.`)
    setStatus(`Opened ${next.title}.`)
  }

  useEffect(() => {
    if (!auto || paused) return
    const timer = window.setTimeout(() => {
      studyNext()
    }, 8000)
    return () => window.clearTimeout(timer)
  }, [auto, paused, openId, studied])

  const teach = () => {
    const keywords = parseKeywords(`${open.question}, ${open.title}`)
    const draft = {
      title: open.question,
      keywords,
      answer: open.answer,
      category: 'General' as const,
      source: 'Study Astrobiology with GantryVane',
      enabled: true,
    }
    const problem = learnedProblem(draft)
    if (problem) {
      setStatus(problem)
      return
    }
    const existing = loadLearned().find((entry) => entry.title === open.question)
    upsertLearned(existing ? { ...draft, id: existing.id } : draft)
    recordEvent('Study', 'Teach', `Saved local Q&A: ${open.question}`)
    setStatus(`Saved “${open.question}” to local Chat memory. This is not neural retraining.`)
  }

  return (
    <section className="stack">
      <h3 style={{ margin: 0 }}>Study Astrobiology with GantryVane</h3>
      <div className="banner warn"><strong>{ASTRO_STUDY_NOTE}</strong></div>
      <p>Topics Studied: {count} / 7</p>
      <div className="row">
        {ASTRO_TOPICS.map((topic) => (
          <button
            key={topic.id}
            className={`chip ${open.id === topic.id ? 'active' : ''}`}
            onClick={() => {
              setOpenId(topic.id)
              mark(topic.id)
            }}
          >
            {topic.title}
          </button>
        ))}
      </div>
      <article className="card stack">
        <strong>{open.title}</strong>
        <span className="evidence-badge">{open.badge}</span>
        <p style={{ margin: 0 }}>{open.body}</p>
        <div className="row">
          <button className="primary" onClick={studyNext}>Study Next Topic</button>
          {!auto ? (
            <button className="ghost" onClick={() => { setAuto(true); setPaused(false); setStatus('Auto-Study is on. Topics advance calmly every few seconds.') }}>Auto-Study</button>
          ) : (
            <>
              <button className="ghost" onClick={() => setPaused((value) => !value)}>{paused ? 'Resume Auto-Study' : 'Pause Auto-Study'}</button>
              <button className="ghost" onClick={() => { setAuto(false); setPaused(false); setStatus('Auto-Study stopped.') }}>Stop Auto-Study</button>
            </>
          )}
          <button className="ghost" onClick={() => {
            const saved = saveNote({
              title: `Astrobiology: ${open.title}`,
              body: `${open.badge}. ${open.body}\n\n${ASTRO_STUDY_NOTE}`.slice(0, 2000),
              category: 'Space',
              author: 'User',
              pinned: false,
              sourceRef: 'world',
            })
            mark(open.id)
            recordEvent('Study', 'Astrobiology', `Saved a study note for ${open.title}.`)
            setStatus(typeof saved === 'string' ? saved : 'Saved the study note to AI Notes.')
          }}>Save Study Note to AI Notes</button>
          <button className="ghost" onClick={teach}>Add Q&A to Teach GantryVane</button>
        </div>
        <p className="muted">Example Q&A: “{open.question}” → {open.answer}</p>
      </article>
      {status && <p className="muted">{status}</p>}
    </section>
  )
}

import { useMemo, useState } from 'react'
import { ACCESS_POLICY_BODY, ACCESS_POLICY_ENFORCEMENT, ACCESS_POLICY_LABEL } from '../lib/policy'
import {
  IDEA_STATUSES,
  createIdea,
  loadIdeas,
  loadRole,
  saveIdeas,
  saveRole,
  type IdeaStatus,
  type TeamIdea,
  type TeamRole,
} from '../lib/team'

export function TeamReview() {
  const [role, setRole] = useState<TeamRole>(() => loadRole())
  const [ideas, setIdeas] = useState<TeamIdea[]>(() => loadIdeas())
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [filter, setFilter] = useState<IdeaStatus | 'All'>('All')
  const [feedback, setFeedback] = useState<Record<string, string>>({})

  const persist = (next: TeamIdea[]) => {
    setIdeas(next)
    saveIdeas(next)
  }

  const visible = useMemo(
    () => ideas.filter((idea) => filter === 'All' || idea.status === filter),
    [ideas, filter],
  )

  return (
    <div className="stack">
      <div className="banner warn">
        Optional workspace for any team. Prototype role switcher only. Real SSO and role enforcement would happen on a production backend later. This page does not verify identity.
      </div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>{ACCESS_POLICY_LABEL}</h2>
        <p>{ACCESS_POLICY_BODY}</p>
        <p>{ACCESS_POLICY_ENFORCEMENT}</p>
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Workspace role</h2>
        <div className="row">
          <button
            className={`chip ${role === 'member' ? 'active' : ''}`}
            onClick={() => {
              setRole('member')
              saveRole('member')
            }}
          >
            Team Member
          </button>
          <button
            className={`chip ${role === 'manager' ? 'active' : ''}`}
            onClick={() => {
              setRole('manager')
              saveRole('manager')
            }}
          >
            Manager / Supervisor
          </button>
        </div>
        <p className="muted">
          Current prototype role: {role === 'manager' ? 'Manager / Supervisor' : 'Team Member'}.
        </p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Submit an idea or note</h2>
        <label className="field">Title<input value={title} onChange={(event) => setTitle(event.target.value)} /></label>
        <label className="field">Note<textarea value={body} onChange={(event) => setBody(event.target.value)} /></label>
        <button
          className="primary"
          onClick={() => {
            if (!title.trim() || !body.trim()) return
            persist([createIdea(title.trim(), body.trim()), ...ideas])
            setTitle('')
            setBody('')
          }}
        >
          Save idea locally
        </button>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Team Ideas & Review</h2>
        <div className="row">
          <button className={`chip ${filter === 'All' ? 'active' : ''}`} onClick={() => setFilter('All')}>All</button>
          {IDEA_STATUSES.map((status) => (
            <button key={status} className={`chip ${filter === status ? 'active' : ''}`} onClick={() => setFilter(status)}>
              {status}
            </button>
          ))}
        </div>
        {visible.length === 0 && <div className="card">No ideas in this filter yet.</div>}
        {visible.map((idea) => (
          <article className="card stack" key={idea.id}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <strong>{idea.title}</strong>
              <span className="muted">{idea.status}</span>
            </div>
            <p style={{ margin: 0 }}>{idea.body}</p>
            {idea.comments.map((comment) => (
              <p className="muted" key={comment.id}>Feedback: {comment.text}</p>
            ))}
            {role === 'manager' ? (
              <>
                <label className="field">
                  Status
                  <select
                    value={idea.status}
                    onChange={(event) => {
                      const status = event.target.value as IdeaStatus
                      persist(ideas.map((item) => (item.id === idea.id ? { ...item, status } : item)))
                    }}
                  >
                    {IDEA_STATUSES.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  Feedback
                  <input
                    value={feedback[idea.id] ?? ''}
                    onChange={(event) => setFeedback({ ...feedback, [idea.id]: event.target.value })}
                  />
                </label>
                <button
                  className="ghost"
                  onClick={() => {
                    const text = (feedback[idea.id] ?? '').trim()
                    if (!text) return
                    persist(ideas.map((item) => (
                      item.id === idea.id
                        ? { ...item, comments: [...item.comments, { id: `c-${Date.now()}`, text, createdAt: Date.now() }] }
                        : item
                    )))
                    setFeedback({ ...feedback, [idea.id]: '' })
                  }}
                >
                  Add feedback
                </button>
              </>
            ) : (
              <p className="muted">Switch to Manager / Supervisor to change status or add feedback.</p>
            )}
          </article>
        ))}
      </section>
    </div>
  )
}

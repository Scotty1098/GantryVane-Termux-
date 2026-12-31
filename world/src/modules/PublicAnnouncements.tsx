import { useEffect, useState } from 'react'
import { api, currentUser, refreshSession, SESSION_EVENT } from '../lib/api'

type Announcement = {
  id: number
  title: string
  body: string
  published_at?: string
}

export function PublicAnnouncements() {
  const [items, setItems] = useState<Announcement[]>([])
  const [isFounder, setIsFounder] = useState(() => currentUser()?.role === 'owner')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [editing, setEditing] = useState<number | null>(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    const result = await api<{ announcements: Announcement[] }>('/api/announcements')
    if (result.ok) setItems(result.data.announcements ?? [])
    else setStatus(result.error)
  }

  useEffect(() => {
    let active = true
    const sync = async () => {
      await refreshSession()
      if (!active) return
      setIsFounder(currentUser()?.role === 'owner')
      await load()
    }
    void sync()
    const onSession = () => { void sync() }
    window.addEventListener(SESSION_EVENT, onSession)
    return () => {
      active = false
      window.removeEventListener(SESSION_EVENT, onSession)
    }
  }, [])

  const save = async () => {
    if (!title.trim() || !body.trim()) {
      setStatus('Enter both an announcement title and message.')
      return
    }
    setBusy(true)
    setStatus('')
    const result = await api('/api/founder/announcements' + (editing === null ? '' : '/' + editing), {
      method: editing === null ? 'POST' : 'PUT',
      body: { title: title.trim(), body: body.trim() },
    })
    setBusy(false)
    if (!result.ok) {
      setStatus(result.error)
      return
    }
    setTitle('')
    setBody('')
    setEditing(null)
    setStatus('Announcement published.')
    await load()
  }

  const withdraw = async (id: number) => {
    setBusy(true)
    const result = await api('/api/founder/announcements/' + id, { method: 'DELETE' })
    setBusy(false)
    if (!result.ok) {
      setStatus(result.error)
      return
    }
    setStatus('Announcement withdrawn.')
    await load()
  }

  return (
    <section className="panel stack" id="public-announcements">
      <h2 style={{ margin: 0 }}>Public announcements</h2>
      <p className="muted">Published announcements are loaded from the GANTRY server and are visible to visitors without signing in.</p>
      {items.length === 0 && <p className="muted">There are no published announcements yet.</p>}
      {items.map((item) => (
        <article className="card stack" key={item.id}>
          <strong>{item.title}</strong>
          <p style={{ margin: 0 }}>{item.body}</p>
          {item.published_at && <span className="muted">{new Date(item.published_at).toLocaleString()}</span>}
          {isFounder && (
            <div className="row">
              <button className="ghost" disabled={busy} onClick={() => { setEditing(item.id); setTitle(item.title); setBody(item.body) }}>Edit</button>
              <button className="ghost" disabled={busy} onClick={() => { void withdraw(item.id) }}>Withdraw</button>
            </div>
          )}
        </article>
      ))}
      {isFounder && (
        <div className="stack">
          <h3>{editing === null ? 'Founder publishing' : 'Edit announcement'}</h3>
          <label className="field">Title<input value={title} maxLength={160} onChange={(event) => setTitle(event.target.value)} /></label>
          <label className="field">Message<textarea value={body} maxLength={12000} onChange={(event) => setBody(event.target.value)} /></label>
          <div className="row">
            <button className="primary" disabled={busy} onClick={() => { void save() }}>{busy ? 'Saving…' : editing === null ? 'Publish announcement' : 'Save changes'}</button>
            {editing !== null && <button className="ghost" disabled={busy} onClick={() => { setEditing(null); setTitle(''); setBody('') }}>Cancel edit</button>}
          </div>
          <p className="muted">Publishing is restricted by the server to founder accounts. Public visitors can read announcements but cannot publish or modify them.</p>
        </div>
      )}
      {status && <p className="muted" role="status">{status}</p>}
    </section>
  )
}

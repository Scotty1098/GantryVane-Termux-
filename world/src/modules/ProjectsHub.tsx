import { useEffect, useState } from 'react'
import { api, currentUser, refreshSession } from '../lib/api'

type Project = { id: string; name: string; summary: string; visibility: string; archived: number }
type Item = { id: string; item_type: string; item_id: string }

export function ProjectsHub() {
  const [signedIn, setSignedIn] = useState(Boolean(currentUser()))
  const [projects, setProjects] = useState<Project[]>([])
  const [query, setQuery] = useState('')
  const [name, setName] = useState('')
  const [summary, setSummary] = useState('')
  const [visibility, setVisibility] = useState<'private' | 'company'>('private')
  const [selected, setSelected] = useState('')
  const [items, setItems] = useState<Item[]>([])
  const [itemType, setItemType] = useState('note')
  const [itemId, setItemId] = useState('')
  const [status, setStatus] = useState('')
  const [notes, setNotes] = useState<{ id: string; title: string }[]>([])
  const [files, setFiles] = useState<{ id: string; name: string }[]>([])
  const [showArchived, setShowArchived] = useState(false)

  const refresh = async () => {
    const result = await api<{ projects: Project[] }>(`/api/projects?q=${encodeURIComponent(query)}`)
    if (result.ok) setProjects(result.data.projects)
    else setStatus(result.error)
    const noteList = await api<{ notes: { id: string; title: string }[] }>('/api/notes')
    if (noteList.ok) setNotes(noteList.data.notes)
    const fileList = await api<{ files: { id: string; name: string }[] }>('/api/files')
    if (fileList.ok) setFiles(fileList.data.files)
  }

  useEffect(() => {
    void refreshSession().then((user) => {
      setSignedIn(Boolean(user))
      if (user) void refresh()
    })
  }, [])

  const openProject = async (id: string) => {
    setSelected(id)
    const result = await api<{ items: Item[] }>(`/api/projects/${id}`)
    if (result.ok) setItems(result.data.items)
    else setStatus(result.error)
  }

  if (!signedIn) return <div className="banner warn">Sign in with a company or employee account to use projects. Local guest mode does not store team spaces on the server.</div>

  return (
    <div className="stack">
      <div className="banner">Projects stay inside your organization. Private projects are visible to you. Company projects are visible to signed-in members of the same organization.</div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Create a project</h2>
        <label className="field">Name<input value={name} onChange={(event) => setName(event.target.value.slice(0, 80))} /></label>
        <label className="field">Summary<textarea value={summary} onChange={(event) => setSummary(event.target.value.slice(0, 400))} /></label>
        <select value={visibility} onChange={(event) => setVisibility(event.target.value as 'private' | 'company')}>
          <option value="private">Private</option>
          <option value="company">Company</option>
        </select>
        <button className="primary" onClick={() => {
          void api<{ id: string }>('/api/projects', { method: 'POST', body: { name, summary, visibility } }).then((result) => {
            setStatus(result.ok ? 'Project created.' : result.error)
            if (result.ok) { setName(''); setSummary(''); void refresh() }
          })
        }}>Create project</button>
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Projects</h2>
        <div className="row">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search projects" />
          <button className="ghost" onClick={() => void refresh()}>Search</button>
          <button className={`chip ${showArchived ? 'active' : ''}`} onClick={() => setShowArchived((value) => !value)}>{showArchived ? 'Hide archived' : 'Show archived'}</button>
        </div>
        {projects.filter((project) => showArchived || !project.archived).map((project) => (
          <article className="card stack" key={project.id}>
            <strong>{project.name}</strong>
            <span className="muted">{project.visibility}{project.archived ? ' · archived' : ''}</span>
            <p>{project.summary || 'No summary yet.'}</p>
            <div className="row">
              <button className="ghost" onClick={() => void openProject(project.id)}>Open summary</button>
              <button className="ghost" onClick={() => {
                const next = window.prompt('Rename project', project.name)
                if (!next) return
                void api(`/api/projects/${project.id}`, { method: 'PATCH', body: { name: next } }).then(() => refresh())
              }}>Rename</button>
              <button className="ghost" onClick={() => void api(`/api/projects/${project.id}`, { method: 'PATCH', body: { archived: !project.archived } }).then(() => refresh())}>{project.archived ? 'Restore' : 'Archive'}</button>
            </div>
          </article>
        ))}
      </section>
      {selected && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Project summary</h2>
          <p className="muted">Attach a file, note, conversation, preset, or report ID you can already open.</p>
          <div className="row">
            <select value={itemType} onChange={(event) => setItemType(event.target.value)}>
              <option value="file">File</option>
              <option value="note">Note</option>
              <option value="conversation">AI chat</option>
              <option value="preset">Preset</option>
              <option value="report">Report</option>
            </select>
            <input value={itemId} onChange={(event) => setItemId(event.target.value.slice(0, 80))} placeholder="Item ID" />
            {itemType === 'note' && (
              <select value={itemId} onChange={(event) => setItemId(event.target.value)}>
                <option value="">Choose a note</option>
                {notes.map((note) => <option key={note.id} value={note.id}>{note.title}</option>)}
              </select>
            )}
            {itemType === 'file' && (
              <select value={itemId} onChange={(event) => setItemId(event.target.value)}>
                <option value="">Choose a file</option>
                {files.map((file) => <option key={file.id} value={file.id}>{file.name}</option>)}
              </select>
            )}
            <button className="primary" onClick={() => {
              void api(`/api/projects/${selected}/items`, { method: 'POST', body: { itemType, itemId } }).then((result) => {
                setStatus(result.ok ? 'Item attached.' : result.error)
                if (result.ok) void openProject(selected)
              })
            }}>Attach item</button>
          </div>
          {items.map((item) => (
            <article className="card row" key={item.id}>
              <span>{item.item_type} · {item.item_id}</span>
              <button className="ghost" onClick={() => void api(`/api/projects/${selected}/items/${item.id}`, { method: 'DELETE' }).then(() => openProject(selected))}>Detach</button>
            </article>
          ))}
        </section>
      )}
      {status && <p>{status}</p>}
    </div>
  )
}

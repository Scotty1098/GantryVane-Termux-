import { useEffect, useMemo, useState } from 'react'
import { readSectionParam } from '../lib/sectionJump'
import {
  LOG_CATEGORIES,
  NOTE_CATEGORIES,
  addManualLog,
  autoNotesEnabled,
  clearLog,
  deleteNote,
  deleteSnapshot,
  exportLogCsv,
  exportLogJson,
  exportLogMarkdown,
  exportNotesJson,
  exportNotesMarkdown,
  exportNotesText,
  importLogJson,
  importNotesJson,
  loadLog,
  loadNotes,
  loadSnapshots,
  saveNote,
  saveSnapshot,
  setAutoNotes,
  toggleStar,
  type AiLogEntry,
  type AiNote,
  type LogCategory,
  type NoteCategory,
} from '../lib/aiLog'
import { api, currentUser, refreshSession, SESSION_EVENT } from '../lib/api'
import { WorldNotesPanel } from './WorldNotesPanel'

function download(filename: string, text: string, type: string) {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function NotesHub() {
  const [entries, setEntries] = useState<AiLogEntry[]>(() => loadLog())
  const [notes, setNotes] = useState<AiNote[]>(() => loadNotes())
  const [snapshots, setSnapshots] = useState(() => loadSnapshots())
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'All' | LogCategory>('All')
  const [starredOnly, setStarredOnly] = useState(false)
  const [newest, setNewest] = useState(true)
  const [manual, setManual] = useState('')
  const [manualCategory, setManualCategory] = useState<LogCategory>('Notes')
  const [snapName, setSnapName] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)
  const [autoNotes, setAuto] = useState(() => autoNotesEnabled())
  const [noteQuery, setNoteQuery] = useState('')
  const [noteCategory, setNoteCategory] = useState<'All' | NoteCategory>('All')
  const [author, setAuthor] = useState<'All' | 'AI' | 'User'>('All')
  const [draft, setDraft] = useState({ title: '', body: '', category: 'Ideas' as NoteCategory })
  const [editingId, setEditingId] = useState('')
  const [status, setStatus] = useState('')
  const [syncedNotes, setSyncedNotes] = useState<{ id: string; title: string; body: string }[]>([])
  const [synced, setSynced] = useState(false)
  const [serverEditId, setServerEditId] = useState('')
  const [serverDraft, setServerDraft] = useState({ title: '', body: '' })
  const [noteVersions, setNoteVersions] = useState<{ id: string; title: string; body: string; created_at: number }[]>([])
  const [versionNoteId, setVersionNoteId] = useState('')

  useEffect(() => {
    const refresh = () => {
      setNotes(loadNotes())
      setEntries(loadLog())
    }
    window.addEventListener('fl-notes', refresh)
    if (readSectionParam() === 'notes' || window.location.hash === '#notes') {
      document.getElementById('ai-notes')?.scrollIntoView()
    }
    const loadServer = () => {
      const user = currentUser()
      setSynced(Boolean(user))
      if (!user) { setSyncedNotes([]); return }
      void api<{ notes: { id: string; title: string; body: string }[] }>('/api/notes').then((result) => {
        if (result.ok) setSyncedNotes(result.data.notes)
      })
    }
    void refreshSession().then(() => loadServer())
    window.addEventListener(SESSION_EVENT, loadServer)
    return () => {
      window.removeEventListener('fl-notes', refresh)
      window.removeEventListener(SESSION_EVENT, loadServer)
    }
  }, [])

  const visibleLog = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = entries.filter((entry) => {
      if (category !== 'All' && entry.category !== category) return false
      if (starredOnly && !entry.starred) return false
      if (needle && !`${entry.message} ${entry.source} ${entry.category}`.toLowerCase().includes(needle)) return false
      return true
    })
    return newest ? filtered : [...filtered].reverse()
  }, [entries, query, category, starredOnly, newest])

  const visibleNotes = useMemo(() => {
    const needle = noteQuery.trim().toLowerCase()
    return notes.filter((note) => {
      if (noteCategory !== 'All' && note.category !== noteCategory) return false
      if (author !== 'All' && note.author !== author) return false
      if (needle && !`${note.title} ${note.body}`.toLowerCase().includes(needle)) return false
      return true
    })
  }, [notes, noteQuery, noteCategory, author])

  return (
    <div className="stack notes-hub">
      <WorldNotesPanel />
      <div className="banner warn">
        <strong>AI Log & Notes.</strong> {synced ? 'Synced Account Mode also saves new notes to your company account. Other companies cannot read them.' : 'Stored locally in this browser only — never save passwords, account numbers, or sensitive personal info in notes.'}
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>AI Log</h2>
        <div className="row">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search log" />
          <select value={category} onChange={(event) => setCategory(event.target.value as 'All' | LogCategory)}>
            <option value="All">All categories</option>
            {LOG_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <button className={`chip ${starredOnly ? 'active' : ''}`} onClick={() => setStarredOnly((value) => !value)}>Starred only</button>
          <button className="chip" onClick={() => setNewest((value) => !value)}>{newest ? 'Newest' : 'Oldest'}</button>
        </div>
        <div className="row">
          <select value={manualCategory} onChange={(event) => setManualCategory(event.target.value as LogCategory)}>
            {LOG_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <input value={manual} onChange={(event) => setManual(event.target.value)} placeholder="Manual log entry" />
          <button className="primary" onClick={() => {
            const problem = addManualLog(manualCategory, manual)
            setStatus(problem || 'Added a manual log entry.')
            if (!problem) {
              setManual('')
              setEntries(loadLog())
            }
          }}>Add Manual Log Entry</button>
        </div>
        <div className="row">
          <input value={snapName} onChange={(event) => setSnapName(event.target.value)} placeholder="Snapshot name" />
          <button className="ghost" onClick={() => {
            const problem = saveSnapshot(snapName)
            setStatus(problem || 'Saved a log snapshot.')
            if (!problem) {
              setSnapName('')
              setSnapshots(loadSnapshots())
            }
          }}>Save Snapshot</button>
          <button className="ghost" onClick={() => download('gantryvane-ai-log.json', exportLogJson(), 'application/json')}>Export JSON</button>
          <button className="ghost" onClick={() => download('gantryvane-ai-log.md', exportLogMarkdown(), 'text/markdown')}>Export Markdown</button>
          <button className="ghost" onClick={() => download('gantryvane-ai-log.csv', exportLogCsv(), 'text/csv')}>Export CSV</button>
          <button className="ghost" onClick={() => window.print()}>Print / Save as PDF</button>
          <label className="ghost file-btn">
            Import JSON
            <input type="file" accept="application/json,.json" onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              void file.text().then((raw) => {
                const problem = importLogJson(raw)
                setEntries(loadLog())
                setStatus(problem || 'Imported the AI log.')
              })
            }} />
          </label>
          {!confirmClear ? (
            <button className="ghost" onClick={() => setConfirmClear(true)}>Clear Log</button>
          ) : (
            <button className="ghost" onClick={() => { clearLog(); setEntries([]); setConfirmClear(false); setStatus('Cleared the AI log.') }}>Confirm clear log</button>
          )}
        </div>
        {visibleLog.length === 0 && <p className="muted">No log entries match.</p>}
        {visibleLog.map((entry) => (
          <article className="card stack" key={entry.id}>
            <strong>{entry.category}</strong>
            <span className="muted">{new Date(entry.at).toLocaleString()} · {entry.source}</span>
            <p style={{ margin: 0 }}>{entry.message}</p>
            <button className="ghost" onClick={() => setEntries(toggleStar(entry.id))}>{entry.starred ? 'Unstar' : 'Star'}</button>
          </article>
        ))}
        {snapshots.map((snap) => (
          <article className="card row" key={snap.id}>
            <span>{snap.name} · {snap.entries.length} entries</span>
            <button className="ghost" onClick={() => { setEntries(snap.entries); setStatus(`Opened snapshot ${snap.name}.`) }}>Open</button>
            <button className="ghost" onClick={() => { deleteSnapshot(snap.id); setSnapshots(loadSnapshots()) }}>Delete snapshot</button>
          </article>
        ))}
      </section>

      <section className="panel stack" id="ai-notes">
        <h2 style={{ margin: 0 }}>AI Notes</h2>
        <label className="row">
          <input type="checkbox" checked={autoNotes} onChange={(event) => { setAutoNotes(event.target.checked); setAuto(event.target.checked) }} />
          AI Auto-Save Notes
        </label>
        <label className="field">Title<input value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} /></label>
        <label className="field">Body<textarea value={draft.body} onChange={(event) => setDraft((current) => ({ ...current, body: event.target.value }))} /></label>
        <label className="field">
          Category
          <select value={draft.category} onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value as NoteCategory }))}>
            {NOTE_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <button className="primary" onClick={() => {
          const saved = saveNote({ id: editingId || undefined, title: draft.title, body: draft.body, category: draft.category, author: 'User', pinned: false, sourceRef: '' })
          if (typeof saved === 'string') {
            setStatus(saved)
            return
          }
          setNotes(loadNotes())
          setEntries(loadLog())
          setDraft({ title: '', body: '', category: 'Ideas' })
          setEditingId('')
          setStatus('Saved the note in this browser.')
          if (synced) {
            void api('/api/notes', { method: 'POST', body: { title: draft.title, body: draft.body, category: draft.category } }).then((result) => {
              if (!result.ok) { setStatus(result.error); return }
              void api<{ notes: { id: string; title: string; body: string }[] }>('/api/notes').then((next) => {
                if (next.ok) setSyncedNotes(next.data.notes)
              })
              setStatus('Saved the note to this browser and your company account.')
            })
          }
        }}>{editingId ? 'Save note changes' : 'Create note'}</button>
        <button className="ghost" onClick={() => {
          if (!draft.title.trim() || !draft.body.trim()) {
            setStatus('Enter a title and note body before saving to Files.')
            return
          }
          void api('/api/files', { method: 'POST', body: { name: `${draft.title.trim().slice(0, 40)}.txt`, contentText: `${draft.title}\n\n${draft.body}`, category: 'note', visibility: 'private' } }).then((result) => {
            setStatus(result.ok ? 'Saved this note to Files.' : `${result.error} Open Files to keep a local-only draft.`)
          })
        }}>Save to Files</button>
        {synced && syncedNotes.map((note) => (
          <article className="card stack" key={note.id}>
            <strong>{note.title}</strong>
            <p>{note.body}</p>
            <div className="row">
              <button className="ghost" onClick={() => { setServerEditId(note.id); setServerDraft({ title: note.title, body: note.body }) }}>Edit synced note</button>
              <button className="ghost" onClick={() => {
                setVersionNoteId(note.id)
                void api<{ versions: { id: string; title: string; body: string; created_at: number }[] }>(`/api/notes/${note.id}/versions`).then((result) => {
                  if (!result.ok) { setStatus(result.error); return }
                  setNoteVersions(result.data.versions)
                })
              }}>Version history</button>
            </div>
          </article>
        ))}
        {serverEditId && (
          <div className="stack">
            <label className="field">Synced title<input value={serverDraft.title} onChange={(event) => setServerDraft((current) => ({ ...current, title: event.target.value.slice(0, 80) }))} /></label>
            <label className="field">Synced body<textarea value={serverDraft.body} onChange={(event) => setServerDraft((current) => ({ ...current, body: event.target.value.slice(0, 2000) }))} /></label>
            <button className="primary" onClick={() => {
              void api(`/api/notes/${serverEditId}`, { method: 'PATCH', body: { title: serverDraft.title, body: serverDraft.body } }).then((result) => {
                setStatus(result.ok ? 'Saved the synced note. The previous text is in version history.' : result.error)
                if (result.ok) {
                  setServerEditId('')
                  void api<{ notes: { id: string; title: string; body: string }[] }>('/api/notes').then((next) => {
                    if (next.ok) setSyncedNotes(next.data.notes)
                  })
                }
              })
            }}>Save synced note</button>
          </div>
        )}
        {versionNoteId && (
          <div className="stack">
            <strong>Note version history</strong>
            <p className="muted">Restore snapshots the current note first, so a restore can be undone.</p>
            {noteVersions.map((version) => (
              <article className="card stack" key={version.id}>
                <span>{version.title} · {new Date(version.created_at).toLocaleString()}</span>
                <p>{version.body}</p>
                <button className="ghost" onClick={() => {
                  void api(`/api/notes/${versionNoteId}/versions/${version.id}/restore`, { method: 'POST', body: {} }).then((result) => {
                    setStatus(result.ok ? 'Restored that note version.' : result.error)
                    if (result.ok) {
                      void api<{ notes: { id: string; title: string; body: string }[] }>('/api/notes').then((next) => {
                        if (next.ok) setSyncedNotes(next.data.notes)
                      })
                    }
                  })
                }}>Restore Version</button>
              </article>
            ))}
          </div>
        )}
        <div className="row">
          <input value={noteQuery} onChange={(event) => setNoteQuery(event.target.value)} placeholder="Search notes" />
          <select value={noteCategory} onChange={(event) => setNoteCategory(event.target.value as 'All' | NoteCategory)}>
            <option value="All">All note categories</option>
            {NOTE_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select value={author} onChange={(event) => setAuthor(event.target.value as 'All' | 'AI' | 'User')}>
            <option value="All">All authors</option>
            <option value="AI">AI</option>
            <option value="User">User</option>
          </select>
          <button className="ghost" onClick={() => download('gantryvane-ai-notes.json', exportNotesJson(), 'application/json')}>Export notes JSON</button>
          <button className="ghost" onClick={() => download('gantryvane-ai-notes.md', exportNotesMarkdown(), 'text/markdown')}>Export notes Markdown</button>
          <button className="ghost" onClick={() => download('gantryvane-ai-notes.txt', exportNotesText(), 'text/plain')}>Export notes text</button>
          <label className="ghost file-btn">
            Import notes
            <input type="file" accept="application/json,.json" onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              void file.text().then((raw) => {
                const problem = importNotesJson(raw)
                setNotes(loadNotes())
                setStatus(problem || 'Imported notes.')
              })
            }} />
          </label>
        </div>
        {visibleNotes.map((note) => (
          <article className="card stack" key={note.id}>
            <strong>{note.title}</strong>
            <span className="muted">{note.author} · {note.category}{note.pinned ? ' · Pinned' : ''}{note.sourceRef ? ` · ${note.sourceRef}` : ''}</span>
            <p style={{ margin: 0 }}>{note.body}</p>
            {note.sourceRef && <button className="ghost" onClick={() => { window.location.hash = note.sourceRef.startsWith('#') ? note.sourceRef : `#/${note.sourceRef}` }}>Open source</button>}
            <div className="row">
              <button className="ghost" onClick={() => {
                const saved = saveNote({ ...note, pinned: !note.pinned })
                if (typeof saved !== 'string') setNotes(loadNotes())
              }}>{note.pinned ? 'Unpin' : 'Pin'}</button>
              <button className="ghost" onClick={() => { setEditingId(note.id); setDraft({ title: note.title, body: note.body, category: note.category }) }}>Edit</button>
              <button className="ghost" onClick={() => { deleteNote(note.id); setNotes(loadNotes()) }}>Delete</button>
            </div>
          </article>
        ))}
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

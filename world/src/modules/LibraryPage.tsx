import { useMemo, useState } from 'react'
import { LIBRARY_CATEGORIES, loadLibrary, saveLibrary } from '../lib/library'
import type { LibraryCategory, LibraryItem } from '../types'

export function LibraryPage() {
  const [items, setItems] = useState<LibraryItem[]>(() => loadLibrary())
  const [category, setCategory] = useState<LibraryCategory | 'All'>('All')
  const [query, setQuery] = useState('')
  const [bookmarksOnly, setBookmarksOnly] = useState(false)
  const [note, setNote] = useState('')

  const persist = (next: LibraryItem[]) => {
    setItems(next)
    saveLibrary(next)
  }

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return items.filter((item) => {
      if (category !== 'All' && item.category !== category) return false
      if (bookmarksOnly && !item.bookmarked) return false
      if (!needle) return true
      return `${item.title} ${item.body} ${item.category}`.toLowerCase().includes(needle)
    })
  }, [items, category, query, bookmarksOnly])

  return (
    <div className="stack">
      <div className="banner">Saved AI Outputs Library. Saved notes, chat answers, and knowledge cards stay in this browser’s localStorage. Use Tab Library to find tabs and tools.</div>
      <div className="row">
        <button className={`chip ${category === 'All' ? 'active' : ''}`} onClick={() => setCategory('All')}>All</button>
        {LIBRARY_CATEGORIES.map((item) => (
          <button key={item} className={`chip ${category === item ? 'active' : ''}`} onClick={() => setCategory(item)}>{item}</button>
        ))}
      </div>
      <div className="grid grid-2">
        <label className="field">Search library
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search saved output" />
        </label>
        <label className="check-row">
          <input type="checkbox" checked={bookmarksOnly} onChange={(event) => setBookmarksOnly(event.target.checked)} />
          Bookmarks only
        </label>
      </div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Add a note</h2>
        <textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Write a local note" />
        <button
          className="primary"
          onClick={() => {
            const body = note.trim()
            if (!body) return
            persist([
              {
                id: `note-${Date.now()}`,
                title: body.slice(0, 48),
                body,
                category: 'Notes',
                source: 'note',
                bookmarked: true,
                createdAt: Date.now(),
              },
              ...items,
            ])
            setNote('')
          }}
        >
          Save note
        </button>
      </section>
      {visible.length === 0 && <div className="card">No saved items in this view yet. Save a chat reply or a knowledge card.</div>}
      {visible.map((item) => (
        <article className="card stack" key={item.id}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <strong>{item.title}</strong>
            <span className="muted">{item.category}</span>
          </div>
          <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{item.body}</p>
          <div className="row">
            <button
              className="ghost"
              onClick={() => persist(items.map((entry) => (entry.id === item.id ? { ...entry, bookmarked: !entry.bookmarked } : entry)))}
            >
              {item.bookmarked ? 'Remove bookmark' : 'Bookmark'}
            </button>
            <button className="ghost" onClick={() => persist(items.filter((entry) => entry.id !== item.id))}>Delete</button>
          </div>
        </article>
      ))}
    </div>
  )
}

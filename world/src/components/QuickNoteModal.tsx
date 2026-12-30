import { useState } from 'react'
import { NOTE_CATEGORIES, saveNote, type NoteCategory } from '../lib/aiLog'
import { piiNudge } from '../lib/messages'
import type { RouteId } from '../types'

type Props = {
  open: boolean
  source: RouteId
  sourceLabel: string
  onClose: () => void
}

function categoryFor(route: RouteId): NoteCategory {
  if (route === 'lab' || route === 'language-lab' || route === 'machine-code') return 'Coding'
  if (route === 'space' || route === 'space-gps' || route === 'satellites' || route === 'rockets' || route === 'measurements' || route === 'terraforming' || route === 'cosmic-origins' || route === 'spacecraft' || route === 'life-support') return 'Space'
  if (route === 'math' || route === 'construction' || route === 'learn' || route === 'study' || route === 'battery-lab' || route === 'origins-of-life' || route === 'time-travel' || route === 'dimensions' || route === 'hover-vehicles' || route === 'solar-power' || route === 'everything') return 'Learning'
  if (route === 'world' || route === 'village-gov') return 'Village & Jobs'
  if (route === 'knowledge') return 'Research'
  return 'Ideas'
}

export function QuickNoteModal({ open, source, sourceLabel, onClose }: Props) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [category, setCategory] = useState<NoteCategory>(() => categoryFor(source))
  const [pinned, setPinned] = useState(false)
  const [status, setStatus] = useState('')
  const nudge = piiNudge(`${title}\n${body}`)

  if (!open) return null

  return (
    <div className="jump-overlay" onClick={onClose}>
      <section className="panel stack jump-panel quick-note" onClick={(event) => event.stopPropagation()}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>Save a Note</h2>
          <button className="ghost" onClick={onClose}>Close</button>
        </div>
        <p className="muted">Saved into AI Log & Notes on this device. Source: {sourceLabel}.</p>
        <label className="field">Title<input value={title} onChange={(event) => setTitle(event.target.value)} /></label>
        <label className="field">Body<textarea value={body} onChange={(event) => setBody(event.target.value)} /></label>
        <label className="field">
          Category
          <select value={category} onChange={(event) => setCategory(event.target.value as NoteCategory)}>
            {NOTE_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="row"><input type="checkbox" checked={pinned} onChange={(event) => setPinned(event.target.checked)} /> Pin this note</label>
        {nudge && <div className="banner danger">{nudge}</div>}
        <button className="primary" onClick={() => {
          if (nudge) {
            setStatus(nudge)
            return
          }
          const saved = saveNote({
            title,
            body,
            category,
            author: 'User',
            pinned,
            sourceRef: sourceLabel,
          })
          if (typeof saved === 'string') {
            setStatus(saved)
            return
          }
          window.dispatchEvent(new Event('fl-notes'))
          setTitle('')
          setBody('')
          setPinned(false)
          setStatus('Saved the note in AI Log & Notes.')
        }}>Save note</button>
        {status && <p className="muted">{status}</p>}
      </section>
    </div>
  )
}

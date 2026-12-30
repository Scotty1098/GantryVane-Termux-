import { useEffect, useMemo, useState } from 'react'
import { api, currentUser } from '../lib/api'
import { searchTabs } from '../lib/tabRegistry'
import type { RouteId } from '../types'

type Hit = { route: RouteId; section?: string; label: string; detail: string }

type Props = {
  open: boolean
  onClose: () => void
  onJump: (route: RouteId, section?: string) => void
}

export function QuickJump({ open, onClose, onJump }: Props) {
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const [remote, setRemote] = useState<Hit[]>([])
  const hits = useMemo<Hit[]>(() => {
    const tabs = searchTabs(query, 'All').flatMap(({ tab, sections }) => [
      { route: tab.id, label: tab.label, detail: tab.blurb },
      ...sections.map((section) => ({ route: tab.id, section: section.id, label: `${tab.label} · ${section.label}`, detail: tab.category })),
    ])
    return [...tabs, ...remote].slice(0, 40)
  }, [query, remote])

  useEffect(() => {
    if (!open || !currentUser() || query.trim().length < 2) {
      setRemote([])
      return
    }
    const handle = window.setTimeout(() => {
      void api<{ results: { kind: string; title: string; route: string }[] }>(`/api/search?q=${encodeURIComponent(query.trim())}`).then((result) => {
        if (!result.ok) { setRemote([]); return }
        setRemote(result.data.results.map((item) => {
          const raw = item.route.replace(/^#\/?/, '')
          const [path, query = ''] = raw.split('?')
          return {
            route: (path || 'welcome') as RouteId,
            section: new URLSearchParams(query).get('section') ?? undefined,
            label: item.title,
            detail: item.kind,
          }
        }))
      })
    }, 180)
    return () => window.clearTimeout(handle)
  }, [open, query])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setIndex((value) => Math.min(hits.length - 1, value + 1))
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        setIndex((value) => Math.max(0, value - 1))
      }
      if (event.key === 'Enter' && hits[index]) {
        event.preventDefault()
        onJump(hits[Math.min(index, hits.length - 1)].route, hits[Math.min(index, hits.length - 1)].section)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, hits, index, onClose, onJump])

  if (!open) return null
  const safeIndex = Math.min(index, Math.max(0, hits.length - 1))
  return (
    <div className="jump-overlay" onClick={onClose}>
      <div className="panel stack jump-panel" onClick={(event) => event.stopPropagation()}>
        <strong>Quick jump</strong>
        <input autoFocus value={query} onChange={(event) => { setQuery(event.target.value); setIndex(0) }} placeholder="Search tabs, files, notes, and projects" />
        <div className="stack jump-list">
          {hits.map((hit, hitIndex) => (
            <button key={`${hit.route}-${hit.section ?? 'root'}-${hitIndex}`} className={`nav-btn ${hitIndex === safeIndex ? 'active' : ''}`} onClick={() => onJump(hit.route, hit.section)}>
              <span>{hit.label}</span>
              <span className="muted">{hit.detail}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

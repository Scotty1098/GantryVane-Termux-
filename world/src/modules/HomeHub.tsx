import { useEffect, useState } from 'react'
import { api, currentUser, refreshSession } from '../lib/api'
import { TAB_REGISTRY } from '../lib/tabRegistry'
import type { RouteId } from '../types'

const DEFAULT_PINS: RouteId[] = ['chat', 'files', 'notes', 'projects', 'reports']

export function HomeHub({ onOpen }: { onOpen: (route: RouteId) => void }) {
  const [pins, setPins] = useState<RouteId[]>(DEFAULT_PINS)
  const [files, setFiles] = useState<{ id: string; name: string }[]>([])
  const [notes, setNotes] = useState<{ id: string; title: string }[]>([])
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([])
  const [notices, setNotices] = useState<{ id: string; title: string }[]>([])
  const [presets, setPresets] = useState<{ id: string; title: string; tab_id: string }[]>([])
  const signedIn = Boolean(currentUser())

  useEffect(() => {
    void refreshSession().then(async (user) => {
      if (!user) return
      const prefs = await api<{ homePins: RouteId[] | null }>('/api/prefs')
      if (prefs.ok && Array.isArray(prefs.data.homePins) && prefs.data.homePins.length) setPins(prefs.data.homePins)
      const [fileList, noteList, projectList, noticeList, presetList] = await Promise.all([
        api<{ files: { id: string; name: string }[] }>('/api/files'),
        api<{ notes: { id: string; title: string }[] }>('/api/notes'),
        api<{ projects: { id: string; name: string }[] }>('/api/projects'),
        api<{ notifications: { id: string; title: string }[] }>('/api/notifications'),
        api<{ presets: { id: string; title: string; tab_id: string }[] }>('/api/presets'),
      ])
      if (fileList.ok) setFiles(fileList.data.files.slice(0, 5))
      if (noteList.ok) setNotes(noteList.data.notes.slice(0, 5))
      if (projectList.ok) setProjects(projectList.data.projects.slice(0, 5))
      if (noticeList.ok) setNotices(noticeList.data.notifications.slice(0, 5))
      if (presetList.ok) setPresets(presetList.data.presets.slice(0, 6))
    })
  }, [])

  const savePins = (next: RouteId[]) => {
    setPins(next)
    if (currentUser()) void api('/api/prefs', { method: 'PATCH', body: { homePins: next } })
  }

  return (
    <div className="stack">
      <div className="banner">Home is a personal launch pad. Pins stay on this account when you are signed in. Guest pins stay in this browser only if you use Tab Library pins.</div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Pinned tabs</h2>
        <div className="row">
          {pins.map((id, index) => {
            const tab = TAB_REGISTRY.find((item) => item.id === id)
            if (!tab) return null
            return (
              <span className="row" key={id}>
                <button className="ghost" onClick={() => onOpen(id)}>{tab.label}</button>
                <button className="ghost" onClick={() => savePins(pins.filter((item) => item !== id))}>Unpin</button>
                {index > 0 && <button className="ghost" onClick={() => {
                  const next = [...pins]
                  ;[next[index - 1], next[index]] = [next[index], next[index - 1]]
                  savePins(next)
                }}>Move up</button>}
              </span>
            )
          })}
        </div>
        <label className="field">Pin a tab
          <select defaultValue="" onChange={(event) => {
            const id = event.target.value as RouteId
            if (id && !pins.includes(id)) savePins([...pins, id].slice(0, 12))
            event.target.value = ''
          }}>
            <option value="">Choose a tab</option>
            {TAB_REGISTRY.filter((tab) => tab.nav).map((tab) => <option key={tab.id} value={tab.id}>{tab.label}</option>)}
          </select>
        </label>
      </section>
      {signedIn ? (
        <div className="grid-2">
          <section className="panel stack"><h2 style={{ margin: 0 }}>Recent files</h2>{files.map((file) => <button className="ghost" key={file.id} onClick={() => onOpen('files')}>{file.name}</button>)}</section>
          <section className="panel stack"><h2 style={{ margin: 0 }}>Recent notes</h2>{notes.map((note) => <button className="ghost" key={note.id} onClick={() => onOpen('notes')}>{note.title}</button>)}</section>
          <section className="panel stack"><h2 style={{ margin: 0 }}>Projects</h2>{projects.map((project) => <button className="ghost" key={project.id} onClick={() => onOpen('projects')}>{project.name}</button>)}</section>
          <section className="panel stack"><h2 style={{ margin: 0 }}>Notifications</h2>{notices.map((notice) => <span key={notice.id}>{notice.title}</span>)}</section>
          <section className="panel stack"><h2 style={{ margin: 0 }}>Shared presets</h2>{presets.map((preset) => <button className="ghost" key={preset.id} onClick={() => onOpen((preset.tab_id as RouteId) || 'home')}>{preset.title}</button>)}</section>
        </div>
      ) : <p className="muted">Sign in to see recent files, notes, projects, and notifications.</p>}
    </div>
  )
}

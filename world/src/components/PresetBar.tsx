import { useEffect, useState } from 'react'
import { api, currentUser } from '../lib/api'

export function PresetBar({ tabId, payload, onLoad }: { tabId: string; payload: Record<string, unknown>; onLoad: (payload: Record<string, unknown>) => void }) {
  const [title, setTitle] = useState('')
  const [visibility, setVisibility] = useState<'private' | 'company'>('private')
  const [presets, setPresets] = useState<{ id: string; title: string; tab_id: string; payload_json: string }[]>([])
  const [status, setStatus] = useState('')

  const refresh = () => {
    if (!currentUser()) return
    void api<{ presets: { id: string; title: string; tab_id: string; payload_json: string }[] }>('/api/presets').then((result) => {
      if (result.ok) setPresets(result.data.presets.filter((item) => item.tab_id === tabId))
    })
  }

  useEffect(() => { refresh() }, [tabId])

  if (!currentUser()) return <p className="muted">Sign in to save or share a preset for this tool. Presets stay inside your organization.</p>

  return (
    <section className="panel stack">
      <h2 style={{ margin: 0 }}>Saved presets</h2>
      <p className="muted">Save the current inputs as JSON. Company presets are visible only inside your organization.</p>
      <div className="row">
        <input value={title} onChange={(event) => setTitle(event.target.value.slice(0, 80))} placeholder="Preset title" />
        <select value={visibility} onChange={(event) => setVisibility(event.target.value as 'private' | 'company')}>
          <option value="private">Private</option>
          <option value="company">Company</option>
        </select>
        <button className="ghost" onClick={() => {
          void api('/api/presets', { method: 'POST', body: { title: title || `${tabId} preset`, tabId, visibility, payload } }).then((result) => {
            setStatus(result.ok ? 'Preset saved.' : result.error)
            if (result.ok) { setTitle(''); refresh() }
          })
        }}>Save preset</button>
      </div>
      {presets.map((preset) => (
        <article className="card row" key={preset.id}>
          <span>{preset.title}</span>
          <button className="ghost" onClick={() => {
            try { onLoad(JSON.parse(preset.payload_json) as Record<string, unknown>) } catch { setStatus('That preset could not be read.') }
          }}>Load</button>
        </article>
      ))}
      {status && <p className="muted">{status}</p>}
    </section>
  )
}

import { useEffect, useState } from 'react'
import { api, currentUser, refreshSession } from '../lib/api'

type Note = { id: string; title: string; body: string }
type FileRow = { id: string; name: string }
type Report = { id: string; title: string; body_markdown: string; visibility: string }

const BANNER = 'Conceptual / Educational Summary — Not Stamped Engineering, Legal, Medical, or Financial Advice'

export function ReportsHub() {
  const user = currentUser()
  const [signedIn, setSignedIn] = useState(Boolean(user))
  const [title, setTitle] = useState('Studio summary')
  const [companyHeader, setCompanyHeader] = useState(true)
  const [notes, setNotes] = useState<Note[]>([])
  const [files, setFiles] = useState<FileRow[]>([])
  const [presets, setPresets] = useState<{ id: string; title: string; tab_id: string; payload_json: string }[]>([])
  const [pickedNotes, setPickedNotes] = useState<string[]>([])
  const [pickedFiles, setPickedFiles] = useState<string[]>([])
  const [pickedPresets, setPickedPresets] = useState<string[]>([])
  const [reports, setReports] = useState<Report[]>([])
  const [draft, setDraft] = useState('')
  const [status, setStatus] = useState('')

  const refresh = async () => {
    const [noteList, fileList, reportList, presetList] = await Promise.all([
      api<{ notes: Note[] }>('/api/notes'),
      api<{ files: FileRow[] }>('/api/files'),
      api<{ reports: Report[] }>('/api/reports'),
      api<{ presets: { id: string; title: string; tab_id: string; payload_json: string }[] }>('/api/presets'),
    ])
    if (noteList.ok) setNotes(noteList.data.notes)
    if (fileList.ok) setFiles(fileList.data.files)
    if (reportList.ok) setReports(reportList.data.reports)
    if (presetList.ok) setPresets(presetList.data.presets)
  }

  useEffect(() => {
    void refreshSession().then((next) => {
      setSignedIn(Boolean(next))
      if (next) void refresh()
    })
  }, [])

  const build = async () => {
    const parts = [`# ${title}`, '', BANNER, '']
    const account = currentUser()
    if (companyHeader && account?.orgName) parts.push(`Company: ${account.orgName}`, '')
    parts.push(`Author: ${account?.displayName || 'Guest'}`, `Date: ${new Date().toISOString().slice(0, 10)}`, '')
    for (const note of notes.filter((item) => pickedNotes.includes(item.id))) parts.push(`## Note: ${note.title}`, note.body, '')
    for (const file of files.filter((item) => pickedFiles.includes(item.id))) {
      const preview = await api<{ preview: string }>(`/api/files/${file.id}`)
      parts.push(`## File: ${file.name}`, preview.ok ? preview.data.preview.slice(0, 1200) : 'Preview unavailable.', '')
    }
    for (const preset of presets.filter((item) => pickedPresets.includes(item.id))) {
      parts.push(`## Preset: ${preset.title}`, `Tab: ${preset.tab_id}`, preset.payload_json.slice(0, 800), '')
    }
    const markdown = parts.join('\n')
    setDraft(markdown)
    const saved = await api<{ id: string }>('/api/reports', { method: 'POST', body: { title, bodyMarkdown: markdown, visibility: 'private', sources: [...pickedNotes, ...pickedFiles, ...pickedPresets] } })
    setStatus(saved.ok ? 'Report draft saved.' : saved.error)
    if (saved.ok) void refresh()
  }

  if (!signedIn) return <div className="banner warn">Sign in to build and save reports. {BANNER}</div>

  return (
    <div className="stack report-page">
      <div className="banner warn"><strong>{BANNER}</strong></div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Compose a report</h2>
        <label className="field">Title<input value={title} onChange={(event) => setTitle(event.target.value.slice(0, 80))} /></label>
        <label className="row"><input type="checkbox" checked={companyHeader} onChange={(event) => setCompanyHeader(event.target.checked)} /> Include company name header. No logos or seals.</label>
        <strong>Notes</strong>
        {notes.map((note) => (
          <label className="row" key={note.id}><input type="checkbox" checked={pickedNotes.includes(note.id)} onChange={(event) => setPickedNotes((current) => event.target.checked ? [...current, note.id] : current.filter((id) => id !== note.id))} /> {note.title}</label>
        ))}
        <strong>Files</strong>
        {files.map((file) => (
          <label className="row" key={file.id}><input type="checkbox" checked={pickedFiles.includes(file.id)} onChange={(event) => setPickedFiles((current) => event.target.checked ? [...current, file.id] : current.filter((id) => id !== file.id))} /> {file.name}</label>
        ))}
        <strong>Presets</strong>
        {presets.map((preset) => (
          <label className="row" key={preset.id}><input type="checkbox" checked={pickedPresets.includes(preset.id)} onChange={(event) => setPickedPresets((current) => event.target.checked ? [...current, preset.id] : current.filter((id) => id !== preset.id))} /> {preset.title}</label>
        ))}
        <button className="primary" onClick={() => void build()}>Build report</button>
      </section>
      {draft && (
        <section className="panel stack" id="report-print">
          <pre style={{ whiteSpace: 'pre-wrap' }}>{draft}</pre>
          <div className="row">
            <button className="ghost" onClick={() => window.print()}>Print / Save as PDF</button>
            <button className="ghost" onClick={() => {
              const blob = new Blob([draft], { type: 'text/markdown' })
              const url = URL.createObjectURL(blob)
              const link = document.createElement('a')
              link.href = url
              link.download = 'gantryvane-report.md'
              link.click()
              URL.revokeObjectURL(url)
            }}>Export Markdown</button>
            <button className="ghost" onClick={() => void api('/api/files', { method: 'POST', body: { name: 'report.md', contentText: draft, category: 'document', visibility: 'private' } }).then((result) => setStatus(result.ok ? 'Saved the report to Files.' : result.error))}>Save to Files</button>
          </div>
        </section>
      )}
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Saved drafts</h2>
        {reports.map((report) => (
          <article className="card stack" key={report.id}>
            <strong>{report.title}</strong>
            <button className="ghost" onClick={() => setDraft(report.body_markdown)}>Open draft</button>
          </article>
        ))}
      </section>
      {status && <p>{status}</p>}
    </div>
  )
}

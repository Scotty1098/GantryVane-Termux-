import { useEffect, useMemo, useState } from 'react'
import { saveNote } from '../lib/aiLog'
import { api, apiUrl, authHeaders, currentUser, refreshSession } from '../lib/api'
import { parseAnnouncementFeed } from '../lib/announcements'
import { installLessonPack, parseLessonPack } from '../lib/lessonPacks'
import { csvSafe } from '../lib/measurements'
import { findPii } from '../lib/pii'
import {
  FILE_CATEGORIES,
  deleteLocalFile,
  loadLocalFiles,
  saveLocalFile,
  sensitiveNudge,
  type FileCategory,
  type FileVisibility,
  type SavedFile,
} from '../lib/localFiles'

type ServerFile = {
  id: string
  name: string
  extension: string
  category: string
  visibility: string
  tags: string[]
  sizeBytes: number
  sha256: string
}

const CODE_EXT = new Set(['py', 'ts', 'tsx', 'js', 'jsx', 'html', 'css', 'sh', 'c', 'cpp', 'h', 'rs', 'go', 'java', 'cs', 'sql', 'swift', 'kt'])

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function FilesHub() {
  const [signedIn, setSignedIn] = useState(() => Boolean(currentUser()))
  const [serverReady, setServerReady] = useState(false)
  const [files, setFiles] = useState<ServerFile[]>([])
  const [localFiles, setLocalFiles] = useState<SavedFile[]>(() => loadLocalFiles())
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'All' | FileCategory>('All')
  const [visibility, setVisibility] = useState<'All' | FileVisibility>('All')
  const [status, setStatus] = useState('')
  const [draftName, setDraftName] = useState('note.txt')
  const [draftText, setDraftText] = useState('')
  const [draftCategory, setDraftCategory] = useState<FileCategory>('note')
  const [draftVisibility, setDraftVisibility] = useState<FileVisibility>('private')
  const [preview, setPreview] = useState<{ name: string; text: string; notice: string } | null>(null)
  const [pending, setPending] = useState<{ name: string; text: string; base64: string; binary: boolean } | null>(null)
  const [confirmId, setConfirmId] = useState('')
  const [backupPreview, setBackupPreview] = useState('')
  const [editName, setEditName] = useState('')
  const [editTags, setEditTags] = useState('')
  const [editText, setEditText] = useState('')
  const [versionFileId, setVersionFileId] = useState('')
  const [versions, setVersions] = useState<{ id: string; name: string; content_text: string | null; created_at: number }[]>([])

  const refresh = async () => {
    const user = await refreshSession()
    setSignedIn(Boolean(user))
    if (!user) {
      setServerReady(false)
      setLocalFiles(loadLocalFiles())
      return
    }
    const params = new URLSearchParams()
    if (visibility !== 'All') params.set('visibility', visibility)
    if (category !== 'All') params.set('category', category)
    if (query.trim()) params.set('q', query.trim())
    const result = await api<{ files: ServerFile[] }>(`/api/files?${params.toString()}`)
    if (!result.ok) {
      setServerReady(false)
      setStatus(result.error)
      setLocalFiles(loadLocalFiles())
      return
    }
    setServerReady(true)
    setFiles(result.data.files)
  }

  useEffect(() => {
    void refresh()
  }, [])

  const visibleLocal = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return localFiles.filter((file) => {
      if (category !== 'All' && file.category !== category) return false
      if (visibility !== 'All' && file.visibility !== visibility) return false
      if (needle && !`${file.name} ${file.tags.join(' ')}`.toLowerCase().includes(needle)) return false
      return true
    })
  }, [localFiles, query, category, visibility])

  const warn = (text: string, company: boolean) => {
    const pii = findPii(text)
    const sensitive = sensitiveNudge(text)
    if (pii.length || sensitive || company) {
      setStatus(sensitive || (pii.length ? `This looks like ${pii.map((hit) => hit.kind).join(', ')}. Do not save passwords, API keys, SSNs, brokerage logins, or street addresses.` : 'Company visibility shares this file with your company. Confirm it has no passwords, API keys, SSNs, brokerage logins, or street addresses.'))
      return true
    }
    return false
  }

  const saveDraft = async (force = false) => {
    if (!draftText.trim()) {
      setStatus('Enter text to save.')
      return
    }
    if (!force && warn(draftText, draftVisibility === 'company')) return
    if (!signedIn || !serverReady) {
      saveLocalFile({ name: draftName, contentText: draftText, category: draftCategory, visibility: 'private', tags: [] })
      setLocalFiles(loadLocalFiles())
      setStatus('Saved a local-only text draft in this browser. Sign in to store files on the server.')
      return
    }
    const result = await api<{ file: ServerFile }>('/api/files', {
      method: 'POST',
      body: { name: draftName, contentText: draftText, category: draftCategory, visibility: draftVisibility },
    })
    setStatus(result.ok ? `Saved ${result.data.file.name}.` : result.error)
    if (result.ok) {
      setDraftText('')
      await refresh()
    }
  }

  const readFile = async (file: File) => {
    const binary = !/\.(txt|md|json|csv|gpx|py|ts|tsx|js|jsx|html|css|sh|c|cpp|h|rs|go|java|cs|sql|swift|kt|xml|yaml|yml)$/i.test(file.name)
    if (binary) {
      const buffer = await file.arrayBuffer()
      const bytes = new Uint8Array(buffer)
      let binaryText = ''
      bytes.forEach((byte) => { binaryText += String.fromCharCode(byte) })
      setPending({ name: file.name, text: '', base64: btoa(binaryText), binary: true })
      setPreview({ name: file.name, text: '', notice: 'Binary file selected. It will be stored for download only. HTML and SVG are never rendered.' })
      return
    }
    const text = await file.text()
    setPending({ name: file.name, text, base64: '', binary: false })
    setPreview({ name: file.name, text: text.slice(0, 4000), notice: 'Plain-text preview. HTML, SVG, and scripts are not rendered.' })
  }

  const savePending = async (force = false) => {
    if (!pending) return
    if (!force && !pending.binary && warn(pending.text, draftVisibility === 'company')) return
    if (!signedIn || !serverReady) {
      if (pending.binary) {
        setStatus('Binary files need a signed-in server account. Local fallback stores small text drafts only.')
        return
      }
      saveLocalFile({ name: pending.name, contentText: pending.text, category: draftCategory, visibility: 'private', tags: [] })
      setLocalFiles(loadLocalFiles())
      setStatus('Saved a local-only copy in this browser.')
      return
    }
    const result = await api<{ file: ServerFile }>('/api/files', {
      method: 'POST',
      body: pending.binary
        ? { name: pending.name, contentBase64: pending.base64, category: draftCategory, visibility: draftVisibility }
        : { name: pending.name, contentText: pending.text, category: draftCategory, visibility: draftVisibility },
    })
    setStatus(result.ok ? `Saved ${result.data.file.name}.` : result.error)
    if (result.ok) await refresh()
  }

  const routePending = (action: string) => {
    if (!pending || pending.binary) {
      setStatus('Choose a text file first.')
      return
    }
    if (action === 'notes') {
      const saved = saveNote({ title: pending.name.slice(0, 80), body: pending.text.slice(0, 2000), category: 'Ideas', author: 'User', pinned: false, sourceRef: 'files' })
      setStatus(typeof saved === 'string' ? saved : 'Imported the file into Notes.')
      return
    }
    if (action === 'pack') {
      const parsed = parseLessonPack(pending.text)
      if (!parsed.ok) {
        setStatus(parsed.error)
        return
      }
      const installed = installLessonPack(parsed.pack)
      setStatus(installed.error ?? `Installed lesson pack ${parsed.pack.title}.`)
      return
    }
    if (action === 'announce') {
      const parsed = parseAnnouncementFeed(pending.text)
      setStatus(parsed.ok ? 'Announcement feed is valid. Open Messages to import it as the platform owner.' : parsed.error)
      return
    }
    if (action === 'code') {
      window.location.hash = '#/lab'
      return
    }
    if (action === 'backup') {
      try {
        const parsed = JSON.parse(pending.text) as { format?: string; version?: number }
        if (parsed.format !== 'gantryvane-workspace-backup' || parsed.version !== 1) {
          setStatus('That JSON is not a GantryVane workspace backup.')
          return
        }
        setBackupPreview(pending.text)
        setStatus('Workspace backup preview is ready. Restore only after you review it.')
      } catch {
        setStatus('Backup JSON could not be read.')
      }
    }
  }

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Import, Export & Save Hub.</strong> {serverReady ? 'Signed-in files stay on the server and are scoped to you or your company.' : 'Local-only fallback: small text drafts stay in this browser until you sign in to the server.'}
      </div>
      <p className="muted">Do not upload passwords, API keys, SSNs, brokerage logins, or real street addresses. Executables are rejected. HTML and SVG are stored for download and never rendered.</p>

      <section
        className="panel stack"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault()
          const file = event.dataTransfer.files[0]
          if (file) void readFile(file)
        }}
      >
        <h2 style={{ margin: 0 }}>Import a file</h2>
        <p className="muted">Drop a file here, or choose one. Safe types include text, code, JSON, CSV, images, and PDF.</p>
        <input type="file" onChange={(event) => { const file = event.target.files?.[0]; if (file) void readFile(file) }} />
        {pending && (
          <div className="stack">
            <strong>{pending.name}</strong>
            <div className="row">
              <button className="primary" onClick={() => void savePending()}>Save to Files</button>
              <button className="ghost" onClick={() => routePending('notes')}>Import to Notes</button>
              <button className="ghost" onClick={() => routePending('pack')}>Install as Lesson Pack</button>
              <button className="ghost" onClick={() => routePending('announce')}>Import Announcements</button>
              {CODE_EXT.has(pending.name.split('.').pop()?.toLowerCase() || '') && <button className="ghost" onClick={() => routePending('code')}>Open in Programming</button>}
              <button className="ghost" onClick={() => routePending('backup')}>Restore Workspace Backup</button>
            </div>
          </div>
        )}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Save text in the app</h2>
        <label className="field">File name<input value={draftName} onChange={(event) => setDraftName(event.target.value.slice(0, 80))} /></label>
        <label className="field">Text<textarea value={draftText} onChange={(event) => setDraftText(event.target.value.slice(0, 20000))} /></label>
        <div className="row">
          <select value={draftCategory} onChange={(event) => setDraftCategory(event.target.value as FileCategory)}>
            {FILE_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select value={draftVisibility} onChange={(event) => setDraftVisibility(event.target.value as FileVisibility)}>
            <option value="private">Private</option>
            <option value="company">Company</option>
          </select>
          <button className="primary" onClick={() => void saveDraft()}>Save to Files</button>
          <button className="ghost" onClick={() => void saveDraft(true)}>Save anyway</button>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Saved files</h2>
        <div className="row">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search files" />
          <select value={category} onChange={(event) => setCategory(event.target.value as 'All' | FileCategory)}>
            <option value="All">All categories</option>
            {FILE_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select value={visibility} onChange={(event) => setVisibility(event.target.value as 'All' | FileVisibility)}>
            <option value="All">All visibility</option>
            <option value="private">Private</option>
            <option value="company">Company</option>
          </select>
          <button className="ghost" onClick={() => void refresh()}>Apply filters</button>
        </div>
        {serverReady && files.map((file) => (
          <article className="card stack" key={file.id}>
            <strong>{file.name}</strong>
            <span className="muted">{file.category} · {file.visibility} · {file.sizeBytes} bytes · {file.sha256.slice(0, 12)}</span>
            <div className="row">
              <button className="ghost" onClick={() => {
                void api<{ preview: string; notice: string; file: ServerFile }>(`/api/files/${file.id}`).then((result) => {
                  if (!result.ok) { setStatus(result.error); return }
                  setPreview({ name: result.data.file.name, text: result.data.preview, notice: result.data.notice })
                  setEditName(result.data.file.name)
                  setEditTags(result.data.file.tags.join(', '))
                  setEditText(result.data.preview)
                  setVersionFileId(result.data.file.id)
                })
              }}>Preview</button>
              <button className="ghost" onClick={() => {
                void fetch(apiUrl(`/api/files/${file.id}/download`), { credentials: 'include', headers: authHeaders() }).then(async (response) => {
                  if (!response.ok) { setStatus('Download failed.'); return }
                  downloadBlob(file.name, await response.blob())
                })
              }}>Download</button>
              <button className="ghost" onClick={() => {
                void api(`/api/files/${file.id}`, { method: 'PATCH', body: { visibility: file.visibility === 'company' ? 'private' : 'company' } }).then((result) => {
                  setStatus(result.ok ? 'Visibility updated.' : result.error)
                  if (result.ok) void refresh()
                })
              }}>{file.visibility === 'company' ? 'Make Private' : 'Make Company'}</button>
              <button className="ghost" onClick={() => {
                setVersionFileId(file.id)
                void api<{ versions: { id: string; name: string; content_text: string | null; created_at: number }[] }>(`/api/files/${file.id}/versions`).then((result) => {
                  if (!result.ok) { setStatus(result.error); return }
                  setVersions(result.data.versions)
                  setStatus(result.data.versions.length ? `Loaded ${result.data.versions.length} saved versions.` : 'No earlier versions yet. Edit the text to create one.')
                })
              }}>Version history</button>
              <button className="ghost" onClick={() => setConfirmId(file.id)}>Delete</button>
            </div>
            {confirmId === file.id && (
              <div className="row">
                <span>Delete {file.name}?</span>
                <button className="primary" onClick={() => {
                  void api(`/api/files/${file.id}`, { method: 'DELETE' }).then((result) => {
                    setConfirmId('')
                    setStatus(result.ok ? 'File deleted.' : result.error)
                    if (result.ok) void refresh()
                  })
                }}>Confirm delete</button>
                <button className="ghost" onClick={() => setConfirmId('')}>Cancel</button>
              </div>
            )}
          </article>
        ))}
        {visibleLocal.map((file) => (
          <article className="card stack" key={file.id}>
            <strong>{file.name}</strong>
            <span className="muted">Local-only · {file.category}</span>
            <div className="row">
              <button className="ghost" onClick={() => setPreview({ name: file.name, text: file.contentText, notice: 'Local-only preview.' })}>Preview</button>
              <button className="ghost" onClick={() => downloadBlob(file.name, new Blob([file.contentText], { type: 'text/plain' }))}>Download</button>
              <button className="ghost" onClick={() => { deleteLocalFile(file.id); setLocalFiles(loadLocalFiles()) }}>Delete</button>
            </div>
          </article>
        ))}
      </section>

      {preview && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Preview · {preview.name}</h2>
          <p className="muted">{preview.notice}</p>
          <pre className="console">{preview.text || 'No inline preview.'}</pre>
          {serverReady && (
            <div className="stack">
              <div className="row">
                <input value={editName} onChange={(event) => setEditName(event.target.value.slice(0, 80))} />
                <input value={editTags} onChange={(event) => setEditTags(event.target.value.slice(0, 80))} placeholder="tags" />
                <button className="ghost" onClick={() => {
                  const current = files.find((file) => file.name === preview.name) ?? files[0]
                  if (!current) return
                  void api(`/api/files/${current.id}`, { method: 'PATCH', body: { name: editName, tags: editTags.split(',').map((item) => item.trim()).filter(Boolean) } }).then((result) => {
                    setStatus(result.ok ? 'File details updated.' : result.error)
                    if (result.ok) void refresh()
                  })
                }}>Save name and tags</button>
              </div>
              <label className="field">Edit text<textarea value={editText || preview.text} onChange={(event) => setEditText(event.target.value.slice(0, 20000))} /></label>
              <button className="ghost" onClick={() => {
                const current = files.find((file) => file.name === preview.name) ?? files.find((file) => file.id === versionFileId)
                if (!current) return
                void api(`/api/files/${current.id}`, { method: 'PATCH', body: { contentText: editText || preview.text } }).then((result) => {
                  setStatus(result.ok ? 'Saved a new text version. The previous text is in version history.' : result.error)
                  if (result.ok) {
                    setPreview({ ...preview, text: editText || preview.text })
                    void refresh()
                  }
                })
              }}>Save text version</button>
            </div>
          )}
        </section>
      )}

      {versionFileId && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>File version history</h2>
          <p className="muted">Restore snapshots the current text first, so a restore can be undone.</p>
          {versions.map((version) => (
            <article className="card stack" key={version.id}>
              <strong>{version.name} · {new Date(version.created_at).toLocaleString()}</strong>
              <pre className="console">{(version.content_text || '').slice(0, 800)}</pre>
              <button className="ghost" onClick={() => {
                void api(`/api/files/${versionFileId}/versions/${version.id}/restore`, { method: 'POST', body: {} }).then((result) => {
                  setStatus(result.ok ? 'Restored that file version.' : result.error)
                  if (result.ok) void refresh()
                })
              }}>Restore Version</button>
            </article>
          ))}
        </section>
      )}

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Workspace backup</h2>
        <div className="row">
          <button className="primary" onClick={() => {
            if (!serverReady) { setStatus('Sign in to export a server workspace backup.'); return }
            void api<Record<string, unknown>>('/api/files/export/workspace').then((result) => {
              if (!result.ok) { setStatus(result.error); return }
              downloadBlob('gantryvane-workspace-backup.json', new Blob([JSON.stringify(result.data, null, 2)], { type: 'application/json' }))
              setStatus('Workspace backup downloaded.')
            })
          }}>Export Workspace Backup (.json)</button>
          <button className="ghost" onClick={() => {
            const rows = serverReady ? files : visibleLocal
            const csv = ['name,category,visibility', ...rows.map((file) => [csvSafe(file.name), csvSafe(file.category), csvSafe(file.visibility)].join(','))].join('\n')
            downloadBlob('gantryvane-files.csv', new Blob([csv], { type: 'text/csv' }))
          }}>Export file list CSV</button>
          <button className="ghost" onClick={() => {
            const text = (serverReady ? files : visibleLocal).map((file) => `${file.name} · ${file.category} · ${file.visibility}`).join('\n')
            downloadBlob('gantryvane-files.txt', new Blob([text], { type: 'text/plain' }))
          }}>Export plain-text list</button>
        </div>
        {backupPreview && (
          <div className="stack">
            <pre className="console">{backupPreview.slice(0, 1500)}</pre>
            <button className="primary" onClick={() => {
              if (!serverReady) { setStatus('Sign in before restoring a workspace backup.'); return }
              const backup = JSON.parse(backupPreview) as unknown
              void api<{ preview: { notes: number; lessons: number; files: number } }>('/api/files/import/workspace', { method: 'POST', body: { dryRun: true, backup } }).then((previewResult) => {
                if (!previewResult.ok) { setStatus(previewResult.error); return }
                setStatus(`Preview: ${previewResult.data.preview.notes} notes, ${previewResult.data.preview.lessons} lessons, ${previewResult.data.preview.files} files.`)
                void api('/api/files/import/workspace', { method: 'POST', body: { backup } }).then((result) => {
                  setStatus(result.ok ? 'Workspace backup restored.' : result.error)
                  if (result.ok) void refresh()
                })
              })
            }}>Restore after preview</button>
          </div>
        )}
      </section>
      {status && <p>{status}</p>}
    </div>
  )
}

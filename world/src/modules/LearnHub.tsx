import { useMemo, useState } from 'react'
import { recordEvent } from '../lib/aiLog'
import {
  LEARN_CATEGORIES,
  addStarterLessons,
  clearLearned,
  exportKnowledgePack,
  importKnowledgePack,
  learnedProblem,
  loadLearned,
  parseKeywords,
  saveLearned,
  upsertLearned,
  type LearnCategory,
  type LearnedEntry,
} from '../lib/learning'
import {
  CURATED_PACKS,
  exportLessonPack,
  installLessonPack,
  lessonPackPrompt,
  loadInstalledPackIds,
  packProgress,
  parseLessonPack,
  uninstallLessonPack,
  type LessonPack,
} from '../lib/lessonPacks'
import { piiNudge } from '../lib/messages'
import { api, refreshSession } from '../lib/api'

const EMPTY = {
  title: '',
  keywords: '',
  answer: '',
  category: 'General' as LearnCategory,
  source: '',
}

export function LearnHub() {
  const [entries, setEntries] = useState<LearnedEntry[]>(() => loadLearned())
  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'All' | LearnCategory>('All')
  const [status, setStatus] = useState('')
  const [previewId, setPreviewId] = useState('')
  const [packPaste, setPackPaste] = useState('')
  const [packPreview, setPackPreview] = useState<LessonPack | null>(null)
  const [packTopic, setPackTopic] = useState('orbital time dilation classroom pack')
  const [packPrompt, setPackPrompt] = useState('')
  const progress = packProgress()
  const installedIds = loadInstalledPackIds()

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return entries.filter((entry) => {
      if (category !== 'All' && entry.category !== category) return false
      if (!needle) return true
      return `${entry.title} ${entry.keywords.join(' ')} ${entry.answer} ${entry.source}`.toLowerCase().includes(needle)
    })
  }, [entries, query, category])

  const refresh = (next = loadLearned()) => setEntries(next)

  const saveForm = () => {
    const keywords = parseKeywords(form.keywords)
    const problem = learnedProblem({ title: form.title, keywords, answer: form.answer, source: form.source })
    if (problem) {
      setStatus(problem)
      return
    }
    const current = editingId ? entries.find((entry) => entry.id === editingId) : undefined
    const title = form.title.trim()
    const answer = form.answer.trim()
    upsertLearned({
      id: editingId || undefined,
      title,
      keywords,
      answer,
      category: form.category,
      source: form.source.trim(),
      enabled: current?.enabled ?? true,
    })
    refresh()
    recordEvent('Learning', 'Learn', `Saved lesson ${title}.`)
    setForm(EMPTY)
    setEditingId('')
    setStatus(editingId ? 'Updated the learned entry.' : 'Saved the learned entry in this browser.')
    void refreshSession().then((user) => {
      if (!user) return
      void api('/api/lessons', { method: 'POST', body: { question: title, answer, tags: keywords } }).then((result) => {
        if (result.ok) setStatus('Saved the lesson in this browser and on the server.')
      })
    })
  }

  const downloadText = (filename: string, text: string) => {
    const blob = new Blob([text], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  const downloadPack = () => {
    downloadText('gantryvane-knowledge-pack.json', exportKnowledgePack())
    setStatus('Exported the local knowledge pack.')
  }

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Local Memory & Custom Q&A Trainer — Not Live Neural-Weight Retraining.</strong> Taught notes stay in this browser and are retrieved by keyword match. This is not model fine-tuning.
      </div>
      <div className="banner">
        Privacy reminder: do not put passwords, SSNs, account numbers, API keys, or sensitive personal data into taught notes.
      </div>

      <section className="panel stack" id="lesson-packs">
        <h2 style={{ margin: 0 }}>Curated Lesson Packs</h2>
        <p>{progress.installed} / {progress.total} packs installed · {progress.active} active pack lessons in local memory.</p>
        <p className="muted">Installing a pack writes Q&A lessons into Teach GantryVane memory. Chat and Grok Bridge can retrieve them by keyword. This is not model retraining.</p>
        {CURATED_PACKS.map((pack) => {
          const installed = installedIds.includes(pack.id)
          return (
            <article className="card stack" key={pack.id}>
              <strong>{pack.title}</strong>
              <span className="muted">{pack.lessons.length} lessons · {installed ? 'Installed' : 'Not installed'}</span>
              <p style={{ margin: 0 }}>{pack.summary}</p>
              <div className="row">
                <button className="ghost" onClick={() => setPreviewId(previewId === pack.id ? '' : pack.id)}>{previewId === pack.id ? 'Hide lessons' : 'Preview Lessons'}</button>
                <button className="primary" onClick={() => {
                  const result = installLessonPack(pack)
                  refresh()
                  recordEvent('Learning', 'Learn', `Installed lesson pack ${pack.title}.`)
                  setStatus(result.error ?? (result.added ? `Installed ${pack.title}. Added ${result.added} lesson${result.added === 1 ? '' : 's'}.` : `${pack.title} was already installed.`))
                  void refreshSession().then((user) => {
                    if (!user) return
                    void api('/api/lessons/install-pack', { method: 'POST', body: { packId: pack.id } })
                  })
                }}>Install Pack</button>
                <button className="ghost" onClick={() => {
                  const removed = uninstallLessonPack(pack.id)
                  refresh()
                  setStatus(removed ? `Uninstalled ${pack.title}.` : `${pack.title} was not installed.`)
                }}>Uninstall Pack</button>
                <button className="ghost" onClick={() => {
                  downloadText(`gantryvane-lesson-pack-${pack.id}.json`, exportLessonPack(pack))
                  setStatus(`Exported ${pack.title}.`)
                }}>Export pack JSON</button>
              </div>
              {previewId === pack.id && pack.lessons.map((lesson) => (
                <div className="stack" key={lesson.id}>
                  <strong>{lesson.title}</strong>
                  <span className="evidence-badge">{lesson.stance}</span>
                  <span className="muted">{lesson.keywords.join(', ')}</span>
                  <p style={{ margin: 0 }}>{lesson.answer}</p>
                </div>
              ))}
            </article>
          )
        })}
        <button className="ghost" onClick={() => {
          downloadText('gantryvane-all-lessons.json', exportKnowledgePack())
          setStatus('Exported all local lessons.')
        }}>Export all lessons JSON</button>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Paste / Import Custom Lesson Pack</h2>
        <p className="muted">Strict JSON schema check. Preview the lesson count before import. Do not paste private personal data.</p>
        <textarea value={packPaste} onChange={(event) => { setPackPaste(event.target.value); setPackPreview(null) }} placeholder="Paste a gantryvane-lesson-pack JSON file" />
        {piiNudge(packPaste) && <p className="banner warn">{piiNudge(packPaste)}</p>}
        <div className="row">
          <button className="ghost" onClick={() => {
            const parsed = parseLessonPack(packPaste)
            if (!parsed.ok) { setPackPreview(null); setStatus(parsed.error); return }
            setPackPreview(parsed.pack)
            setStatus(`Preview: ${parsed.pack.lessons.length} lesson${parsed.pack.lessons.length === 1 ? '' : 's'} in “${parsed.pack.title}”.`)
          }}>Preview import count</button>
          <button className="primary" onClick={() => {
            const parsed = packPreview ? { ok: true as const, pack: packPreview } : parseLessonPack(packPaste)
            if (!parsed.ok) { setStatus(parsed.error); return }
            const result = installLessonPack(parsed.pack)
            refresh()
            setStatus(result.error ?? `Imported ${parsed.pack.title}. Added ${result.added} lesson${result.added === 1 ? '' : 's'}.`)
          }}>Import custom pack</button>
        </div>
        {packPreview && <p>Ready to import {packPreview.lessons.length} lessons from {packPreview.title}.</p>}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Request New Lesson Pack from Grok Bot</h2>
        <p className="muted">This only builds a copy-ready prompt. It does not call a live Grok API.</p>
        <label className="field">Topic<input value={packTopic} onChange={(event) => setPackTopic(event.target.value.slice(0, 120))} /></label>
        <div className="row">
          <button className="primary" onClick={() => setPackPrompt(lessonPackPrompt(packTopic))}>Generate pack prompt</button>
          <button className="ghost" onClick={() => {
            if (!packPrompt) { setStatus('Generate the pack prompt first.'); return }
            void navigator.clipboard.writeText(packPrompt).then(() => setStatus('Pack prompt copied.')).catch(() => setStatus('Copy failed. Select the prompt and copy it manually.'))
          }}>Copy prompt</button>
        </div>
        {packPrompt && <pre className="console">{packPrompt}</pre>}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>{editingId ? 'Edit learned entry' : 'Teach GantryVane'}</h2>
        <label className="field">Title<input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} /></label>
        <label className="field">Trigger Keywords / Phrases<input value={form.keywords} onChange={(event) => setForm((current) => ({ ...current, keywords: event.target.value }))} placeholder="comma-separated phrases" /></label>
        <label className="field">Answer / Guidance<textarea value={form.answer} onChange={(event) => setForm((current) => ({ ...current, answer: event.target.value }))} /></label>
        <label className="field">
          Category
          <select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value as LearnCategory }))}>
            {LEARN_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="field">Source / Note<input value={form.source} onChange={(event) => setForm((current) => ({ ...current, source: event.target.value }))} /></label>
        <div className="row">
          <button className="primary" onClick={saveForm}>{editingId ? 'Save changes' : 'Save lesson'}</button>
          {editingId && <button className="ghost" onClick={() => { setEditingId(''); setForm(EMPTY) }}>Cancel edit</button>}
          <button
            className="ghost"
            onClick={() => {
              const added = addStarterLessons()
              refresh()
              setStatus(added ? `Added ${added} starter lesson${added === 1 ? '' : 's'}.` : 'Starter lessons are already in local memory.')
            }}
          >
            One-Click Starter Lessons
          </button>
        </div>
        {status && <p className="muted">{status}</p>}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Manage Learned Entries</h2>
        <div className="row">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search learned entries" />
          <select value={category} onChange={(event) => setCategory(event.target.value as 'All' | LearnCategory)}>
            <option value="All">All categories</option>
            {LEARN_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        <div className="row">
          <button className="ghost" onClick={downloadPack}>Export JSON</button>
          <label className="ghost file-btn">
            Import JSON
            <input
              type="file"
              accept="application/json,.json"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (!file) return
                if (file.size > 200_000) {
                  setStatus('That knowledge pack is larger than the 200 KB local limit.')
                  return
                }
                void file.text().then((raw) => {
                  const result = importKnowledgePack(raw)
                  refresh()
                  setStatus(result.error ?? `Imported ${result.added} entr${result.added === 1 ? 'y' : 'ies'}.`)
                })
              }}
            />
          </label>
          <button
            className="ghost"
            onClick={() => {
              clearLearned()
              localStorage.removeItem('fl-lesson-packs')
              refresh([])
              setStatus('Cleared learned data from this browser.')
            }}
          >
            Clear Learned Data
          </button>
        </div>
        {visible.length === 0 && <p className="muted">No learned entries match.</p>}
        {visible.map((entry) => (
          <article className="card stack" key={entry.id}>
            <strong>{entry.title}</strong>
            <span className="muted">{entry.category} · {entry.enabled ? 'Enabled' : 'Disabled'} · {entry.keywords.join(', ')}</span>
            <p style={{ margin: 0 }}>{entry.answer}</p>
            {entry.source && <span className="muted">{entry.source}</span>}
            <div className="row">
              <button
                className="ghost"
                onClick={() => {
                  saveLearned(entries.map((item) => (item.id === entry.id ? { ...item, enabled: !item.enabled, updatedAt: Date.now() } : item)))
                  refresh()
                }}
              >
                {entry.enabled ? 'Disable' : 'Enable'}
              </button>
              <button
                className="ghost"
                onClick={() => {
                  setEditingId(entry.id)
                  setForm({
                    title: entry.title,
                    keywords: entry.keywords.join(', '),
                    answer: entry.answer,
                    category: entry.category,
                    source: entry.source,
                  })
                }}
              >
                Edit
              </button>
              <button
                className="ghost"
                onClick={() => {
                  saveLearned(entries.filter((item) => item.id !== entry.id))
                  refresh()
                }}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Honest learning roadmap</h2>
        <p>Version 1 in the browser is custom Q&A memory, keyword retrieval, a feedback log, and JSON knowledge packs.</p>
        <p>The next step is a backend with retrieval and embeddings.</p>
        <p>Later, real model fine-tuning or RLHF could be considered. That is not done in version 1.</p>
      </section>
    </div>
  )
}

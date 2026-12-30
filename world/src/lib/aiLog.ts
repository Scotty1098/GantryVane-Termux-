import { cameraSecretProblem } from './cameras'
import { findPii, redactPii } from './pii'
import { loadJson, saveJson, uid } from './storage'

export const LOG_CATEGORIES = ['Chat', 'Learning', 'Village', 'Jobs', 'Wildlife', 'Globe', 'Space', 'Relay', 'Study', 'Notes', 'Civic'] as const
export type LogCategory = (typeof LOG_CATEGORIES)[number]

export const NOTE_CATEGORIES = ['Travel', 'Space', 'Village & Jobs', 'Learning', 'Research', 'Coding', 'Ideas'] as const
export type NoteCategory = (typeof NOTE_CATEGORIES)[number]

export type AiLogEntry = {
  id: string
  at: number
  category: LogCategory
  source: string
  message: string
  starred: boolean
}

export type LogSnapshot = {
  id: string
  name: string
  at: number
  entries: AiLogEntry[]
}

export type AiNote = {
  id: string
  title: string
  body: string
  category: NoteCategory
  author: 'AI' | 'User'
  createdAt: number
  updatedAt: number
  pinned: boolean
  sourceRef: string
}

const LOG_KEY = 'fl-ai-log'
const SNAP_KEY = 'fl-ai-log-snapshots'
const NOTE_KEY = 'fl-ai-notes'
const AUTO_KEY = 'fl-ai-notes-auto'
const MAX_LOG = 500
const MAX_NOTES = 200
const MAX_IMPORT = 220_000

function safeText(value: string): string {
  return redactPii(value).slice(0, 500)
}

export function loadLog(): AiLogEntry[] {
  return loadJson<AiLogEntry[]>(LOG_KEY, [])
}

export function loadSnapshots(): LogSnapshot[] {
  return loadJson<LogSnapshot[]>(SNAP_KEY, [])
}

export function loadNotes(): AiNote[] {
  return loadJson<AiNote[]>(NOTE_KEY, [])
}

export function autoNotesEnabled(): boolean {
  return loadJson<boolean>(AUTO_KEY, true)
}

export function setAutoNotes(enabled: boolean): void {
  saveJson(AUTO_KEY, enabled)
}

export function recordEvent(category: LogCategory, source: string, message: string): void {
  const clean = safeText(message.trim())
  if (!clean) return
  const current = loadLog()
  const last = current[0]
  if (last && last.category === category && last.message === clean && Date.now() - last.at < 4000) return
  const next: AiLogEntry = { id: uid('log'), at: Date.now(), category, source: source.slice(0, 40), message: clean, starred: false }
  saveJson(LOG_KEY, [next, ...current].slice(0, MAX_LOG))
}

export function addManualLog(category: LogCategory, message: string): string {
  if (!message.trim()) return 'Enter a log message.'
  if (findPii(message).length) return 'Do not log passwords, keys, card numbers, or account secrets.'
  const secret = cameraSecretProblem(message)
  if (secret) return secret
  recordEvent(category, 'Manual', message)
  return ''
}

export function toggleStar(id: string): AiLogEntry[] {
  const next = loadLog().map((entry) => (entry.id === id ? { ...entry, starred: !entry.starred } : entry))
  saveJson(LOG_KEY, next)
  return next
}

export function clearLog(): void {
  localStorage.removeItem(LOG_KEY)
}

export function saveSnapshot(name: string): string {
  const title = name.trim()
  if (!title || title.length > 60) return 'Enter a snapshot name up to 60 characters.'
  const snap: LogSnapshot = { id: uid('snap'), name: title, at: Date.now(), entries: loadLog() }
  saveJson(SNAP_KEY, [snap, ...loadSnapshots()].slice(0, 20))
  return ''
}

export function deleteSnapshot(id: string): void {
  saveJson(SNAP_KEY, loadSnapshots().filter((item) => item.id !== id))
}

function csvCell(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value
  return `"${safe.replaceAll('"', '""')}"`
}

export function exportLogJson(): string {
  return JSON.stringify({ format: 'gantryvane-ai-log', version: 1, entries: loadLog(), snapshots: loadSnapshots() }, null, 2)
}

export function exportLogMarkdown(): string {
  return ['# GantryVane AI Log', '', ...loadLog().map((entry) => `- ${new Date(entry.at).toISOString()} · ${entry.category} · ${entry.message}`)].join('\n')
}

export function exportLogCsv(): string {
  const rows = [['time', 'category', 'source', 'message', 'starred'], ...loadLog().map((entry) => [new Date(entry.at).toISOString(), entry.category, entry.source, entry.message, entry.starred ? 'yes' : 'no'])]
  return rows.map((row) => row.map(csvCell).join(',')).join('\n')
}

export function importLogJson(raw: string): string {
  if (raw.length > MAX_IMPORT) return 'That log file is too large.'
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return 'That file is not valid JSON.'
  }
  if (!parsed || typeof parsed !== 'object') return 'The log schema is not valid.'
  const pack = parsed as Record<string, unknown>
  if (pack.format !== 'gantryvane-ai-log' || pack.version !== 1 || !Array.isArray(pack.entries)) return 'The log schema is not valid.'
  if (pack.entries.length > MAX_LOG) return 'That log has too many entries.'
  const entries: AiLogEntry[] = []
  for (const item of pack.entries) {
    if (!item || typeof item !== 'object') return 'A log entry is not valid.'
    const entry = item as Record<string, unknown>
    if (!LOG_CATEGORIES.includes(entry.category as LogCategory) || typeof entry.message !== 'string' || entry.message.length > 500) return 'A log entry failed validation.'
    entries.push({
      id: typeof entry.id === 'string' ? entry.id : uid('log'),
      at: typeof entry.at === 'number' ? entry.at : Date.now(),
      category: entry.category as LogCategory,
      source: typeof entry.source === 'string' ? entry.source.slice(0, 40) : 'Import',
      message: safeText(entry.message),
      starred: entry.starred === true,
    })
  }
  saveJson(LOG_KEY, entries.slice(0, MAX_LOG))
  return ''
}

export function noteProblem(note: { title: string; body: string }): string {
  if (!note.title.trim() || !note.body.trim()) return 'Enter a note title and body.'
  if (note.title.length > 80 || note.body.length > 2000) return 'That note is too long.'
  if (findPii(`${note.title}\n${note.body}`).length) return 'Do not save passwords, account numbers, or sensitive personal info in notes.'
  const secret = cameraSecretProblem(`${note.title}\n${note.body}`)
  if (secret) return secret
  return ''
}

export function saveNote(input: Omit<AiNote, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): AiNote | string {
  const problem = noteProblem(input)
  if (problem) return problem
  const notes = loadNotes()
  const now = Date.now()
  if (input.id) {
    const next = notes.map((note) => (note.id === input.id ? { ...note, ...input, id: note.id, createdAt: note.createdAt, updatedAt: now } : note))
    saveJson(NOTE_KEY, next)
    return next.find((note) => note.id === input.id) ?? notes[0]
  }
  const created: AiNote = {
    id: uid('note'),
    title: input.title.trim(),
    body: input.body.trim(),
    category: input.category,
    author: input.author,
    createdAt: now,
    updatedAt: now,
    pinned: input.pinned,
    sourceRef: input.sourceRef.slice(0, 80),
  }
  saveJson(NOTE_KEY, [created, ...notes].slice(0, MAX_NOTES))
  recordEvent('Notes', input.author, `Saved note: ${created.title}`)
  return created
}

export function autoSaveNote(title: string, body: string, category: NoteCategory, sourceRef: string): void {
  if (!autoNotesEnabled()) return
  saveNote({ title, body, category, author: 'AI', pinned: false, sourceRef })
}

export function deleteNote(id: string): void {
  saveJson(NOTE_KEY, loadNotes().filter((note) => note.id !== id))
}

export function exportNotesJson(): string {
  return JSON.stringify({ format: 'gantryvane-ai-notes', version: 1, notes: loadNotes() }, null, 2)
}

export function exportNotesMarkdown(): string {
  return ['# GantryVane AI Notes', '', ...loadNotes().flatMap((note) => [`## ${note.title}`, '', note.body, ''])].join('\n')
}

export function exportNotesText(): string {
  return loadNotes().map((note) => `${note.title}\n${note.body}`).join('\n\n')
}

export function importNotesJson(raw: string): string {
  if (raw.length > MAX_IMPORT) return 'That notes file is too large.'
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return 'That file is not valid JSON.'
  }
  if (!parsed || typeof parsed !== 'object') return 'The notes schema is not valid.'
  const pack = parsed as Record<string, unknown>
  if (pack.format !== 'gantryvane-ai-notes' || pack.version !== 1 || !Array.isArray(pack.notes)) return 'The notes schema is not valid.'
  if (pack.notes.length > MAX_NOTES) return 'That notes file has too many entries.'
  const notes: AiNote[] = []
  for (const item of pack.notes) {
    if (!item || typeof item !== 'object') return 'A note is not valid.'
    const note = item as Record<string, unknown>
    if (typeof note.title !== 'string' || typeof note.body !== 'string' || noteProblem({ title: note.title, body: note.body })) return 'A note failed validation.'
    if (!NOTE_CATEGORIES.includes(note.category as NoteCategory)) return 'A note category is not valid.'
    notes.push({
      id: typeof note.id === 'string' ? note.id : uid('note'),
      title: note.title.trim(),
      body: note.body.trim(),
      category: note.category as NoteCategory,
      author: note.author === 'AI' ? 'AI' : 'User',
      createdAt: typeof note.createdAt === 'number' ? note.createdAt : Date.now(),
      updatedAt: Date.now(),
      pinned: note.pinned === true,
      sourceRef: typeof note.sourceRef === 'string' ? note.sourceRef.slice(0, 80) : '',
    })
  }
  saveJson(NOTE_KEY, notes)
  return ''
}

export function chatNoteRequest(text: string): string | null {
  const match = text.trim().match(/^(?:save a note|save note|take a note|note that)\s*:?\s+(.+)$/i)
  return match?.[1]?.trim() || null
}

export function backupBundle(): { log: AiLogEntry[]; snapshots: LogSnapshot[]; notes: AiNote[] } {
  return { log: loadLog(), snapshots: loadSnapshots(), notes: loadNotes() }
}

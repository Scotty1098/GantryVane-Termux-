import { findPii } from './pii'
import { loadJson, saveJson, uid } from './storage'

export const LEARN_CATEGORIES = ['Engineering', 'Coding', 'Security', 'Business', 'General'] as const
export type LearnCategory = (typeof LEARN_CATEGORIES)[number]

export type LearnedEntry = {
  id: string
  title: string
  keywords: string[]
  answer: string
  category: LearnCategory
  source: string
  enabled: boolean
  createdAt: number
  updatedAt: number
}

export type KnowledgePack = {
  format: 'gantryvane-knowledge-pack'
  version: 1
  entries: LearnedEntry[]
}

const LEARN_KEY = 'fl-learned'
const FEEDBACK_KEY = 'fl-chat-feedback'
const MAX_PACK_BYTES = 200_000
const MAX_ENTRIES = 200

export const STARTER_LESSONS: Omit<LearnedEntry, 'id' | 'createdAt' | 'updatedAt' | 'enabled'>[] = [
  {
    title: 'Python EV Battery Thermal Monitor (Defensive Plan)',
    keywords: ['ev battery thermal monitor', 'battery thermal plan', 'python thermal monitor'],
    answer: 'Defensive plan only: read sample pack temperature and state of charge, flag a rising temperature trend, and stop the sample loop if a threshold is crossed. Log the event locally. Do not send commands to a real battery, charger, or vehicle. Build and run any Python monitor on your own machine with sample files, not live hardware.',
    category: 'Engineering',
    source: 'Starter lesson',
  },
  {
    title: 'Defensive Coding Quick Checklist',
    keywords: ['defensive coding checklist', 'secure coding checklist', 'coding safety checklist'],
    answer: 'Check for hardcoded secrets, unsafe eval, innerHTML with untrusted text, SQL built by string concatenation, and missing input bounds. Prefer parameterized queries, textContent, and least privilege. This checklist is defensive guidance only.',
    category: 'Security',
    source: 'Starter lesson',
  },
  {
    title: 'Safe PID Tuning Basics',
    keywords: ['safe pid tuning', 'pid tuning basics', 'pid basics'],
    answer: 'Start with a small proportional gain, add a little damping, and raise integral gain slowly. Watch for oscillation, actuator saturation, and sensor noise. Keep a manual stop and conservative limits. These are educational notes, not a certified controller design.',
    category: 'Engineering',
    source: 'Starter lesson',
  },
]

export function loadLearned(): LearnedEntry[] {
  return loadJson<LearnedEntry[]>(LEARN_KEY, [])
}

export function saveLearned(entries: LearnedEntry[]): void {
  saveJson(LEARN_KEY, entries)
}

export function parseKeywords(value: string): string[] {
  return [...new Set(value.split(',').map((item) => item.trim().toLowerCase()).filter(Boolean))]
}

export function learnedProblem(entry: { title: string; keywords: string[]; answer: string; source: string }): string {
  if (!entry.title.trim() || !entry.answer.trim() || entry.keywords.length === 0) {
    return 'Enter a title, at least one trigger phrase, and an answer.'
  }
  if (entry.title.length > 120 || entry.answer.length > 4000 || entry.source.length > 240) {
    return 'That lesson is too long for local memory.'
  }
  if (entry.keywords.some((item) => item.length < 3 || item.length > 80)) {
    return 'Each trigger phrase must be 3 to 80 characters.'
  }
  const hits = findPii(`${entry.title}\n${entry.keywords.join(' ')}\n${entry.answer}\n${entry.source}`)
  if (hits.length) return 'Do not put passwords, SSNs, account numbers, API keys, or other sensitive personal data into taught notes.'
  if (/\b(?:api[_-]?key|secret|token)\b\s*[:=]/i.test(`${entry.answer} ${entry.source}`)) {
    return 'Do not put passwords, SSNs, account numbers, API keys, or other sensitive personal data into taught notes.'
  }
  return ''
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function phraseMatches(query: string, phrase: string): boolean {
  const needle = normalize(phrase)
  const hay = normalize(query)
  if (!needle || !hay) return false
  if (needle.length < 4 && hay !== needle) return false
  return ` ${hay} `.includes(` ${needle} `)
}

export function matchLearned(query: string, entries = loadLearned()): LearnedEntry | null {
  const enabled = entries.filter((entry) => entry.enabled)
  let best: LearnedEntry | null = null
  let bestLength = 0
  for (const entry of enabled) {
    for (const keyword of entry.keywords) {
      if (!phraseMatches(query, keyword)) continue
      const length = normalize(keyword).length
      if (length > bestLength) {
        best = entry
        bestLength = length
      }
    }
  }
  return best
}

export function formatLearnedReply(entry: LearnedEntry): string {
  return `${entry.answer}\n\nLearned from your local memory: ${entry.title}`
}

export function upsertLearned(input: Omit<LearnedEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): LearnedEntry {
  const entries = loadLearned()
  const now = Date.now()
  if (input.id) {
    const next = entries.map((entry) => (entry.id === input.id ? { ...entry, ...input, id: entry.id, createdAt: entry.createdAt, updatedAt: now } : entry))
    saveLearned(next)
    return next.find((entry) => entry.id === input.id) ?? entries[0]
  }
  const created: LearnedEntry = {
    id: uid('learn'),
    title: input.title.trim(),
    keywords: input.keywords,
    answer: input.answer.trim(),
    category: input.category,
    source: input.source.trim(),
    enabled: input.enabled,
    createdAt: now,
    updatedAt: now,
  }
  saveLearned([created, ...entries].slice(0, MAX_ENTRIES))
  return created
}

export function addStarterLessons(): number {
  const entries = loadLearned()
  const missing = STARTER_LESSONS.filter((lesson) => !entries.some((entry) => entry.title === lesson.title))
  if (!missing.length) return 0
  const now = Date.now()
  saveLearned([
    ...missing.map((lesson) => ({ ...lesson, id: uid('learn'), enabled: true, createdAt: now, updatedAt: now })),
    ...entries,
  ])
  return missing.length
}

export function exportKnowledgePack(): string {
  const pack: KnowledgePack = { format: 'gantryvane-knowledge-pack', version: 1, entries: loadLearned() }
  return JSON.stringify(pack, null, 2)
}

function isCategory(value: unknown): value is LearnCategory {
  return typeof value === 'string' && (LEARN_CATEGORIES as readonly string[]).includes(value)
}

function readEntry(value: unknown): LearnedEntry | null {
  if (!value || typeof value !== 'object') return null
  const item = value as Record<string, unknown>
  if (typeof item.title !== 'string' || typeof item.answer !== 'string' || !Array.isArray(item.keywords)) return null
  if (!item.keywords.every((keyword) => typeof keyword === 'string')) return null
  const entry: LearnedEntry = {
    id: typeof item.id === 'string' ? item.id : uid('learn'),
    title: item.title,
    keywords: parseKeywords(item.keywords.join(',')),
    answer: item.answer,
    category: isCategory(item.category) ? item.category : 'General',
    source: typeof item.source === 'string' ? item.source : '',
    enabled: item.enabled !== false,
    createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
    updatedAt: Date.now(),
  }
  return learnedProblem(entry) ? null : entry
}

export function importKnowledgePack(raw: string): { added: number; error?: string } {
  if (raw.length > MAX_PACK_BYTES) return { added: 0, error: 'That knowledge pack is larger than the 200 KB local limit.' }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { added: 0, error: 'That file is not valid JSON.' }
  }
  if (!parsed || typeof parsed !== 'object') return { added: 0, error: 'The knowledge pack schema is not valid.' }
  const pack = parsed as Record<string, unknown>
  if (pack.format !== 'gantryvane-knowledge-pack' || pack.version !== 1 || !Array.isArray(pack.entries)) {
    return { added: 0, error: 'The knowledge pack schema is not valid.' }
  }
  if (pack.entries.length > MAX_ENTRIES) return { added: 0, error: 'That knowledge pack has too many entries.' }
  const imported = pack.entries.map(readEntry)
  if (imported.some((entry) => !entry)) return { added: 0, error: 'One or more entries failed schema or privacy checks.' }
  const current = loadLearned()
  const next = [...(imported as LearnedEntry[]), ...current.filter((entry) => !(imported as LearnedEntry[]).some((item) => item.id === entry.id))]
  saveLearned(next.slice(0, MAX_ENTRIES))
  return { added: imported.length }
}

export function clearLearned(): void {
  localStorage.removeItem(LEARN_KEY)
}

export type FeedbackCounts = Record<string, { helpful: number; teach: number }>

export function loadFeedback(): FeedbackCounts {
  return loadJson<FeedbackCounts>(FEEDBACK_KEY, {})
}

export function recordFeedback(messageId: string, kind: 'helpful' | 'teach'): FeedbackCounts {
  const current = loadFeedback()
  const entry = current[messageId] ?? { helpful: 0, teach: 0 }
  const next = { ...current, [messageId]: { ...entry, [kind]: entry[kind] + 1 } }
  saveJson(FEEDBACK_KEY, next)
  return next
}

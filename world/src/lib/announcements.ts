import { findPii } from './pii'
import { loadJson, saveJson, uid } from './storage'
import { loadMessages, piiNudge, saveMessages, type MessageState } from './messages'

export const ANNOUNCEMENT_FEED_FORMAT = 'gantryvane-announcement-feed'
export const ANNOUNCEMENT_READ_KEY = 'fl-announcement-reads'
export const ANNOUNCEMENT_EVENT = 'fl-announcements'
export const ANNOUNCEMENT_CATEGORIES = ['Update', 'Tip', 'Safety', 'Lesson Pack', 'Question'] as const
export type AnnouncementCategory = (typeof ANNOUNCEMENT_CATEGORIES)[number]

export type Announcement = {
  id: string
  title: string
  body: string
  category: AnnouncementCategory
  tab: string
  packId: string
  pinned: boolean
  author: string
  at: number
}

export type AnnouncementFeed = {
  format: typeof ANNOUNCEMENT_FEED_FORMAT
  version: 1
  announcements: Announcement[]
}

export const SEED_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'seed-welcome',
    title: 'Welcome to the local GantryVane studio',
    body: 'This browser copy can teach local Q&A lessons and keep a local announcement feed. Nothing here is a live multi-user broadcast.',
    category: 'Update',
    tab: 'welcome',
    packId: '',
    pinned: true,
    author: 'Owner / Local Demo Broadcast',
    at: Date.UTC(2026, 11, 20, 12, 0, 0),
  },
  {
    id: 'seed-labs',
    title: 'Recent lab tabs are available in this copy',
    body: 'Dimensions, Hover Vehicles, Spacecraft Builder, Life Support, Solar Power, Everything Hub, and Brokerage Hub are local educational tabs. Open Everything Hub to jump between them.',
    category: 'Update',
    tab: 'everything',
    packId: '',
    pinned: false,
    author: 'Owner / Local Demo Broadcast',
    at: Date.UTC(2026, 11, 21, 12, 0, 0),
  },
  {
    id: 'seed-packs',
    title: 'Teach GantryVane with curated lesson packs',
    body: 'Open Teach GantryVane, preview a lesson pack, then install it. Installed lessons stay in this browser and can be retrieved in Chat by keyword.',
    category: 'Lesson Pack',
    tab: 'learn',
    packId: 'cosmic-time',
    pinned: false,
    author: 'Owner / Local Demo Broadcast',
    at: Date.UTC(2026, 11, 22, 12, 0, 0),
  },
  {
    id: 'seed-privacy',
    title: 'Announcements stay on this device',
    body: 'This feed is stored in this browser only. It does not push to other visitors or devices until a real backend with authentication and a database is added. Do not paste private personal data.',
    category: 'Safety',
    tab: 'privacy',
    packId: '',
    pinned: true,
    author: 'Owner / Local Demo Broadcast',
    at: Date.UTC(2026, 11, 23, 12, 0, 0),
  },
]

function notify(): void {
  window.dispatchEvent(new Event(ANNOUNCEMENT_EVENT))
}

export function isAnnouncementCategory(value: unknown): value is AnnouncementCategory {
  return typeof value === 'string' && (ANNOUNCEMENT_CATEGORIES as readonly string[]).includes(value)
}

export function announcementProblem(item: { title: string; body: string; tab: string; packId: string; author: string }): string {
  if (item.title.trim().length < 3 || item.title.length > 80) return 'Announcement title must be 3 to 80 characters.'
  if (item.body.trim().length < 8 || item.body.length > 1200) return 'Announcement body must be 8 to 1200 characters.'
  if (item.tab && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.tab)) return 'Tab jump must be a short lowercase route id.'
  if (item.packId && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.packId)) return 'Lesson pack shortcut must be a short lowercase id.'
  if (!item.author.trim() || item.author.length > 48) return 'Author label must be 1 to 48 characters.'
  const blob = `${item.title}\n${item.body}\n${item.author}`
  if (piiNudge(blob) || findPii(blob).length) return 'Do not put passwords, emails, phone numbers, or other private details into announcements.'
  return ''
}

export function seedAnnouncements(): Announcement[] {
  return SEED_ANNOUNCEMENTS.map((item) => ({ ...item }))
}

export function withAnnouncements(state: MessageState): MessageState {
  if (Array.isArray(state.announcements) && state.announcements.length) return state
  if (Array.isArray(state.announcements) && state.announcementsSeeded) return state
  return { ...state, announcements: seedAnnouncements(), announcementsSeeded: true }
}

export function loadAnnouncements(): Announcement[] {
  const state = withAnnouncements(loadMessages())
  if (!Array.isArray(loadMessages().announcements)) saveMessages(state)
  return state.announcements ?? []
}

export function saveAnnouncements(announcements: Announcement[]): void {
  const state = withAnnouncements(loadMessages())
  saveMessages({ ...state, announcements, announcementsSeeded: true })
  notify()
}

export function loadReadIds(): string[] {
  const raw = loadJson<unknown>(ANNOUNCEMENT_READ_KEY, [])
  return Array.isArray(raw) ? raw.filter((item) => typeof item === 'string') : []
}

export function unreadAnnouncementCount(): number {
  const read = new Set(loadReadIds())
  return loadAnnouncements().filter((item) => !read.has(item.id)).length
}

export function markAnnouncementsRead(ids = loadAnnouncements().map((item) => item.id)): void {
  saveJson(ANNOUNCEMENT_READ_KEY, [...new Set([...loadReadIds(), ...ids])])
  notify()
}

export function upsertAnnouncement(input: Omit<Announcement, 'id' | 'at' | 'author'> & { id?: string; author?: string }): Announcement | string {
  const draft = {
    title: input.title.trim(),
    body: input.body.trim(),
    tab: input.tab.trim(),
    packId: input.packId.trim(),
    author: (input.author ?? 'Owner / Local Demo Broadcast').trim(),
  }
  const problem = announcementProblem(draft)
  if (problem) return problem
  const current = loadAnnouncements()
  const now = Date.now()
  if (input.id) {
    const next = current.map((item) => item.id === input.id ? { ...item, ...draft, category: input.category, pinned: input.pinned, at: now } : item)
    saveAnnouncements(next)
    return next.find((item) => item.id === input.id) ?? current[0]
  }
  const created: Announcement = { id: uid('ann'), ...draft, category: input.category, pinned: input.pinned, at: now }
  saveAnnouncements([created, ...current].slice(0, 80))
  return created
}

export function deleteAnnouncement(id: string): void {
  saveAnnouncements(loadAnnouncements().filter((item) => item.id !== id))
}

export function exportAnnouncementFeed(): string {
  const feed: AnnouncementFeed = { format: ANNOUNCEMENT_FEED_FORMAT, version: 1, announcements: loadAnnouncements() }
  return JSON.stringify(feed, null, 2)
}

export function exportAnnouncementMarkdown(): string {
  const lines = ['# GantryVane local announcement feed', '', 'Browser-only file. This is not live sync.', '']
  for (const item of loadAnnouncements()) {
    lines.push(`## ${item.title}`, '', `- Category: ${item.category}`, `- Author: ${item.author}`, `- Pinned: ${item.pinned ? 'yes' : 'no'}`, '', item.body, '')
  }
  return lines.join('\n')
}

function readAnnouncement(value: unknown): Announcement | null {
  if (!value || typeof value !== 'object') return null
  const item = value as Record<string, unknown>
  if (typeof item.title !== 'string' || typeof item.body !== 'string' || !isAnnouncementCategory(item.category)) return null
  const announcement: Announcement = {
    id: typeof item.id === 'string' && item.id ? item.id : uid('ann'),
    title: item.title,
    body: item.body,
    category: item.category,
    tab: typeof item.tab === 'string' ? item.tab : '',
    packId: typeof item.packId === 'string' ? item.packId : '',
    pinned: item.pinned === true,
    author: typeof item.author === 'string' && item.author ? item.author : 'Owner / Local Demo Broadcast',
    at: typeof item.at === 'number' ? item.at : Date.now(),
  }
  return announcementProblem(announcement) ? null : announcement
}

export function parseAnnouncementFeed(raw: string): { ok: true; feed: AnnouncementFeed } | { ok: false; error: string } {
  if (raw.length > 200_000) return { ok: false, error: 'That announcement feed is larger than the 200 KB local limit.' }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'That text is not valid JSON.' }
  }
  if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'The announcement feed schema is not valid.' }
  const item = parsed as Record<string, unknown>
  const formatOk = item.format === ANNOUNCEMENT_FEED_FORMAT || item.format === 'announcement_feed'
  if (!formatOk || item.version !== 1 || !Array.isArray(item.announcements)) {
    return { ok: false, error: 'Use format gantryvane-announcement-feed or announcement_feed, version 1.' }
  }
  if (item.announcements.length < 1 || item.announcements.length > 40) return { ok: false, error: 'An announcement feed needs 1 to 40 items.' }
  const announcements = item.announcements.map(readAnnouncement)
  if (announcements.some((entry) => !entry)) return { ok: false, error: 'One or more announcements failed schema or privacy checks.' }
  return { ok: true, feed: { format: ANNOUNCEMENT_FEED_FORMAT, version: 1, announcements: announcements as Announcement[] } }
}

export function importAnnouncementFeed(raw: string): { added: number; error?: string } {
  const parsed = parseAnnouncementFeed(raw)
  if (!parsed.ok) return { added: 0, error: parsed.error }
  const current = loadAnnouncements()
  const incoming = parsed.feed.announcements.filter((item) => !current.some((entry) => entry.id === item.id))
  saveAnnouncements([...incoming, ...current].slice(0, 80))
  return { added: incoming.length }
}

export function announcementPrompt(topic: string): string {
  const safeTopic = topic.trim().slice(0, 120) || 'a local studio update'
  return [
    'Write one GantryVane announcement feed as JSON only. No markdown fence.',
    `Topic: ${safeTopic}`,
    'Keep it honest: browser-only, no live multi-user claims, no private personal data.',
    'Schema:',
    JSON.stringify({
      format: ANNOUNCEMENT_FEED_FORMAT,
      version: 1,
      announcements: [{
        id: 'short-id',
        title: 'Announcement title',
        body: 'Short local update.',
        category: 'Update',
        tab: 'learn',
        packId: '',
        pinned: false,
        author: 'Owner / Local Demo Broadcast',
        at: 0,
      }],
    }, null, 2),
    'Categories: Update, Tip, Safety, Lesson Pack, Question.',
  ].join('\n')
}

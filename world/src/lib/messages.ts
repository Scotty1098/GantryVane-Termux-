import { findPii } from './pii'
import { csvSafe } from './measurements'
import { loadJson, saveJson, uid } from './storage'

export const MESSAGES_KEY = 'fl-messages'
export const MESSAGE_BANNER = 'Local Browser Prototype — Messages stay on this device only. Real-time messaging between separate users/devices requires a connected backend server (auth, database, encryption & moderation).'

export type MessageChannel = {
  id: string
  name: string
  kind: 'channel' | 'dm'
  custom: boolean
}

export type LocalMessage = {
  id: string
  channelId: string
  author: string
  body: string
  at: number
  parentId: string
  pinned: boolean
  reactions: Record<string, number>
  ai: boolean
}

export type MessageReport = {
  id: string
  messageId: string
  reason: string
  at: number
}

export type StoredAnnouncement = {
  id: string
  title: string
  body: string
  category: 'Update' | 'Tip' | 'Safety' | 'Lesson Pack' | 'Question'
  tab: string
  packId: string
  pinned: boolean
  author: string
  at: number
}

export type MessageState = {
  format: 'gantryvane-messages'
  version: 1
  handle: string
  alias: string
  channels: MessageChannel[]
  messages: LocalMessage[]
  muted: string[]
  blocked: string[]
  reports: MessageReport[]
  announcements?: StoredAnnouncement[]
  announcementsSeeded?: boolean
}

export const STARTER_CHANNELS: MessageChannel[] = [
  { id: 'general', name: 'general', kind: 'channel', custom: false },
  { id: 'space-and-rockets', name: 'space-and-rockets', kind: 'channel', custom: false },
  { id: 'math-and-builds', name: 'math-and-builds', kind: 'channel', custom: false },
  { id: 'study-group', name: 'study-group', kind: 'channel', custom: false },
  { id: 'announcements', name: 'announcements', kind: 'channel', custom: false },
]

export function starterMessages(): MessageState {
  return {
    format: 'gantryvane-messages',
    version: 1,
    handle: 'You',
    alias: 'Local preview',
    channels: STARTER_CHANNELS,
    messages: [{
      id: 'welcome-general',
      channelId: 'general',
      author: 'GantryVane',
      body: 'Local channel ready. Messages stay in this browser. Use Ask GantryVane or @GantryVane for an AI Prototype reply.',
      at: Date.now(),
      parentId: '',
      pinned: true,
      reactions: {},
      ai: true,
    }],
    muted: [],
    blocked: [],
    reports: [],
    announcementsSeeded: true,
    announcements: [
      { id: 'seed-welcome', title: 'Welcome to the local GantryVane studio', body: 'This browser copy can teach local Q&A lessons and keep a local announcement feed. Nothing here is a live multi-user broadcast.', category: 'Update', tab: 'welcome', packId: '', pinned: true, author: 'Owner / Local Demo Broadcast', at: Date.UTC(2026, 11, 20, 12, 0, 0) },
      { id: 'seed-labs', title: 'Recent lab tabs are available in this copy', body: 'Dimensions, Hover Vehicles, Spacecraft Builder, Life Support, Solar Power, Everything Hub, and Brokerage Hub are local educational tabs. Open Everything Hub to jump between them.', category: 'Update', tab: 'everything', packId: '', pinned: false, author: 'Owner / Local Demo Broadcast', at: Date.UTC(2026, 11, 21, 12, 0, 0) },
      { id: 'seed-packs', title: 'Teach GantryVane with curated lesson packs', body: 'Open Teach GantryVane, preview a lesson pack, then install it. Installed lessons stay in this browser and can be retrieved in Chat by keyword.', category: 'Lesson Pack', tab: 'learn', packId: 'cosmic-time', pinned: false, author: 'Owner / Local Demo Broadcast', at: Date.UTC(2026, 11, 22, 12, 0, 0) },
      { id: 'seed-privacy', title: 'Announcements stay on this device', body: 'This feed is stored in this browser only. It does not push to other visitors or devices until a real backend with authentication and a database is added. Do not paste private personal data.', category: 'Safety', tab: 'privacy', packId: '', pinned: true, author: 'Owner / Local Demo Broadcast', at: Date.UTC(2026, 11, 23, 12, 0, 0) },
    ],
  }
}

export function handleProblem(value: string): string {
  const text = value.trim()
  if (!text || text.length > 24) return 'Use a plain local display handle of 1 to 24 characters.'
  if (!/^[A-Za-z0-9][A-Za-z0-9 _-]*$/.test(text)) return 'Handles can use letters, numbers, spaces, hyphens, and underscores.'
  if (piiNudge(text)) return 'Do not use an email, phone number, or other private identifier as a handle.'
  return ''
}

export function channelProblem(name: string): string {
  const text = name.trim().replace(/^#/, '')
  if (!text || text.length > 32) return 'Use a channel name of 1 to 32 characters.'
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(text)) return 'Channel names use lowercase letters, numbers, and hyphens.'
  return ''
}

export function piiNudge(text: string): string {
  if (findPii(text).length) return 'This looks like private information. Do not paste passwords, SSNs, card numbers, or account details.'
  if (/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(text)) return 'This looks like an email address. Do not paste private contact details.'
  if (/\b(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/.test(text)) return 'This looks like a phone number. Do not paste private contact details.'
  if (/\b(?:api[_-]?key|secret|token)\b\s*[:=]/i.test(text)) return 'This looks like a secret or API key. Do not paste credentials.'
  return ''
}

export function messageProblem(body: string): string {
  const text = body.trim()
  if (!text) return 'Enter a message.'
  if (text.length > 2000) return 'Messages must be 2000 characters or fewer.'
  return ''
}

function isChannel(value: unknown): value is MessageChannel {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.id === 'string' && typeof item.name === 'string' && (item.kind === 'channel' || item.kind === 'dm') && typeof item.custom === 'boolean'
}

function isMessage(value: unknown): value is LocalMessage {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.id === 'string' && typeof item.channelId === 'string' && typeof item.author === 'string' && typeof item.body === 'string' && typeof item.at === 'number' && typeof item.parentId === 'string' && typeof item.pinned === 'boolean' && typeof item.ai === 'boolean' && !!item.reactions && typeof item.reactions === 'object'
}

export function parseMessageState(raw: unknown): MessageState | { error: string } {
  if (!raw || typeof raw !== 'object') return { error: 'That message bundle is not valid JSON.' }
  const item = raw as Record<string, unknown>
  if (item.format !== 'gantryvane-messages' || item.version !== 1) return { error: 'Import a GantryVane messages bundle, version 1.' }
  if (typeof item.handle !== 'string' || handleProblem(item.handle)) return { error: 'The bundle handle is not valid.' }
  if (typeof item.alias !== 'string' || handleProblem(item.alias)) return { error: 'The bundle alias is not valid.' }
  if (!Array.isArray(item.channels) || item.channels.length < 1 || item.channels.length > 40 || !item.channels.every(isChannel)) return { error: 'The bundle channels are not valid.' }
  if (!Array.isArray(item.messages) || item.messages.length > 500 || !item.messages.every(isMessage)) return { error: 'The bundle messages are not valid.' }
  if (!Array.isArray(item.muted) || !item.muted.every((entry) => typeof entry === 'string')) return { error: 'The mute list is not valid.' }
  if (!Array.isArray(item.blocked) || !item.blocked.every((entry) => typeof entry === 'string')) return { error: 'The block list is not valid.' }
  if (!Array.isArray(item.reports)) return { error: 'The report list is not valid.' }
  if (item.announcements !== undefined) {
    if (!Array.isArray(item.announcements) || item.announcements.length > 80) return { error: 'The announcement list is not valid.' }
    for (const entry of item.announcements) {
      if (!entry || typeof entry !== 'object') return { error: 'The announcement list is not valid.' }
      const row = entry as Record<string, unknown>
      if (typeof row.id !== 'string' || typeof row.title !== 'string' || typeof row.body !== 'string' || typeof row.category !== 'string' || typeof row.author !== 'string' || typeof row.at !== 'number' || typeof row.pinned !== 'boolean') {
        return { error: 'The announcement list is not valid.' }
      }
      if (piiNudge(`${row.title}\n${row.body}\n${row.author}`)) return { error: 'The bundle contains an announcement that failed validation.' }
    }
  }
  const state = item as MessageState
  if (state.messages.some((message) => piiNudge(message.body) || messageProblem(message.body))) return { error: 'The bundle contains a message that failed validation.' }
  return state
}

export function loadMessages(): MessageState {
  const saved = loadJson<unknown>(MESSAGES_KEY, null)
  const parsed = saved ? parseMessageState(saved) : starterMessages()
  const state = 'error' in parsed ? starterMessages() : parsed
  if (!Array.isArray(state.announcements)) {
    const seeded = {
      ...state,
      announcementsSeeded: true,
      announcements: [
        { id: 'seed-welcome', title: 'Welcome to the local GantryVane studio', body: 'This browser copy can teach local Q&A lessons and keep a local announcement feed. Nothing here is a live multi-user broadcast.', category: 'Update' as const, tab: 'welcome', packId: '', pinned: true, author: 'Owner / Local Demo Broadcast', at: Date.UTC(2026, 11, 20, 12, 0, 0) },
        { id: 'seed-labs', title: 'Recent lab tabs are available in this copy', body: 'Dimensions, Hover Vehicles, Spacecraft Builder, Life Support, Solar Power, Everything Hub, and Brokerage Hub are local educational tabs. Open Everything Hub to jump between them.', category: 'Update' as const, tab: 'everything', packId: '', pinned: false, author: 'Owner / Local Demo Broadcast', at: Date.UTC(2026, 11, 21, 12, 0, 0) },
        { id: 'seed-packs', title: 'Teach GantryVane with curated lesson packs', body: 'Open Teach GantryVane, preview a lesson pack, then install it. Installed lessons stay in this browser and can be retrieved in Chat by keyword.', category: 'Lesson Pack' as const, tab: 'learn', packId: 'cosmic-time', pinned: false, author: 'Owner / Local Demo Broadcast', at: Date.UTC(2026, 11, 22, 12, 0, 0) },
        { id: 'seed-privacy', title: 'Announcements stay on this device', body: 'This feed is stored in this browser only. It does not push to other visitors or devices until a real backend with authentication and a database is added. Do not paste private personal data.', category: 'Safety' as const, tab: 'privacy', packId: '', pinned: true, author: 'Owner / Local Demo Broadcast', at: Date.UTC(2026, 11, 23, 12, 0, 0) },
      ],
    }
    saveMessages(seeded)
    return seeded
  }
  return state
}

export function saveMessages(state: MessageState): void {
  saveJson(MESSAGES_KEY, state)
}

export function exportMessagesMarkdown(state: MessageState): string {
  const lines = ['# GantryVane local message snapshot', '', 'Manual file exchange only. This is not live sync.', '']
  for (const channel of state.channels) {
    lines.push(`## ${channel.kind === 'dm' ? 'Local thread' : '#'}${channel.name}`, '')
    for (const message of state.messages.filter((item) => item.channelId === channel.id)) {
      lines.push(`- ${new Date(message.at).toISOString()} · ${message.author}${message.ai ? ' · AI Prototype' : ''}: ${message.body}`)
    }
    lines.push('')
  }
  return lines.join('\n')
}

export function exportMessagesCsv(state: MessageState): string {
  const rows = ['channel,author,at,body', ...state.messages.map((message) => [message.channelId, message.author, new Date(message.at).toISOString(), message.body].map(csvSafe).join(','))]
  return rows.join('\n')
}

export function newId(prefix: string): string {
  return uid(prefix)
}

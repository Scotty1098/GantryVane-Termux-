import { importAnnouncementFeed, parseAnnouncementFeed } from './announcements'
import { installLessonPack, parseLessonPack } from './lessonPacks'

export type SmartPreview =
  | { kind: 'lesson_pack'; title: string; count: number; raw: string }
  | { kind: 'announcement_feed'; title: string; count: number; raw: string }
  | { kind: 'error'; error: string }

export function previewSmartJson(raw: string): SmartPreview {
  const text = raw.trim()
  if (!text) return { kind: 'error', error: 'Paste JSON first.' }
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { kind: 'error', error: 'That text is not valid JSON.' }
  }
  if (!parsed || typeof parsed !== 'object') return { kind: 'error', error: 'The JSON schema is not valid.' }
  const format = (parsed as Record<string, unknown>).format
  if (format === 'gantryvane-lesson-pack' || format === 'lesson_pack') {
    const pack = parseLessonPack(text)
    if (!pack.ok) return { kind: 'error', error: pack.error }
    return { kind: 'lesson_pack', title: pack.pack.title, count: pack.pack.lessons.length, raw: text }
  }
  if (format === 'gantryvane-announcement-feed' || format === 'announcement_feed') {
    const feed = parseAnnouncementFeed(text)
    if (!feed.ok) return { kind: 'error', error: feed.error }
    return { kind: 'announcement_feed', title: 'Announcement feed', count: feed.feed.announcements.length, raw: text }
  }
  return { kind: 'error', error: 'Auto-detect looks for lesson_pack or announcement_feed JSON.' }
}

export function importSmartJson(raw: string): { ok: true; message: string } | { ok: false; error: string } {
  const preview = previewSmartJson(raw)
  if (preview.kind === 'error') return { ok: false, error: preview.error }
  if (preview.kind === 'lesson_pack') {
    const pack = parseLessonPack(raw)
    if (!pack.ok) return { ok: false, error: pack.error }
    const result = installLessonPack(pack.pack)
    if (result.error) return { ok: false, error: result.error }
    return { ok: true, message: `Imported lesson pack “${pack.pack.title}” with ${pack.pack.lessons.length} lessons. Added ${result.added} new local entr${result.added === 1 ? 'y' : 'ies'}.` }
  }
  const result = importAnnouncementFeed(raw)
  if (result.error) return { ok: false, error: result.error }
  return { ok: true, message: `Imported announcement feed. Added ${result.added} new local announcement${result.added === 1 ? '' : 's'}.` }
}

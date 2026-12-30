import { loadJson, saveJson, uid } from './storage'

export const LOCAL_FILES_KEY = 'fl-saved-files'
export const FILE_CATEGORIES = ['note', 'code', 'data', 'lesson_pack', 'announcement', 'workspace_backup', 'document'] as const
export type FileCategory = (typeof FILE_CATEGORIES)[number]
export type FileVisibility = 'private' | 'company'

export type SavedFile = {
  id: string
  name: string
  extension: string
  category: FileCategory
  visibility: FileVisibility
  tags: string[]
  sizeBytes: number
  sha256: string
  contentText: string
  localOnly: boolean
  updatedAt: number
}

export function loadLocalFiles(): SavedFile[] {
  return loadJson<SavedFile[]>(LOCAL_FILES_KEY, [])
}

export function saveLocalFile(input: { name: string; contentText: string; category: FileCategory; visibility: FileVisibility; tags: string[] }): SavedFile {
  const name = input.name.replace(/\\/g, '/').split('/').pop()?.replace(/[^A-Za-z0-9._ -]/g, '_').slice(0, 80) || 'note.txt'
  const extension = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1).toLowerCase() : 'txt'
  const next: SavedFile = {
    id: uid('local-file'),
    name,
    extension,
    category: input.category,
    visibility: 'private',
    tags: input.tags.slice(0, 8),
    sizeBytes: input.contentText.length,
    sha256: '',
    contentText: input.contentText.slice(0, 20_000),
    localOnly: true,
    updatedAt: Date.now(),
  }
  saveJson(LOCAL_FILES_KEY, [next, ...loadLocalFiles()].slice(0, 40))
  return next
}

export function deleteLocalFile(id: string): void {
  saveJson(LOCAL_FILES_KEY, loadLocalFiles().filter((item) => item.id !== id))
}

export function sensitiveNudge(text: string): string {
  if (/\b(password|api[_ -]?key|ssn|social security|brokerage login|street address)\b/i.test(text) || /\b\d{3}-\d{2}-\d{4}\b/.test(text)) {
    return 'This looks sensitive. Do not upload passwords, API keys, SSNs, brokerage logins, or real street addresses.'
  }
  return ''
}

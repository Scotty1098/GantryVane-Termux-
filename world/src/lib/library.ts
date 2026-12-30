import type { ChatMode, LibraryCategory, LibraryItem } from '../types'
import { loadJson, saveJson, uid } from './storage'

const KEY = 'fl-library'

export const LIBRARY_CATEGORIES: LibraryCategory[] = [
  'General',
  'Coding',
  'Simulations',
  'Robotics',
  'Knowledge',
  'Business',
  'Security',
  'Finance',
  'Devices',
  'Notes',
]

export function categoryFromMode(mode: ChatMode): LibraryCategory {
  if (mode === 'coding') return 'Coding'
  if (mode === 'simulations') return 'Simulations'
  if (mode === 'robotics') return 'Robotics'
  if (mode === 'knowledge') return 'Knowledge'
  if (mode === 'business') return 'Business'
  if (mode === 'security') return 'Security'
  if (mode === 'finance') return 'Finance'
  return 'General'
}

export function loadLibrary(): LibraryItem[] {
  return loadJson<LibraryItem[]>(KEY, [])
}

export function saveLibrary(items: LibraryItem[]): void {
  saveJson(KEY, items)
}

export function addLibraryItem(input: Omit<LibraryItem, 'id' | 'createdAt' | 'bookmarked'> & { bookmarked?: boolean }): LibraryItem {
  const item: LibraryItem = {
    id: uid('lib'),
    createdAt: Date.now(),
    bookmarked: input.bookmarked ?? true,
    title: input.title,
    body: input.body,
    category: input.category,
    source: input.source,
  }
  saveLibrary([item, ...loadLibrary()])
  return item
}

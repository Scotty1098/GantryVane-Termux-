function rewriteBranding(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.replaceAll('ForgeLab AI', 'GantryVane').replaceAll('ForgeLab', 'GantryVane')
  }
  if (Array.isArray(value)) return value.map(rewriteBranding)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, rewriteBranding(entry)]))
  }
  return value
}

export function migrateLegacyBranding(): void {
  const keys: string[] = []
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i)
    if (key?.startsWith('fl-')) keys.push(key)
  }
  for (const key of keys) {
    const raw = localStorage.getItem(key)
    if (!raw || (!raw.includes('ForgeLab') && !raw.includes('ForgeLab AI'))) continue
    try {
      localStorage.setItem(key, JSON.stringify(rewriteBranding(JSON.parse(raw))))
    } catch {
      localStorage.setItem(key, raw.replaceAll('ForgeLab AI', 'GantryVane').replaceAll('ForgeLab', 'GantryVane'))
    }
  }
}

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function saveJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value))
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

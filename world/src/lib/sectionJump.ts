export function readSectionParam(): string {
  const raw = window.location.hash.replace(/^#\/?/, '')
  const query = raw.split('?')[1] ?? ''
  return new URLSearchParams(query).get('section') ?? ''
}

export function pickSection<T extends string>(allowed: readonly T[], fallback: T): T {
  const section = readSectionParam()
  return (allowed as readonly string[]).includes(section) ? section as T : fallback
}

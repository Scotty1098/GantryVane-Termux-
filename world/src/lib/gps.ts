export type GpsDomain = 'Village' | 'Earth' | 'Space'

export type GpsWaypoint = {
  id: string
  at: number
  name: string
  domain: GpsDomain
  country: string
  continent: string
  lat: number | null
  lon: number | null
  body: string
  legKm: number
  note: string
}

export const GPS_LABEL = "Simulated AI Travel GPS — tracks GantryVane's virtual expeditions only; never reads your device's real GPS location."
export const MAX_WAYPOINTS = 200

export function finiteCoord(lat: number, lon: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) return 0
  const toRad = (value: number) => (value * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)))
  return Number.isFinite(km) ? km : 0
}

export function bearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) return 0
  const toRad = (value: number) => (value * Math.PI) / 180
  const y = Math.sin(toRad(lon2 - lon1)) * Math.cos(toRad(lat2))
  const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) - Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lon2 - lon1))
  const deg = (Math.atan2(y, x) * 180) / Math.PI
  return Number.isFinite(deg) ? (deg + 360) % 360 : 0
}

export function compass(deg: number): string {
  const labels = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  const index = Math.round((((deg % 360) + 360) % 360) / 45) % 8
  return labels[index]
}

export function formatLatLon(lat: number, lon: number): string {
  if (!finiteCoord(lat, lon)) return 'Coordinates unavailable'
  const ns = lat >= 0 ? 'N' : 'S'
  const ew = lon >= 0 ? 'E' : 'W'
  return `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lon).toFixed(4)}° ${ew}`
}

export function waypointProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A GPS waypoint is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.name !== 'string' || !item.name.trim() || item.name.length > 80) return 'A GPS waypoint name is not valid.'
  if (item.domain !== 'Village' && item.domain !== 'Earth' && item.domain !== 'Space') return 'A GPS waypoint domain is not valid.'
  if (typeof item.note !== 'string' || item.note.length > 240) return 'A GPS waypoint note is not valid.'
  const maxLeg = item.domain === 'Space' ? 1e18 : 1_000_000
  if (typeof item.legKm !== 'number' || !Number.isFinite(item.legKm) || item.legKm < 0 || item.legKm > maxLeg) return 'A GPS leg distance is not valid.'
  if (item.domain !== 'Space') {
    if (typeof item.lat !== 'number' || typeof item.lon !== 'number' || !finiteCoord(item.lat, item.lon)) return 'A GPS coordinate is not valid.'
  }
  return ''
}

export function escapeXml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;')
}

export function exportGpx(waypoints: GpsWaypoint[]): string {
  const points = waypoints.filter((item) => item.domain !== 'Space' && item.lat !== null && item.lon !== null && finiteCoord(item.lat, item.lon))
  const body = points.map((item) => {
    const time = new Date(item.at).toISOString()
    return `      <trkpt lat="${item.lat!.toFixed(6)}" lon="${item.lon!.toFixed(6)}"><name>${escapeXml(item.name)}</name><time>${time}</time></trkpt>`
  }).join('\n')
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="GantryVane" xmlns="http://www.topografix.com/GPX/1/1">',
    '  <metadata><name>GantryVane Simulated AI Track</name></metadata>',
    '  <trk>',
    '    <name>GantryVane Simulated AI Track</name>',
    '    <trkseg>',
    body,
    '    </trkseg>',
    '  </trk>',
    '</gpx>',
    '',
  ].join('\n')
}

export function interpolateGreatCircle(lat1: number, lon1: number, lat2: number, lon2: number, t: number): { lat: number; lon: number } {
  const clamped = Math.min(1, Math.max(0, Number.isFinite(t) ? t : 0))
  const toRad = (value: number) => (value * Math.PI) / 180
  const toDeg = (value: number) => (value * 180) / Math.PI
  const φ1 = toRad(lat1)
  const λ1 = toRad(lon1)
  const φ2 = toRad(lat2)
  const λ2 = toRad(lon2)
  const delta = 2 * Math.asin(Math.min(1, Math.sqrt(Math.sin((φ2 - φ1) / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin((λ2 - λ1) / 2) ** 2)))
  if (!Number.isFinite(delta) || delta < 1e-6) return { lat: lat2, lon: lon2 }
  const a = Math.sin((1 - clamped) * delta) / Math.sin(delta)
  const b = Math.sin(clamped * delta) / Math.sin(delta)
  const x = a * Math.cos(φ1) * Math.cos(λ1) + b * Math.cos(φ2) * Math.cos(λ2)
  const y = a * Math.cos(φ1) * Math.sin(λ1) + b * Math.cos(φ2) * Math.sin(λ2)
  const z = a * Math.sin(φ1) + b * Math.sin(φ2)
  const lat = toDeg(Math.atan2(z, Math.sqrt(x * x + y * y)))
  const lon = toDeg(Math.atan2(y, x))
  if (!finiteCoord(lat, lon)) return { lat: lat2, lon: lon2 }
  return { lat, lon }
}

import { escapeXml } from './gps'
import { AU_KM, C_KMS, LY_KM, MI_KM, PLANETS, STARS, csvSafe, planetById, starXYZ } from './measurements'
import { loadWorldSave } from './worldModel'

export const SPACE_GPS_NOTE = 'Simulated civilian space navigation. Earth GPS covers Earth and near-Earth orbits, with experimental weak-signal reach toward the Moon. Deep-space navigation uses radio ranging and Doppler, optical star trackers, atomic clocks, and conceptual pulsar timing. No device location is read.'

export type SpaceScale = 'inner' | 'full' | 'interstellar'

export type SpacePoint = {
  id: string
  name: string
  x: number
  y: number
  z: number
  unit: 'AU' | 'ly'
}

export const CRUISE_PRESETS = [
  { id: 'probe', label: 'Probe', kms: 20 },
  { id: 'chemical', label: 'Chemical transfer', kms: 15 },
  { id: 'ion', label: 'Ion drive', kms: 40 },
  { id: 'c1', label: '1% c', kms: C_KMS * 0.01 },
  { id: 'c10', label: '10% c', kms: C_KMS * 0.1 },
] as const

const PLANET_LON: Record<string, number> = {
  mercury: 20,
  venus: 80,
  earth: 0,
  moon: 0,
  mars: 40,
  ceres: 120,
  jupiter: 160,
  saturn: 200,
  uranus: 250,
  neptune: 300,
  pluto: 330,
}

function finite(value: number): boolean {
  return Number.isFinite(value)
}

export function bodiesForScale(scale: SpaceScale): { id: string; name: string }[] {
  if (scale === 'interstellar') return STARS.map((star) => ({ id: star.id, name: star.name }))
  const planets = PLANETS.filter((body) => scale === 'full' || ['sun', 'mercury', 'venus', 'earth', 'moon', 'mars'].includes(body.id))
  return planets.map((body) => ({ id: body.id, name: body.name }))
}

export function pointFor(scale: SpaceScale, id: string): SpacePoint | { error: string } {
  if (scale === 'interstellar') {
    const star = STARS.find((item) => item.id === id)
    if (!star) return { error: 'Choose a cataloged star from the Measurements catalog.' }
    const xyz = starXYZ(star.raHours, star.decDeg, star.distLy)
    if ('error' in xyz) return xyz
    return { id: star.id, name: star.name, x: xyz.x, y: xyz.y, z: xyz.z, unit: 'ly' }
  }
  const body = PLANETS.find((item) => item.id === id)
  if (!body) return { error: 'Choose a Solar System body.' }
  if (body.id === 'sun') return { id: 'sun', name: 'Sun', x: 0, y: 0, z: 0, unit: 'AU' }
  if (body.parent === 'earth') {
    const earth = pointFor(scale, 'earth')
    if ('error' in earth) return earth
    const moonAU = body.aAU
    return { id: 'moon', name: 'Moon', x: earth.x + moonAU, y: earth.y, z: 0.0001, unit: 'AU' }
  }
  const lon = ((PLANET_LON[body.id] ?? 0) * Math.PI) / 180
  return { id: body.id, name: body.name, x: body.aAU * Math.cos(lon), y: body.aAU * Math.sin(lon), z: 0, unit: 'AU' }
}

export function distanceKm(a: SpacePoint, b: SpacePoint): number | { error: string } {
  if (a.unit !== b.unit) return { error: 'Route points must use the same scale.' }
  const dist = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
  const km = a.unit === 'AU' ? dist * AU_KM : dist * LY_KM
  return finite(km) ? km : { error: 'The route distance overflowed.' }
}

export function routePoints(scale: SpaceScale, ids: string[]): SpacePoint[] | { error: string } {
  if (ids.length < 2) return { error: 'Choose an origin and a destination.' }
  if (ids.length > 8) return { error: 'Use at most 8 route stops.' }
  const points: SpacePoint[] = []
  for (const id of ids) {
    const point = pointFor(scale, id)
    if ('error' in point) return point
    points.push(point)
  }
  if (points[0].id === points[points.length - 1].id && ids.length === 2) return { error: 'Origin and destination must be different.' }
  return points
}

export function routeLengthKm(points: SpacePoint[]): number | { error: string } {
  let total = 0
  for (let i = 1; i < points.length; i += 1) {
    const leg = distanceKm(points[i - 1], points[i])
    if (typeof leg !== 'number') return leg
    total += leg
  }
  return finite(total) ? total : { error: 'The route length overflowed.' }
}

export function pointAlong(points: SpacePoint[], progress: number): { point: SpacePoint; headingDeg: number; remainingKm: number } | { error: string } {
  if (!finite(progress)) return { error: 'Progress must be a finite value.' }
  const clamped = Math.min(1, Math.max(0, progress))
  const legs: number[] = []
  let total = 0
  for (let i = 1; i < points.length; i += 1) {
    const leg = distanceKm(points[i - 1], points[i])
    if (typeof leg !== 'number') return leg
    legs.push(leg)
    total += leg
  }
  if (total <= 0) return { error: 'The route has no length.' }
  let remain = clamped * total
  for (let i = 0; i < legs.length; i += 1) {
    if (remain <= legs[i] || i === legs.length - 1) {
      const t = legs[i] <= 0 ? 0 : remain / legs[i]
      const a = points[i]
      const b = points[i + 1]
      const point = {
        id: 'craft',
        name: 'Craft',
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        z: a.z + (b.z - a.z) * t,
        unit: a.unit,
      }
      const headingDeg = ((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 360) % 360
      const remainingKm = total * (1 - clamped)
      if (![point.x, point.y, point.z, headingDeg, remainingKm].every(finite)) return { error: 'The craft state overflowed.' }
      return { point, headingDeg, remainingKm }
    }
    remain -= legs[i]
  }
  return { error: 'The craft position could not be placed.' }
}

export function sectorFor(point: SpacePoint): string {
  if (point.unit === 'ly') {
    const radius = Math.hypot(point.x, point.y, point.z)
    return radius < 0.001 ? 'Inner System' : 'Interstellar'
  }
  const earth = pointFor('full', 'earth')
  if (!('error' in earth)) {
    const fromEarthKm = Math.hypot(point.x - earth.x, point.y - earth.y, point.z - earth.z) * AU_KM
    if (fromEarthKm < 2000) return 'LEO'
    if (fromEarthKm < 400_000) return 'Cislunar'
  }
  const radius = Math.hypot(point.x, point.y, point.z)
  if (radius < 2) return 'Inner System'
  if (radius < 3.5) return 'Main Belt'
  if (radius < 50) return 'Outer System'
  return 'Interstellar'
}

export function lightDelay(km: number): { oneWaySec: number; roundTripSec: number } | { error: string } {
  if (!finite(km) || km < 0) return { error: 'Distance must be zero or greater.' }
  const oneWaySec = km / C_KMS
  return finite(oneWaySec) ? { oneWaySec, roundTripSec: oneWaySec * 2 } : { error: 'The signal delay overflowed.' }
}

export function etaHours(km: number, speedKms: number): number | { error: string } {
  if (!finite(km) || km < 0) return { error: 'Distance must be zero or greater.' }
  if (!finite(speedKms) || speedKms <= 0) return { error: 'Cruise speed must be greater than zero.' }
  const hours = km / speedKms / 3600
  return finite(hours) ? hours : { error: 'The ETA overflowed.' }
}

export function formatKm(km: number): string {
  if (!finite(km) || km < 0) return 'Distance unavailable'
  return `${km.toExponential(4)} km · ${(km / MI_KM).toExponential(4)} mi · ${(km / AU_KM).toExponential(4)} AU · ${(km / LY_KM).toExponential(4)} ly`
}

export function navSteps(origin: string, destination: string): string[] {
  return [
    `Departure burn from ${origin}.`,
    'Mid-course optical check with a star tracker.',
    'Relay handoff to a generic deep-space ground station or orbital relay beacon.',
    `Arrival and capture at ${destination}.`,
  ]
}

export const METHOD_CARDS = [
  { id: 'leo', title: 'Earth / LEO', body: 'Standard Earth GPS uses satellite-constellation trilateration and precise timing. It covers Earth and near-Earth orbits. It is not a deep-space navigation system.' },
  { id: 'cislunar', title: 'Cislunar', body: 'Near the Moon, experimental weak-signal reception and a lunar relay concept can extend timing support. Coverage is limited and is not the same as ordinary Earth GPS.' },
  { id: 'interplanetary', title: 'Interplanetary', body: 'Interplanetary craft use Deep-Space Ground Station Network ranging and Doppler, optical star trackers, and atomic clocks. Position comes from radio tracking plus onboard attitude knowledge.' },
  { id: 'xnav', title: 'Deep Space / Interstellar', body: 'Conceptual X-ray pulsar timing, or XNAV, is an educational idea for deep-space position from pulsar pulse arrival times. It is a concept card, not an operating service in this prototype.' },
]

export function worldProbes(): { id: string; name: string }[] {
  return loadWorldSave().probes.map((probe) => ({ id: probe.id, name: probe.name }))
}

export function exportRouteCsv(ids: string[], points: SpacePoint[]): string {
  const rows = ['stop,name,x,y,z,unit', ...points.map((point, index) => [ids[index] ?? point.id, point.name, String(point.x), String(point.y), String(point.z), point.unit].map(csvSafe).join(','))]
  return rows.join('\n')
}

export function exportRouteGpx(points: SpacePoint[]): string {
  const body = points.map((point, index) => {
    const lat = Math.max(-90, Math.min(90, point.y * (point.unit === 'AU' ? 2 : 8)))
    const lon = Math.max(-180, Math.min(180, point.x * (point.unit === 'AU' ? 4 : 12)))
    return `      <trkpt lat="${lat.toFixed(6)}" lon="${lon.toFixed(6)}"><name>${escapeXml(point.name)}</name><desc>${escapeXml(`Synthetic space route point ${index + 1}. Not an Earth coordinate.`)}</desc></trkpt>`
  }).join('\n')
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="GantryVane Space GPS">',
    '  <metadata><name>Synthetic space route</name><desc>Schematic space-route metadata only. Coordinates are synthetic and are not Earth GPS positions.</desc></metadata>',
    '  <trk><name>Simulated space route</name><trkseg>',
    body,
    '  </trkseg></trk>',
    '</gpx>',
  ].join('\n')
}

export function defaultRoute(scale: SpaceScale): string[] {
  if (scale === 'interstellar') return ['sun', 'proxima']
  if (scale === 'full') return ['earth', 'jupiter']
  return ['earth', 'mars']
}

export function knownBody(scale: SpaceScale, id: string): boolean {
  return bodiesForScale(scale).some((item) => item.id === id)
}

export function planetName(id: string): string {
  return planetById(id).name
}

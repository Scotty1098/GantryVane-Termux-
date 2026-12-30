export const RADIATION_NOTE = 'Conceptual Educational Model — Real radiation-belt boundaries shift with solar weather and Earth\'s tilted dipole (incl. South Atlantic Anomaly). Exposure figures shown are illustrative relative indices, not certified radiation doses (mSv/rad).'

export const EARTH_RADIUS_KM = 6371
export const DIPOLE_TILT_DEG = 11

export type StormLevel = 'calm' | 'moderate' | 'storm'
export type PathId = 'polar' | 'equatorial' | 'spiral'
export type PriorityId = 'exposure' | 'plane' | 'storm'
export type ZoneId = 'leo' | 'inner' | 'slot' | 'outer' | 'open'

export const STORMS: { id: StormLevel; label: string }[] = [
  { id: 'calm', label: 'Calm' },
  { id: 'moderate', label: 'Moderate' },
  { id: 'storm', label: 'Geomagnetic Storm' },
]

export const PATHS: { id: PathId; label: string; latitudeDeg: number; speed: number }[] = [
  { id: 'polar', label: 'High-Latitude / Polar Corridor', latitudeDeg: 72, speed: 68 },
  { id: 'equatorial', label: 'Fast Equatorial Transit (High-Thrust Chemical)', latitudeDeg: 8, speed: 88 },
  { id: 'spiral', label: 'Slow Low-Thrust Spiral (Ion / Electric)', latitudeDeg: 28, speed: 18 },
]

export const PRIORITIES: { id: PriorityId; label: string }[] = [
  { id: 'exposure', label: 'Lowest Relative Belt Exposure' },
  { id: 'plane', label: 'Fastest / Lowest Plane-Change Δv' },
  { id: 'storm', label: 'Solar Storm Delay Caution' },
]

export const ZONES: { id: ZoneId; label: string; range: string; note: string }[] = [
  { id: 'leo', label: 'LEO', range: '~200–1,000 km', note: 'Below the main inner belt.' },
  { id: 'inner', label: 'Inner Van Allen Belt', range: '~1,000–6,000 km', note: 'Predominantly energetic protons.' },
  { id: 'slot', label: 'Slot Region', range: '~6,000–13,000 km', note: 'Quieter gap in calm weather.' },
  { id: 'outer', label: 'Outer Van Allen Belt', range: '~13,000–60,000 km', note: 'Predominantly energetic electrons; sensitive to solar storms.' },
  { id: 'open', label: 'Open Interplanetary Space', range: '> ~60,000 km', note: 'Trapped-belt flux drops. Solar particle events and galactic cosmic rays still apply.' },
]

export type BeltPoint = { xKm: number; yKm: number; altKm: number; zone: ZoneId; intensity: number }

export type PathMetrics = {
  pathId: PathId
  label: string
  peakZone: string
  transitHours: number
  transitLabel: string
  exposureIndex: number
  planeNote: string
  timingNote: string
  latitudeDeg: number
  speed: number
}

function finite(value: number): boolean {
  return Number.isFinite(value)
}

function clamp(value: number, min: number, max: number): number {
  if (!finite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function clampLatitude(value: number): number {
  return clamp(value, 0, 85)
}

export function clampSpeed(value: number): number {
  return clamp(value, 5, 100)
}

export function zoneForAltitude(altKm: number): ZoneId {
  if (!finite(altKm) || altKm < 1000) return 'leo'
  if (altKm < 6000) return 'inner'
  if (altKm < 13000) return 'slot'
  if (altKm < 60000) return 'outer'
  return 'open'
}

export function zoneLabel(id: ZoneId): string {
  return ZONES.find((zone) => zone.id === id)?.label ?? 'LEO'
}

function stormShape(storm: StormLevel): { outerGain: number; outerCenterKm: number; outerWidthKm: number; slotFill: number; swell: number } {
  if (storm === 'storm') return { outerGain: 2.15, outerCenterKm: 28000, outerWidthKm: 18000, slotFill: 0.42, swell: 1.28 }
  if (storm === 'moderate') return { outerGain: 1.45, outerCenterKm: 24000, outerWidthKm: 15000, slotFill: 0.18, swell: 1.12 }
  return { outerGain: 1, outerCenterKm: 22000, outerWidthKm: 12000, slotFill: 0.06, swell: 1 }
}

export function magneticLatitudeDeg(xKm: number, yKm: number): number {
  const radius = Math.hypot(xKm, yKm)
  if (!finite(radius) || radius <= 0) return 0
  const tilt = (DIPOLE_TILT_DEG * Math.PI) / 180
  const axisX = Math.sin(tilt)
  const axisY = Math.cos(tilt)
  const cosine = clamp((xKm * axisX + yKm * axisY) / radius, -1, 1)
  const colatitude = Math.acos(cosine) * (180 / Math.PI)
  const latitude = 90 - colatitude
  return finite(latitude) ? latitude : 0
}

export function beltIntensity(xKm: number, yKm: number, storm: StormLevel): number {
  const radius = Math.hypot(xKm, yKm)
  if (!finite(radius) || radius < EARTH_RADIUS_KM + 200) return 0
  const altKm = radius - EARTH_RADIUS_KM
  const magLat = magneticLatitudeDeg(xKm, yKm)
  const absLat = Math.abs(magLat)
  if (absLat > 78) return 0
  const latRad = (magLat * Math.PI) / 180
  const cosLat = Math.cos(latRad)
  const shell = radius / Math.max(cosLat * cosLat, 0.08)
  const eqAlt = shell - EARTH_RADIUS_KM
  if (!finite(eqAlt)) return 0
  const shape = stormShape(storm)
  const latWeight = Math.pow(Math.max(0, cosLat), 1.6)
  const inner = Math.exp(-(((eqAlt - 3200) / 1700) ** 2))
  const slot = shape.slotFill * Math.exp(-(((eqAlt - 9000) / 2800) ** 2))
  const outer = shape.outerGain * Math.exp(-(((eqAlt - shape.outerCenterKm) / shape.outerWidthKm) ** 2))
  const altitudeGate = altKm > 700 && altKm < 60000 * shape.swell ? 1 : altKm >= 60000 * shape.swell ? 0.08 : 0.15
  const intensity = (inner * 1.15 + slot + outer) * latWeight * altitudeGate
  return finite(intensity) ? clamp(intensity, 0, 4) : 0
}

export function samplePath(pathId: PathId, latitudeDeg: number, steps = 180): BeltPoint[] {
  const lat = clampLatitude(latitudeDeg)
  const count = Math.max(24, Math.min(360, Math.round(steps)))
  const points: BeltPoint[] = []
  for (let index = 0; index <= count; index += 1) {
    const t = index / count
    const altKm = 220 + t * 72000
    const radius = EARTH_RADIUS_KM + altKm
    let angle = (lat * Math.PI) / 180
    if (pathId === 'spiral') angle = (lat * Math.PI) / 180 + t * 7 * Math.PI * 2
    else if (pathId === 'polar') angle = ((Math.max(lat, 55) + t * 8) * Math.PI) / 180
    const xKm = radius * Math.cos(angle)
    const yKm = radius * Math.sin(angle)
    const zone = zoneForAltitude(altKm)
    points.push({ xKm, yKm, altKm, zone, intensity: beltIntensity(xKm, yKm, 'calm') })
  }
  return points
}

function rawExposure(pathId: PathId, latitudeDeg: number, speed: number, storm: StormLevel): number {
  const points = samplePath(pathId, latitudeDeg, 220)
  const pace = 100 / clampSpeed(speed)
  const dwell = pathId === 'spiral' ? 3.4 : pathId === 'polar' ? 0.85 : 1
  let sum = 0
  for (const point of points) {
    const intensity = beltIntensity(point.xKm, point.yKm, storm)
    if (point.altKm >= 1000 && point.altKm <= 60000 * stormShape(storm).swell) sum += intensity
  }
  const exposure = (sum / points.length) * pace * dwell * 18
  return finite(exposure) ? Math.max(0, exposure) : 0
}

const REFERENCE_EXPOSURE = rawExposure('spiral', 0, 8, 'storm')

export function exposureIndex(pathId: PathId, latitudeDeg: number, speed: number, storm: StormLevel): number {
  const raw = rawExposure(pathId, latitudeDeg, speed, storm)
  if (!finite(REFERENCE_EXPOSURE) || REFERENCE_EXPOSURE <= 0) return 0
  return clamp(Math.round((100 * raw) / REFERENCE_EXPOSURE), 0, 100)
}

export function transitHours(pathId: PathId, speed: number): number {
  const pace = 100 / clampSpeed(speed)
  const base = pathId === 'spiral' ? 96 : pathId === 'polar' ? 1.6 : 0.9
  const hours = base * pace
  return finite(hours) ? clamp(hours, 0.2, 400) : 0.2
}

export function transitLabel(hours: number): string {
  if (!finite(hours)) return '—'
  if (hours < 2) return `about ${hours.toFixed(1)} h (illustrative)`
  if (hours < 48) return `about ${Math.round(hours)} h (illustrative)`
  return `about ${Math.round(hours / 24)} days (illustrative)`
}

function peakZone(pathId: PathId, latitudeDeg: number, storm: StormLevel): string {
  const points = samplePath(pathId, latitudeDeg, 160)
  let best: ZoneId = 'leo'
  let bestIntensity = -1
  for (const point of points) {
    if (point.zone === 'leo' || point.zone === 'open') continue
    const intensity = beltIntensity(point.xKm, point.yKm, storm)
    if (intensity > bestIntensity) {
      bestIntensity = intensity
      best = point.zone
    }
  }
  return zoneLabel(best)
}

function planeNote(pathId: PathId, latitudeDeg: number): string {
  const lat = clampLatitude(latitudeDeg)
  if (pathId === 'polar' || lat >= 55) {
    return `High-latitude departure near ${lat.toFixed(0)}° leaves a steep inclination. A later plane change toward the ecliptic is the Δv trade-off. This note is educational, not a certified burn plan.`
  }
  if (pathId === 'spiral') {
    return `Low-thrust spiral near ${lat.toFixed(0)}° can slowly change the orbit, but the long dwell is the main cost. Plane-change Δv stays secondary to shielding and time.`
  }
  return `Near-equatorial departure near ${lat.toFixed(0)}° keeps the plane-change demand lower for a classic ecliptic escape, at the cost of a faster belt crossing.`
}

export function timingNote(storm: StormLevel): string {
  if (storm === 'storm') return 'Geomagnetic storm selected. Educational guidance: wait out the solar-storm spike before a belt transit. Outer-belt electrons can intensify and the slot can partly fill.'
  if (storm === 'moderate') return 'Moderate activity selected. Recheck space weather and consider delaying if the outer belt is the concern. This is not an operational forecast.'
  return 'Calm textbook weather selected. Real launch timing still depends on current solar-wind and geomagnetic conditions, which this sketch does not measure.'
}

export function pathMetrics(pathId: PathId, latitudeDeg: number, speed: number, storm: StormLevel): PathMetrics {
  const path = PATHS.find((item) => item.id === pathId) ?? PATHS[0]
  const hours = transitHours(pathId, speed)
  return {
    pathId,
    label: path.label,
    peakZone: peakZone(pathId, latitudeDeg, storm),
    transitHours: hours,
    transitLabel: transitLabel(hours),
    exposureIndex: exposureIndex(pathId, latitudeDeg, speed, storm),
    planeNote: planeNote(pathId, latitudeDeg),
    timingNote: timingNote(storm),
    latitudeDeg: clampLatitude(latitudeDeg),
    speed: clampSpeed(speed),
  }
}

export function recommendedPath(priority: PriorityId, storm: StormLevel): { pathId: PathId | null; badge: string; detail: string } {
  if (priority === 'storm' && storm !== 'calm') {
    return {
      pathId: null,
      badge: 'Highlight Recommended Trade-Off: Delay for the storm spike',
      detail: 'Solar Storm Delay Caution is selected and the sketch is not calm. Wait out the spike, then compare the corridors again. This is not a launch commit.',
    }
  }
  if (priority === 'plane') {
    return {
      pathId: 'equatorial',
      badge: 'Highlight Recommended Trade-Off: Fast Equatorial Transit',
      detail: 'Fastest / Lowest Plane-Change Δv favors a quick near-equatorial chemical punch through the belts.',
    }
  }
  if (priority === 'storm') {
    return {
      pathId: 'polar',
      badge: 'Highlight Recommended Trade-Off: Polar Corridor after a calm check',
      detail: 'Weather is sketched as calm. A polar corridor keeps relative trapped-belt exposure lower if the later plane-change cost is acceptable.',
    }
  }
  return {
    pathId: 'polar',
    badge: 'Highlight Recommended Trade-Off: High-Latitude / Polar Corridor',
    detail: 'Lowest Relative Belt Exposure favors the polar corridor, which crosses the torus where trapped flux is thinner. The trade-off is inclination and plane-change Δv.',
  }
}

export function craftZone(pathId: PathId, latitudeDeg: number, progress: number, storm: StormLevel): { altKm: number; zone: string; intensity: number } {
  const points = samplePath(pathId, latitudeDeg, 120)
  const t = clamp(progress, 0, 1)
  const index = Math.round(t * (points.length - 1))
  const point = points[index] ?? points[0]
  const intensity = beltIntensity(point.xKm, point.yKm, storm)
  return {
    altKm: finite(point.altKm) ? point.altKm : 0,
    zone: zoneLabel(point.zone),
    intensity: finite(intensity) ? intensity : 0,
  }
}

export const BRIEFING_CARDS = [
  {
    id: 'dipole',
    title: 'Why the belts are donut-shaped',
    body: 'Earth’s magnetic field is close to a dipole. Charged particles gyrate around field lines and bounce between mirror points, so the trapped population forms a torus around the magnetic equator rather than a uniform shell. The sketch tilts that dipole by about 11°, the usual textbook offset from the rotation axis.',
  },
  {
    id: 'saa',
    title: 'South Atlantic Anomaly',
    body: 'The dipole is also offset from Earth’s center, so the inner belt reaches lower altitudes over the South Atlantic. Spacecraft in low orbit can see a higher particle flux there. Real boundaries move with solar weather; this drawing does not track a live anomaly.',
  },
  {
    id: 'shield',
    title: 'Inner protons, outer electrons, and shielding',
    body: 'The inner belt is dominated by energetic protons. The outer belt is dominated by energetic electrons and changes strongly with storms. Conceptually, denser high-Z material can help with some electron bremsstrahlung concerns, while hydrogen-rich or low-Z layers are discussed for proton energy loss. Real shielding design needs certified analysis. This card is only a classroom contrast.',
  },
  {
    id: 'deep',
    title: 'Leaving the belts is not leaving space radiation',
    body: 'Beyond about 60,000 km the trapped Van Allen populations fall away, but solar particle events and galactic cosmic rays remain. An exit path that avoids trapped-belt dwell does not make deep space radiation-free.',
  },
] as const

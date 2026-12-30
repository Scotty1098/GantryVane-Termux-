export const TIME_NOTE = 'Conceptual Time & Relativity Lab — Established clock effects are separated from unproven and fictional ideas.'

export const C_MPS = 299792458
export const MAX_BETA = 0.9999

export type TimeMode = 'sr' | 'gr' | 'wormhole'
export type TimeBadge = 'Established Physics' | 'Theoretical / Unproven' | 'Fictional / Sci-Fi'
export type BodyId = 'earth' | 'sun' | 'neutron' | 'blackhole'

export const SPEED_PRESETS = [
  { id: 'jet', label: 'Jetliner', beta: 250 / C_MPS },
  { id: 'iss', label: 'ISS', beta: 7660 / C_MPS },
  { id: 'gps', label: 'GPS Satellite', beta: 3874 / C_MPS },
  { id: 'ship90', label: '0.90c Ship', beta: 0.9 },
  { id: 'ship99', label: '0.99c Ship', beta: 0.99 },
] as const

export const BODIES: { id: BodyId; name: string; rsM: number; minRM: number; defaultRM: number }[] = [
  { id: 'earth', name: 'Earth', rsM: 0.00887, minRM: 6.371e6, defaultRM: 6.371e6 },
  { id: 'sun', name: 'Sun', rsM: 2953, minRM: 6.96e8, defaultRM: 6.96e8 },
  { id: 'neutron', name: 'Neutron Star', rsM: 4150, minRM: 12000, defaultRM: 14000 },
  { id: 'blackhole', name: 'Black Hole', rsM: 29530, minRM: 29530 * 1.05, defaultRM: 29530 * 3 },
]

export const PARADOX_CARDS = [
  { id: 'grandfather', title: 'Grandfather Paradox', badge: 'Fictional / Sci-Fi' as TimeBadge, body: 'A story problem asks what happens if a traveler prevents their own departure. It is a fiction and logic puzzle, not a measured effect.' },
  { id: 'bootstrap', title: 'Bootstrap Paradox', badge: 'Fictional / Sci-Fi' as TimeBadge, body: 'An object or piece of information appears with no origin because it was brought from the future. This is a speculative story pattern.' },
  { id: 'novikov', title: 'Self-Consistent Loop (Novikov)', badge: 'Theoretical / Unproven' as TimeBadge, body: 'One speculative proposal says only self-consistent histories could occur if closed paths existed. No experiment has shown such a path.' },
  { id: 'branch', title: 'Branching Timelines (Sci-Fi)', badge: 'Fictional / Sci-Fi' as TimeBadge, body: 'Many stories send a changed past into a separate branch. That device is fiction, not an established model of measured time dilation.' },
  { id: 'chrono', title: 'Chronology Protection Conjecture', badge: 'Theoretical / Unproven' as TimeBadge, body: 'A theoretical conjecture suggests the laws of physics may prevent closed timelike curves. It remains unproven.' },
]

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function safeBeta(value: number): number {
  return clamp(value, 0, MAX_BETA)
}

export function lorentzGamma(beta: number): number {
  const b = safeBeta(beta)
  const inside = 1 - b * b
  if (!(inside > 0)) return 1 / Math.sqrt(1 - MAX_BETA * MAX_BETA)
  const gamma = 1 / Math.sqrt(inside)
  return Number.isFinite(gamma) ? gamma : 1
}

export function lengthFactor(beta: number): number {
  const factor = Math.sqrt(Math.max(0, 1 - safeBeta(beta) ** 2))
  return Number.isFinite(factor) ? factor : 0
}

export function bodyById(id: string) {
  return BODIES.find((item) => item.id === id) ?? BODIES[0]
}

export function safeRadius(bodyId: string, radiusM: number): number {
  const body = bodyById(bodyId)
  const floor = Math.max(body.rsM * 1.001, body.minRM)
  return clamp(radiusM, floor, floor * 40)
}

export function gravitationalRatio(bodyId: string, radiusM: number): number {
  const body = bodyById(bodyId)
  const radius = safeRadius(bodyId, radiusM)
  const inside = 1 - body.rsM / radius
  if (!(inside > 0)) return 0
  const ratio = Math.sqrt(inside)
  return Number.isFinite(ratio) ? ratio : 0
}

export function tripResult(earthYears: number, beta: number): { earthYears: number; shipYears: number; lightYears: number; gamma: number } {
  const years = clamp(earthYears, 0.001, 10000)
  const b = safeBeta(beta)
  const gamma = lorentzGamma(b)
  const shipYears = gamma > 0 ? years / gamma : years
  const lightYears = b * years
  return {
    earthYears: years,
    shipYears: Number.isFinite(shipYears) ? shipYears : 0,
    lightYears: Number.isFinite(lightYears) ? lightYears : 0,
    gamma,
  }
}

export function formatClock(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0
  const h = Math.floor(safe / 3600)
  const m = Math.floor((safe % 3600) / 60)
  const s = safe % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`
}

export function scenarioSummary(mode: TimeMode, beta: number, bodyId: string, radiusM: number, earthYears: number): string {
  if (mode === 'gr') {
    const body = bodyById(bodyId)
    const ratio = gravitationalRatio(bodyId, radiusM)
    return `Gravitational time dilation near ${body.name}. Clock ratio ${ratio.toFixed(6)} at radius ${safeRadius(bodyId, radiusM).toExponential(3)} m. Established general-relativity clock effect, outside the Schwarzschild radius.`
  }
  if (mode === 'wormhole') {
    return 'Wormhole and folded-spacetime sketch. Backward time travel remains theoretical and unproven, with exotic negative-energy requirements and the chronology protection conjecture.'
  }
  const trip = tripResult(earthYears, beta)
  return `Special-relativity trip at ${(safeBeta(beta) * 100).toFixed(4)}% c. Lorentz gamma ${trip.gamma.toFixed(6)}. Earth time ${trip.earthYears.toFixed(3)} yr, ship time ${trip.shipYears.toFixed(3)} yr, distance ${trip.lightYears.toFixed(3)} ly. Approaching light speed requires enormous energy.`
}

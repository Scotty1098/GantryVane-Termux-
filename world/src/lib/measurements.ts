export const AU_KM = 149_597_870.7
export const LY_KM = 9.4607304725808e12
export const PC_LY = 3.261563777
export const C_KMS = 299_792.458
export const MI_KM = 1.609344

export const MEASURE_NOTE = 'Approximate educational reference values. Planet-to-planet distances vary across orbits. Distant star and galaxy distances have parallax or distance-ladder uncertainty. For high-redshift galaxies, light-travel time is much smaller than the current comoving distance. Real cataloged stars and galaxies stay separate from fictional Other Worlds.'

export type PlanetBody = {
  id: string
  name: string
  aAU: number
  e: number
  parent?: 'earth'
}

export const PLANETS: PlanetBody[] = [
  { id: 'sun', name: 'Sun', aAU: 0, e: 0 },
  { id: 'mercury', name: 'Mercury', aAU: 0.387098, e: 0.20563 },
  { id: 'venus', name: 'Venus', aAU: 0.723332, e: 0.006772 },
  { id: 'earth', name: 'Earth', aAU: 1.000001, e: 0.0167086 },
  { id: 'moon', name: 'Moon', aAU: 384_400 / AU_KM, e: 0.0549, parent: 'earth' },
  { id: 'mars', name: 'Mars', aAU: 1.523679, e: 0.0934 },
  { id: 'ceres', name: 'Ceres', aAU: 2.7675, e: 0.0758 },
  { id: 'jupiter', name: 'Jupiter', aAU: 5.2044, e: 0.0489 },
  { id: 'saturn', name: 'Saturn', aAU: 9.5826, e: 0.0565 },
  { id: 'uranus', name: 'Uranus', aAU: 19.2184, e: 0.046381 },
  { id: 'neptune', name: 'Neptune', aAU: 30.11, e: 0.009456 },
  { id: 'pluto', name: 'Pluto', aAU: 39.482, e: 0.2488 },
]

export type StarBody = {
  id: string
  name: string
  raHours: number
  decDeg: number
  distLy: number
  note: string
}

export const STARS: StarBody[] = [
  { id: 'sun', name: 'Sun', raHours: 0, decDeg: 0, distLy: 0, note: 'Origin of this catalog. Distance 0.' },
  { id: 'proxima', name: 'Proxima Centauri', raHours: 14.495, decDeg: -62.68, distLy: 4.2465, note: 'Nearest known star to the Sun. About 4.25 ly.' },
  { id: 'aca', name: 'Alpha Centauri A', raHours: 14.66, decDeg: -60.83, distLy: 4.37, note: 'Bright component of the Alpha Centauri system.' },
  { id: 'acb', name: 'Alpha Centauri B', raHours: 14.66, decDeg: -60.84, distLy: 4.37, note: 'Companion of Alpha Centauri A.' },
  { id: 'barnard', name: "Barnard's Star", raHours: 17.963, decDeg: 4.69, distLy: 5.96, note: 'Nearby red dwarf with a large proper motion.' },
  { id: 'wolf359', name: 'Wolf 359', raHours: 10.941, decDeg: 7.01, distLy: 7.86, note: 'Nearby red dwarf.' },
  { id: 'sirius', name: 'Sirius', raHours: 6.752, decDeg: -16.72, distLy: 8.60, note: 'Brightest star in Earth’s night sky.' },
  { id: 'eps-eri', name: 'Epsilon Eridani', raHours: 3.549, decDeg: -9.46, distLy: 10.5, note: 'Nearby Sun-like star with a debris disk.' },
  { id: 'tau-ceti', name: 'Tau Ceti', raHours: 1.734, decDeg: -15.94, distLy: 11.9, note: 'Nearby Sun-like star.' },
  { id: 'procyon', name: 'Procyon', raHours: 7.655, decDeg: 5.22, distLy: 11.46, note: 'Bright nearby star.' },
  { id: 'trappist', name: 'TRAPPIST-1', raHours: 23.108, decDeg: -5.04, distLy: 40.7, note: 'Ultracool dwarf with confirmed planets.' },
  { id: 'vega', name: 'Vega', raHours: 18.616, decDeg: 38.78, distLy: 25.04, note: 'Bright star used as a historical photometric standard.' },
  { id: 'altair', name: 'Altair', raHours: 19.846, decDeg: 8.87, distLy: 16.7, note: 'Nearby bright star.' },
  { id: 'arcturus', name: 'Arcturus', raHours: 14.261, decDeg: 19.18, distLy: 36.7, note: 'Bright orange giant.' },
  { id: 'aldebaran', name: 'Aldebaran', raHours: 4.599, decDeg: 16.51, distLy: 65.3, note: 'Orange giant in Taurus.' },
  { id: 'betelgeuse', name: 'Betelgeuse', raHours: 5.919, decDeg: 7.41, distLy: 548, note: 'Red supergiant. Published distance is uncertain.' },
  { id: 'rigel', name: 'Rigel', raHours: 5.242, decDeg: -8.20, distLy: 860, note: 'Blue supergiant. Published distance is uncertain.' },
  { id: 'polaris', name: 'Polaris', raHours: 2.530, decDeg: 89.26, distLy: 433, note: 'North Star. Distance is approximate.' },
  { id: 'deneb', name: 'Deneb', raHours: 20.690, decDeg: 45.28, distLy: 2615, note: 'Distant supergiant. Published parallax uncertainty is large.' },
  { id: 'kepler186', name: 'Kepler-186', raHours: 19.910, decDeg: 43.95, distLy: 582, note: 'Red dwarf with a confirmed planet. Distance is approximate.' },
]

export const SPEEDS = [
  { id: 'car', label: 'Car 100 km/h', kms: 100 / 3600 },
  { id: 'jet', label: 'Jet 900 km/h', kms: 900 / 3600 },
  { id: 'probe', label: 'Probe 20 km/s', kms: 20 },
  { id: 'c1', label: '1% c', kms: C_KMS * 0.01 },
  { id: 'c10', label: '10% c', kms: C_KMS * 0.1 },
  { id: 'c', label: 'Light speed c', kms: C_KMS },
] as const

function finite(value: number): boolean {
  return Number.isFinite(value)
}

export function planetById(id: string): PlanetBody {
  return PLANETS.find((item) => item.id === id) ?? PLANETS[3]
}

function helioRange(body: PlanetBody): { min: number; max: number; mean: number } {
  if (body.id === 'sun') return { min: 0, max: 0, mean: 0 }
  if (body.parent === 'earth') {
    const earth = planetById('earth')
    const moon = body.aAU
    return {
      min: Math.max(0, earth.aAU * (1 - earth.e) - moon * (1 + body.e)),
      max: earth.aAU * (1 + earth.e) + moon * (1 + body.e),
      mean: earth.aAU,
    }
  }
  return { min: body.aAU * (1 - body.e), max: body.aAU * (1 + body.e), mean: body.aAU }
}

export function planetSeparation(aId: string, bId: string, phaseDeg: number): { minKm: number; maxKm: number; phaseKm: number; meanKm: number } | { error: string } {
  if (!finite(phaseDeg)) return { error: 'Orbital phase must be a finite angle.' }
  const a = planetById(aId)
  const b = planetById(bId)
  if (a.id === b.id) return { minKm: 0, maxKm: 0, phaseKm: 0, meanKm: 0 }
  const ra = helioRange(a)
  const rb = helioRange(b)
  let minAU = 0
  let maxAU = 0
  if (a.id === 'sun') {
    minAU = rb.min
    maxAU = rb.max
  } else if (b.id === 'sun') {
    minAU = ra.min
    maxAU = ra.max
  } else if (a.parent === 'earth' && b.id === 'earth') {
    minAU = a.aAU * (1 - a.e)
    maxAU = a.aAU * (1 + a.e)
  } else if (b.parent === 'earth' && a.id === 'earth') {
    minAU = b.aAU * (1 - b.e)
    maxAU = b.aAU * (1 + b.e)
  } else {
    minAU = Math.max(0, Math.min(Math.abs(ra.min - rb.max), Math.abs(rb.min - ra.max)))
    maxAU = ra.max + rb.max
  }
  const phase = ((phaseDeg % 360) + 360) % 360
  const rad = (phase * Math.PI) / 180
  const r1 = a.id === 'sun' ? 0 : a.parent === 'earth' ? planetById('earth').aAU : a.aAU
  const r2 = b.id === 'sun' ? 0 : b.parent === 'earth' ? planetById('earth').aAU : b.aAU
  let phaseAU = Math.sqrt(Math.max(0, r1 * r1 + r2 * r2 - 2 * r1 * r2 * Math.cos(rad)))
  if (a.parent === 'earth' || b.parent === 'earth') {
    const moon = a.parent === 'earth' ? a : b.parent === 'earth' ? b : null
    if (moon && ((a.id === 'earth') || (b.id === 'earth'))) phaseAU = moon.aAU
  }
  const meanAU = a.id === 'sun' ? rb.mean : b.id === 'sun' ? ra.mean : Math.abs(ra.mean - rb.mean)
  const pack = {
    minKm: minAU * AU_KM,
    maxKm: maxAU * AU_KM,
    phaseKm: phaseAU * AU_KM,
    meanKm: meanAU * AU_KM,
  }
  if (![pack.minKm, pack.maxKm, pack.phaseKm, pack.meanKm].every(finite)) return { error: 'The planet distance overflowed.' }
  return pack
}

export function formatDistance(km: number) {
  return {
    km,
    mi: km / MI_KM,
    au: km / AU_KM,
    ly: km / LY_KM,
    pc: km / LY_KM / PC_LY,
  }
}

export function lightTime(km: number): { seconds: number; minutes: number; hours: number; years: number } | { error: string } {
  if (!finite(km) || km < 0) return { error: 'Distance must be zero or greater.' }
  const seconds = km / C_KMS
  return { seconds, minutes: seconds / 60, hours: seconds / 3600, years: seconds / (86400 * 365.25) }
}

export function travelHours(km: number, speedKms: number): number | string {
  if (!finite(km) || km < 0) return 'Distance must be zero or greater.'
  if (!finite(speedKms) || speedKms <= 0) return 'Speed must be greater than zero.'
  const hours = km / speedKms / 3600
  return finite(hours) ? hours : 'The travel time overflowed.'
}

export function starXYZ(raHours: number, decDeg: number, distLy: number): { x: number; y: number; z: number } | { error: string } {
  if (![raHours, decDeg, distLy].every(finite)) return { error: 'Enter finite coordinates.' }
  if (raHours < 0 || raHours >= 24) return { error: 'Right ascension must be from 0 to 24 hours.' }
  if (decDeg < -90 || decDeg > 90) return { error: 'Declination must be from -90 to 90 degrees.' }
  if (distLy < 0) return { error: 'Distance must be zero or greater.' }
  const ra = (raHours * 15 * Math.PI) / 180
  const dec = (decDeg * Math.PI) / 180
  return {
    x: distLy * Math.cos(dec) * Math.cos(ra),
    y: distLy * Math.cos(dec) * Math.sin(ra),
    z: distLy * Math.sin(dec),
  }
}

export function starDistance(a: { raHours: number; decDeg: number; distLy: number }, b: { raHours: number; decDeg: number; distLy: number }): { ly: number; pc: number; au: number; km: number; mi: number } | { error: string } {
  const left = starXYZ(a.raHours, a.decDeg, a.distLy)
  const right = starXYZ(b.raHours, b.decDeg, b.distLy)
  if ('error' in left) return left
  if ('error' in right) return right
  const ly = Math.hypot(left.x - right.x, left.y - right.y, left.z - right.z)
  if (!finite(ly)) return { error: 'The star distance overflowed.' }
  const km = ly * LY_KM
  return { ly, pc: ly / PC_LY, au: km / AU_KM, km, mi: km / MI_KM }
}

export function parseCustomStar(ra: string, dec: string, dist: string): { raHours: number; decDeg: number; distLy: number } | { error: string } {
  const raHours = Number(ra)
  const decDeg = Number(dec)
  const distLy = Number(dist)
  const point = starXYZ(raHours, decDeg, distLy)
  if ('error' in point) return point
  return { raHours, decDeg, distLy }
}

const UNIT_KM: Record<string, number> = {
  km: 1,
  mi: MI_KM,
  AU: AU_KM,
  'light-seconds': C_KMS,
  'light-minutes': C_KMS * 60,
  'light-hours': C_KMS * 3600,
  'light-days': C_KMS * 86400,
  'light-years': LY_KM,
  kly: LY_KM * 1e3,
  Mly: LY_KM * 1e6,
  Gly: LY_KM * 1e9,
  parsecs: LY_KM * PC_LY,
  kpc: LY_KM * PC_LY * 1e3,
  Mpc: LY_KM * PC_LY * 1e6,
  Gpc: LY_KM * PC_LY * 1e9,
}

export const DISTANCE_UNITS = Object.keys(UNIT_KM)

export function convertDistance(value: number, from: string, to: string): number | string {
  if (!finite(value)) return 'Enter a finite number.'
  if (value < 0) return 'Distance cannot be negative.'
  if (!(from in UNIT_KM) || !(to in UNIT_KM)) return 'Choose supported distance units.'
  const km = value * UNIT_KM[from]
  const result = km / UNIT_KM[to]
  return finite(result) ? result : 'The conversion overflowed.'
}

export function csvSafe(value: string): string {
  const text = /^[=+\-@]/.test(value) ? `'${value}` : value
  return `"${text.replaceAll('"', '""')}"`
}

export type GalaxyGroup = 'Satellite' | 'Local Group' | 'Nearby' | 'Cluster' | 'Early Universe' | 'Horizon'

export type GalaxyBody = {
  id: string
  name: string
  raHours: number | null
  decDeg: number | null
  distLy: number
  lightTravelLy: number
  comovingLy: number
  z: number
  group: GalaxyGroup
  rangeNote: string
  note: string
}

export const GALAXIES: GalaxyBody[] = [
  { id: 'earth', name: 'Earth', raHours: 0, decDeg: 0, distLy: 0, lightTravelLy: 0, comovingLy: 0, z: 0, group: 'Nearby', rangeNote: 'Origin for Earth-to-galaxy distances.', note: 'Observer origin. Distance 0.' },
  { id: 'sgra', name: 'Milky Way Center / Sgr A*', raHours: 17.761, decDeg: -29.008, distLy: 26_700, lightTravelLy: 26_700, comovingLy: 26_700, z: 0, group: 'Nearby', rangeNote: 'About 26,700 ly.', note: 'Approximate published distance to the Galactic Center. Inside the Milky Way, not another galaxy.' },
  { id: 'sagdwarf', name: 'Sagittarius Dwarf', raHours: 18.92, decDeg: -30.48, distLy: 70_000, lightTravelLy: 70_000, comovingLy: 70_000, z: 0, group: 'Satellite', rangeNote: 'About 65–70 kly.', note: 'Milky Way satellite galaxy. Distance-ladder uncertainty remains.' },
  { id: 'lmc', name: 'Large Magellanic Cloud', raHours: 5.393, decDeg: -69.756, distLy: 163_000, lightTravelLy: 163_000, comovingLy: 163_000, z: 0, group: 'Satellite', rangeNote: 'About 163 kly.', note: 'Nearest large satellite of the Milky Way.' },
  { id: 'smc', name: 'Small Magellanic Cloud', raHours: 0.879, decDeg: -72.83, distLy: 200_000, lightTravelLy: 200_000, comovingLy: 200_000, z: 0, group: 'Satellite', rangeNote: 'About 200 kly.', note: 'Milky Way satellite. Published distance is approximate.' },
  { id: 'm31', name: 'Andromeda / M31', raHours: 0.712, decDeg: 41.269, distLy: 2.54e6, lightTravelLy: 2.54e6, comovingLy: 2.54e6, z: 0, group: 'Local Group', rangeNote: 'About 2.54 Mly.', note: 'Nearest large spiral galaxy. Approximate published educational estimate.' },
  { id: 'm33', name: 'Triangulum / M33', raHours: 1.564, decDeg: 30.66, distLy: 2.73e6, lightTravelLy: 2.73e6, comovingLy: 2.73e6, z: 0, group: 'Local Group', rangeNote: 'About 2.73–3.0 Mly.', note: 'Local Group spiral. Published distances span a range.' },
  { id: 'sculptor', name: 'Sculptor / NGC 253', raHours: 0.792, decDeg: -25.29, distLy: 11.4e6, lightTravelLy: 11.4e6, comovingLy: 11.4e6, z: 0.001, group: 'Nearby', rangeNote: 'About 11.4 Mly.', note: 'Nearby starburst galaxy. Approximate published estimate.' },
  { id: 'm81', name: "Bode's Galaxy / M81", raHours: 9.926, decDeg: 69.07, distLy: 12e6, lightTravelLy: 12e6, comovingLy: 12e6, z: 0, group: 'Nearby', rangeNote: 'About 12 Mly.', note: 'Nearby spiral. Approximate published estimate.' },
  { id: 'cena', name: 'Centaurus A', raHours: 13.424, decDeg: -43.02, distLy: 12e6, lightTravelLy: 12e6, comovingLy: 12e6, z: 0.002, group: 'Nearby', rangeNote: 'About 11–13 Mly.', note: 'Nearby radio galaxy. Published distance has a range.' },
  { id: 'm51', name: 'Whirlpool / M51', raHours: 13.498, decDeg: 47.20, distLy: 23e6, lightTravelLy: 23e6, comovingLy: 23e6, z: 0.002, group: 'Nearby', rangeNote: 'About 23–31 Mly.', note: 'Interacting spiral. Published distance estimates differ.' },
  { id: 'm104', name: 'Sombrero / M104', raHours: 12.666, decDeg: -11.62, distLy: 31e6, lightTravelLy: 31e6, comovingLy: 31e6, z: 0.003, group: 'Nearby', rangeNote: 'About 29–31 Mly.', note: 'Nearby galaxy with a prominent dust lane.' },
  { id: 'm87', name: 'Virgo Cluster / M87', raHours: 12.514, decDeg: 12.39, distLy: 54e6, lightTravelLy: 54e6, comovingLy: 54e6, z: 0.004, group: 'Cluster', rangeNote: 'About 53–55 Mly.', note: 'Giant elliptical in the Virgo Cluster. Approximate published estimate.' },
  { id: 'hercules', name: 'Hercules Cluster', raHours: 16.08, decDeg: 17.75, distLy: 500e6, lightTravelLy: 500e6, comovingLy: 500e6, z: 0.037, group: 'Cluster', rangeNote: 'About 500 Mly.', note: 'Galaxy cluster. Redshift is below 0.1, so one approximate distance is shown, with distance-ladder uncertainty.' },
  { id: '3c273', name: 'Quasar 3C 273', raHours: 12.485, decDeg: 2.05, distLy: 2.4e9, lightTravelLy: 2.4e9, comovingLy: 2.5e9, z: 0.158, group: 'Nearby', rangeNote: 'About 2.4 Gly light-travel time.', note: 'High-redshift quasar. Light-travel time and current comoving distance are different quantities.' },
  { id: 'gnz11', name: 'GN-z11', raHours: 12.606, decDeg: 62.24, distLy: 32e9, lightTravelLy: 13.4e9, comovingLy: 32e9, z: 10.6, group: 'Early Universe', rangeNote: 'About 13.4 Gly light-travel time and about 32 Gly comoving.', note: 'Early-universe galaxy. Cosmic expansion makes light-travel time much smaller than the current comoving distance.' },
  { id: 'jades', name: 'JADES-GS-z14-0', raHours: 3.544, decDeg: -27.80, distLy: 33.6e9, lightTravelLy: 13.5e9, comovingLy: 33.6e9, z: 14.32, group: 'Early Universe', rangeNote: 'About 13.5 Gly light-travel time and about 33.6 Gly comoving.', note: 'Very high-redshift galaxy. Light-travel time and comoving distance must both be shown.' },
  { id: 'horizon', name: 'Observable Universe Edge', raHours: null, decDeg: null, distLy: 46.5e9, lightTravelLy: 13.8e9, comovingLy: 46.5e9, z: 1100, group: 'Horizon', rangeNote: 'About 13.8 Gly light-travel horizon, about 46.5 Gly comoving radius, and about 93 Gly diameter.', note: 'The observable horizon is not a galaxy and has no sky coordinates. It is the edge of what can be observed from Earth.' },
]

export function galaxyById(id: string): GalaxyBody {
  return GALAXIES.find((item) => item.id === id) ?? GALAXIES[0]
}

export function formatLyScale(ly: number): string {
  if (!Number.isFinite(ly) || ly < 0) return 'Distance must be zero or greater.'
  if (ly === 0) return '0 ly'
  if (ly >= 1e9) return `${(ly / 1e9).toFixed(2)} Gly`
  if (ly >= 1e6) return `${(ly / 1e6).toFixed(2)} Mly`
  if (ly >= 1e3) return `${(ly / 1e3).toFixed(1)} kly`
  return `${ly.toFixed(2)} ly`
}

export function galaxyUnits(ly: number): { ly: number; kly: number; mly: number; gly: number; pc: number; kpc: number; mpc: number; gpc: number; au: number; km: number; mi: number } | { error: string } {
  if (!Number.isFinite(ly) || ly < 0) return { error: 'Distance must be zero or greater.' }
  const km = ly * LY_KM
  const pc = ly / PC_LY
  const packed = { ly, kly: ly / 1e3, mly: ly / 1e6, gly: ly / 1e9, pc, kpc: pc / 1e3, mpc: pc / 1e6, gpc: pc / 1e9, au: km / AU_KM, km, mi: km / MI_KM }
  if (!Object.values(packed).every(Number.isFinite)) return { error: 'The galaxy distance overflowed.' }
  return packed
}

export function showGalaxyUnits(ly: number): string {
  const packed = galaxyUnits(ly)
  if ('error' in packed) return packed.error
  return `${formatLyScale(ly)} · ${packed.ly.toExponential(4)} ly · ${packed.kly.toExponential(4)} kly · ${packed.mly.toExponential(4)} Mly · ${packed.gly.toExponential(4)} Gly · ${packed.pc.toExponential(4)} pc · ${packed.kpc.toExponential(4)} kpc · ${packed.mpc.toExponential(4)} Mpc · ${packed.gpc.toExponential(4)} Gpc · ${packed.au.toExponential(4)} AU · ${packed.km.toExponential(4)} km · ${packed.mi.toExponential(4)} mi`
}

export function lcdmLookback(z: number): { lightTravelGly: number; comovingGly: number } | { error: string } {
  if (!Number.isFinite(z) || z < 0) return { error: 'Redshift must be zero or greater.' }
  if (z === 0) return { lightTravelGly: 0, comovingGly: 0 }
  const h0 = 67.4
  const om = 0.315
  const ol = 0.685
  const steps = 2400
  let chi = 0
  let light = 0
  for (let i = 0; i < steps; i += 1) {
    const z0 = (z * i) / steps
    const z1 = (z * (i + 1)) / steps
    const zm = (z0 + z1) / 2
    const e = Math.sqrt(om * (1 + zm) ** 3 + ol)
    if (!Number.isFinite(e) || e <= 0) return { error: 'The cosmological integral failed.' }
    const dz = z1 - z0
    chi += dz / e
    light += dz / ((1 + zm) * e)
  }
  const mpcKm = LY_KM * PC_LY * 1e6
  const hubbleMpc = C_KMS / h0
  const comovingGly = (hubbleMpc * chi * mpcKm) / LY_KM / 1e9
  const lightTravelGly = (hubbleMpc * light * mpcKm) / LY_KM / 1e9
  if (![comovingGly, lightTravelGly].every(Number.isFinite)) return { error: 'The cosmological distance overflowed.' }
  return { lightTravelGly, comovingGly }
}

function galaxyPoint(body: GalaxyBody): { raHours: number; decDeg: number; distLy: number } | { error: string } {
  if (body.raHours === null || body.decDeg === null) return { error: 'This object has no sky coordinates for a 3D separation.' }
  if (body.z > 0.1) return { error: 'A Euclidean galaxy-to-galaxy distance is not meaningful for high-redshift objects. Light-travel time and comoving distance differ.' }
  return { raHours: body.id === 'earth' ? 0 : body.raHours, decDeg: body.id === 'earth' ? 0 : body.decDeg, distLy: body.id === 'earth' ? 0 : body.distLy }
}

export function galaxySeparation(aId: string, bId: string): {
  kind: 'earth' | 'euclidean' | 'horizon'
  lightTravelLy: number
  comovingLy: number
  split: boolean
  note: string
} | { error: string } {
  const a = galaxyById(aId)
  const b = galaxyById(bId)
  if (a.id === b.id) return { kind: 'earth', lightTravelLy: 0, comovingLy: 0, split: false, note: 'Same object. Distance 0.' }
  const earthSide = a.id === 'earth' ? b : b.id === 'earth' ? a : null
  if (earthSide) {
    const split = earthSide.z > 0.1 || earthSide.group === 'Horizon' || earthSide.group === 'Early Universe'
    return {
      kind: earthSide.group === 'Horizon' ? 'horizon' : 'earth',
      lightTravelLy: earthSide.lightTravelLy,
      comovingLy: earthSide.comovingLy,
      split,
      note: split
        ? 'Light-travel time and current comoving distance are different. One number does not cover both for z > 0.1.'
        : `${earthSide.rangeNote} Approximate published educational estimate with distance-ladder uncertainty.`,
    }
  }
  if (a.group === 'Horizon' || b.group === 'Horizon') return { error: 'The observable horizon is not a sky object. Galaxy-to-horizon Euclidean distance is not defined.' }
  const left = galaxyPoint(a)
  const right = galaxyPoint(b)
  if ('error' in left) return left
  if ('error' in right) return right
  const sep = starDistance(left, right)
  if ('error' in sep) return sep
  return {
    kind: 'euclidean',
    lightTravelLy: sep.ly,
    comovingLy: sep.ly,
    split: false,
    note: 'Approximate 3D Euclidean separation from published (RA, Dec, distance) coordinates. This is not a precision survey measurement.',
  }
}

export const DISTANCE_LADDER = [
  { id: 'moon', label: 'Moon', ly: 384_400 / LY_KM },
  { id: 'mars', label: 'Mars', ly: (1.523679 * AU_KM) / LY_KM },
  { id: 'neptune', label: 'Neptune', ly: (30.11 * AU_KM) / LY_KM },
  { id: 'proxima', label: 'Proxima', ly: 4.2465 },
  { id: 'sgra', label: 'MW Center', ly: 26_700 },
  { id: 'lmc', label: 'LMC', ly: 163_000 },
  { id: 'm31', label: 'Andromeda', ly: 2.54e6 },
  { id: 'm87', label: 'M87', ly: 54e6 },
  { id: 'gnz11', label: 'GN-z11', ly: 32e9 },
  { id: 'horizon', label: 'Horizon', ly: 46.5e9 },
]

export const UNIVERSE_CARDS = [
  {
    id: 'horizon-same',
    title: 'Beyond Our Cosmic Horizon (Unobservable Same Universe)',
    body: 'The observable universe has an approximate comoving radius of about 46.5 billion light-years and a light-travel horizon of about 13.8 billion years. That horizon is a limit of observation from Earth. The full extent of our own universe beyond that horizon is unknown. Regions beyond the horizon are still part of the same universe if space continues, but they are not currently observable from Earth.',
    question: 'What is beyond our cosmic horizon?',
    answer: 'The observable universe has an approximate comoving radius of about 46.5 billion light-years. The full extent of our own universe beyond that horizon is unknown.',
  },
  {
    id: 'level1',
    title: 'Level I Multiverse / Hubble Volumes',
    body: 'A Level I multiverse is a speculative idea that space continues far beyond our Hubble volume, with other patches that have the same physical laws. Any textbook order-of-magnitude figure for how far such a patch might begin is purely hypothetical. It is not a measured distance from Earth.',
    question: 'What is a Level I multiverse?',
    answer: 'A Level I multiverse is a speculative idea of far-off patches of the same space beyond our horizon. Any textbook distance figure is hypothetical and not measured.',
  },
  {
    id: 'inflation',
    title: 'Eternal Inflation / Bubble Universes',
    body: 'Eternal inflation is a theoretical picture in which inflating space produces pocket or bubble universes. There is no confirmed observation of another bubble, no measured distance from Earth to one, and no known travel path.',
    question: 'Are bubble universes observed?',
    answer: 'Bubble universes from eternal inflation are theoretical. There is no confirmed observation, no measured distance, and no known travel path.',
  },
  {
    id: 'many-worlds',
    title: 'Many-Worlds Interpretation (Quantum Mechanics)',
    body: 'The many-worlds interpretation describes quantum outcomes as branches of an abstract state space. Those branches are not places in ordinary space, and there is no physical distance in light-years or kilometers from Earth to another branch.',
    question: 'Is many-worlds a distance in space?',
    answer: 'Many-worlds branches are abstract state-space descriptions, not locations with a physical distance from Earth.',
  },
  {
    id: 'brane',
    title: 'Brane / Higher-Dimensional Cosmology',
    body: 'Brane cosmology imagines our universe as a surface in a hypothetical higher-dimensional bulk. No detected signal has confirmed extra dimensions of this kind, and no distance from Earth through a bulk has been measured.',
    question: 'Has a brane bulk distance been measured?',
    answer: 'Brane and bulk pictures are hypothetical. No signal or distance from Earth to another brane has been measured.',
  },
]

export const METHOD_CARDS = [
  { id: 'radar', title: 'Radar ranging', body: 'Radar ranging times a radio echo to the Moon or a nearby planet. Distance follows from the light-travel time and the speed of light.', question: 'How does radar ranging measure distance?', answer: 'Radar ranging measures the round-trip travel time of a radio signal and converts that time into distance using the speed of light.' },
  { id: 'parallax', title: 'Trigonometric parallax', body: 'Nearby stars shift against the background as Earth orbits the Sun. The parallax angle gives distance. Smaller angles mean larger distances and larger uncertainty.', question: 'What is trigonometric parallax?', answer: 'Trigonometric parallax uses the apparent shift of a nearby star as Earth orbits the Sun to estimate the star’s distance.' },
  { id: 'cepheid', title: 'Cepheid and Type Ia standard candles', body: 'Cepheid variable stars have a period-luminosity relation. Type Ia supernovae have a calibrated peak brightness. Comparing true and apparent brightness gives distance.', question: 'What is a standard candle?', answer: 'A standard candle is an object whose true brightness can be estimated, so its apparent brightness reveals distance.' },
  { id: 'spectro', title: 'Spectroscopic parallax', body: 'A star’s spectrum and luminosity class estimate its true brightness. Distance follows by comparing that with apparent brightness, with uncertainty from dust and classification.', question: 'What is spectroscopic parallax?', answer: 'Spectroscopic parallax estimates a star’s true brightness from its spectrum and then infers distance from how bright the star appears.' },
  { id: 'redshift', title: 'Cosmological redshift', body: 'For distant galaxies, redshift is used with a cosmological model to estimate distance. This is model-dependent and is not the same as a nearby parallax measurement.', question: 'How is cosmological redshift used for distance?', answer: 'For distant galaxies, redshift is combined with a cosmological model to estimate distance. The result depends on that model.' },
]

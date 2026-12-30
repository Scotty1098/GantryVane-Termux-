export const MU_EARTH = 398600.4418
export const EARTH_RADIUS_KM = 6371
export const EARTH_OMEGA = 7.2921159e-5
export const SAT_NOTE = 'Civilian educational orbit sketch. Generic presets only. No agency or company affiliation, no personal location, and no command, jamming, or targeting tools.'

export type OrbitConfig = {
  altitudeKm: number
  inclinationDeg: number
  eccentricity: number
  planes: number
  satsPerPlane: number
}

export type GroundStation = { id: string; name: string; latDeg: number; lonDeg: number }

export const GROUND_STATIONS: GroundStation[] = [
  { id: 'equator', name: 'Equator Station', latDeg: 0, lonDeg: 0 },
  { id: 'mid', name: 'Mid-Latitude Station', latDeg: 45, lonDeg: 10 },
  { id: 'polar', name: 'Polar Station', latDeg: 78, lonDeg: 15 },
  { id: 'desert', name: 'Desert Observatory', latDeg: 23, lonDeg: 20 },
]

export const ORBIT_PRESETS = [
  { id: 'leo', label: 'LEO', altitudeKm: 400, inclinationDeg: 28, eccentricity: 0, planes: 1, satsPerPlane: 1 },
  { id: 'iss', label: 'ISS-like Inclined', altitudeKm: 420, inclinationDeg: 51.6, eccentricity: 0, planes: 1, satsPerPlane: 1 },
  { id: 'polar', label: 'Polar / SSO', altitudeKm: 700, inclinationDeg: 98.2, eccentricity: 0, planes: 1, satsPerPlane: 1 },
  { id: 'meo', label: 'MEO', altitudeKm: 20200, inclinationDeg: 55, eccentricity: 0, planes: 1, satsPerPlane: 1 },
  { id: 'geo', label: 'GEO', altitudeKm: 35786, inclinationDeg: 0, eccentricity: 0, planes: 1, satsPerPlane: 1 },
  { id: 'tundra', label: 'Elliptical / Tundra-style', altitudeKm: 25200, inclinationDeg: 63.4, eccentricity: 0.27, planes: 1, satsPerPlane: 1 },
] as const

export const CONSTELLATION_PRESETS = [
  { id: 'broadband', label: 'Generic LEO Broadband Shell', altitudeKm: 550, inclinationDeg: 53, eccentricity: 0, planes: 6, satsPerPlane: 8 },
  { id: 'weather', label: 'Generic Weather GEO', altitudeKm: 35786, inclinationDeg: 0, eccentricity: 0, planes: 1, satsPerPlane: 1 },
  { id: 'earthobs', label: 'Generic Polar Earth-Obs', altitudeKm: 700, inclinationDeg: 98.2, eccentricity: 0, planes: 2, satsPerPlane: 2 },
  { id: 'nav', label: 'Generic Nav MEO', altitudeKm: 20200, inclinationDeg: 55, eccentricity: 0, planes: 3, satsPerPlane: 4 },
  { id: 'cubesat', label: 'Educational CubeSat', altitudeKm: 400, inclinationDeg: 51.6, eccentricity: 0, planes: 1, satsPerPlane: 1 },
] as const

export const BANDS = [
  { id: 'uhf', label: 'UHF', mhz: 400 },
  { id: 's', label: 'S', mhz: 2200 },
  { id: 'ku', label: 'Ku', mhz: 12000 },
  { id: 'ka', label: 'Ka', mhz: 26000 },
] as const

function finite(value: number): boolean {
  return Number.isFinite(value)
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function wrapLon(lon: number): number {
  let next = lon
  while (next > 180) next -= 360
  while (next < -180) next += 360
  return next
}

export function orbitProblem(config: OrbitConfig): string {
  if (![config.altitudeKm, config.inclinationDeg, config.eccentricity, config.planes, config.satsPerPlane].every(finite)) return 'Enter finite orbit values.'
  if (config.altitudeKm < 160 || config.altitudeKm > 120000) return 'Perigee altitude must be from 160 km to 120,000 km.'
  if (config.inclinationDeg < 0 || config.inclinationDeg > 180) return 'Inclination must be from 0 to 180 degrees.'
  if (config.eccentricity < 0 || config.eccentricity >= 0.8) return 'Eccentricity must be from 0 up to, but not including, 0.8.'
  if (!Number.isInteger(config.planes) || config.planes < 1 || config.planes > 8) return 'Use 1 to 8 constellation planes.'
  if (!Number.isInteger(config.satsPerPlane) || config.satsPerPlane < 1 || config.satsPerPlane > 12) return 'Use 1 to 12 satellites per plane.'
  const perigee = EARTH_RADIUS_KM + config.altitudeKm
  const apogee = perigee * (1 + config.eccentricity) / (1 - config.eccentricity)
  if (!finite(apogee) || apogee < perigee) return 'The orbit radius is not valid.'
  return ''
}

export function orbitMetrics(config: OrbitConfig): { aKm: number; periodMin: number; speedKms: number; perigeeKm: number; apogeeKm: number } | { error: string } {
  const problem = orbitProblem({ ...config, planes: 1, satsPerPlane: 1 })
  if (problem) return { error: problem }
  const perigeeKm = EARTH_RADIUS_KM + config.altitudeKm
  const aKm = perigeeKm / (1 - config.eccentricity)
  const periodSec = 2 * Math.PI * Math.sqrt((aKm ** 3) / MU_EARTH)
  const speedKms = Math.sqrt(MU_EARTH * (2 / perigeeKm - 1 / aKm))
  const apogeeKm = aKm * (1 + config.eccentricity)
  if (![aKm, periodSec, speedKms, apogeeKm].every(finite) || periodSec <= 0) return { error: 'The orbit calculation overflowed.' }
  return { aKm, periodMin: periodSec / 60, speedKms, perigeeKm, apogeeKm }
}

function solveKepler(meanAnomaly: number, eccentricity: number): number {
  let anomaly = meanAnomaly
  for (let i = 0; i < 14; i += 1) {
    const delta = (anomaly - eccentricity * Math.sin(anomaly) - meanAnomaly) / (1 - eccentricity * Math.cos(anomaly))
    if (!finite(delta)) return meanAnomaly
    anomaly -= delta
    if (Math.abs(delta) < 1e-10) break
  }
  return anomaly
}

export type SatState = {
  id: string
  plane: number
  slot: number
  x: number
  y: number
  z: number
  radiusKm: number
  latDeg: number
  lonDeg: number
  altitudeKm: number
  speedKms: number
  sunlit: boolean
}

export function propagate(config: OrbitConfig, timeSec: number): SatState[] | { error: string } {
  const problem = orbitProblem(config)
  if (problem) return { error: problem }
  if (!finite(timeSec)) return { error: 'Simulation time must be finite.' }
  const metrics = orbitMetrics(config)
  if ('error' in metrics) return metrics
  const n = Math.sqrt(MU_EARTH / (metrics.aKm ** 3))
  const inc = (config.inclinationDeg * Math.PI) / 180
  const sats: SatState[] = []
  for (let plane = 0; plane < config.planes; plane += 1) {
    const raan = (plane * 2 * Math.PI) / config.planes
    for (let slot = 0; slot < config.satsPerPlane; slot += 1) {
      const mean0 = (slot * 2 * Math.PI) / config.satsPerPlane + (plane * Math.PI) / Math.max(1, config.planes * config.satsPerPlane)
      let mean = (mean0 + n * timeSec) % (2 * Math.PI)
      if (mean < 0) mean += 2 * Math.PI
      const eccAnom = solveKepler(mean, config.eccentricity)
      const trueAnom = 2 * Math.atan2(Math.sqrt(1 + config.eccentricity) * Math.sin(eccAnom / 2), Math.sqrt(1 - config.eccentricity) * Math.cos(eccAnom / 2))
      const radiusKm = metrics.aKm * (1 - config.eccentricity * Math.cos(eccAnom))
      const u = trueAnom
      const x = radiusKm * (Math.cos(raan) * Math.cos(u) - Math.sin(raan) * Math.sin(u) * Math.cos(inc))
      const y = radiusKm * (Math.sin(raan) * Math.cos(u) + Math.cos(raan) * Math.sin(u) * Math.cos(inc))
      const z = radiusKm * (Math.sin(u) * Math.sin(inc))
      const theta = EARTH_OMEGA * timeSec
      const xe = x * Math.cos(theta) + y * Math.sin(theta)
      const ye = -x * Math.sin(theta) + y * Math.cos(theta)
      const latDeg = (Math.asin(clamp(z / radiusKm, -1, 1)) * 180) / Math.PI
      const lonDeg = wrapLon((Math.atan2(ye, xe) * 180) / Math.PI)
      const speedKms = Math.sqrt(MU_EARTH * (2 / radiusKm - 1 / metrics.aKm))
      const sunlit = !(x < 0 && Math.hypot(y, z) < EARTH_RADIUS_KM)
      if (![x, y, z, radiusKm, latDeg, lonDeg, speedKms].every(finite)) return { error: 'A satellite state overflowed.' }
      sats.push({ id: `p${plane}-s${slot}`, plane, slot, x, y, z, radiusKm, latDeg, lonDeg, altitudeKm: radiusKm - EARTH_RADIUS_KM, speedKms, sunlit })
    }
  }
  return sats
}

export function footprint(altitudeKm: number, minElevDeg: number): { lambdaDeg: number; radiusKm: number; coveragePct: number; slantKm: number } | { error: string } {
  if (![altitudeKm, minElevDeg].every(finite)) return { error: 'Enter finite altitude and elevation values.' }
  if (altitudeKm < 160 || altitudeKm > 120000) return { error: 'Altitude must be from 160 km to 120,000 km.' }
  if (minElevDeg < 0 || minElevDeg > 80) return { error: 'Minimum elevation must be from 0 to 80 degrees.' }
  const radius = EARTH_RADIUS_KM + altitudeKm
  const elev = (minElevDeg * Math.PI) / 180
  const ratio = (EARTH_RADIUS_KM / radius) * Math.cos(elev)
  if (ratio >= 1) return { error: 'That elevation is not reachable from this altitude.' }
  const lambda = Math.acos(clamp(ratio, -1, 1)) - elev
  const slantKm = -EARTH_RADIUS_KM * Math.sin(elev) + Math.sqrt((EARTH_RADIUS_KM * Math.sin(elev)) ** 2 + radius ** 2 - EARTH_RADIUS_KM ** 2)
  const radiusKm = EARTH_RADIUS_KM * lambda
  const coveragePct = ((1 - Math.cos(lambda)) / 2) * 100
  if (![lambda, slantKm, radiusKm, coveragePct].every(finite) || slantKm <= 0) return { error: 'The footprint calculation overflowed.' }
  return { lambdaDeg: (lambda * 180) / Math.PI, radiusKm, coveragePct, slantKm }
}

export function passDurationMin(altitudeKm: number, minElevDeg: number): number | { error: string } {
  const print = footprint(altitudeKm, minElevDeg)
  if ('error' in print) return print
  const metrics = orbitMetrics({ altitudeKm, inclinationDeg: 0, eccentricity: 0, planes: 1, satsPerPlane: 1 })
  if ('error' in metrics) return metrics
  const groundSpeed = metrics.speedKms * (EARTH_RADIUS_KM / (EARTH_RADIUS_KM + altitudeKm))
  if (!finite(groundSpeed) || groundSpeed <= 0) return { error: 'The pass duration could not be estimated.' }
  const minutes = (2 * print.radiusKm) / groundSpeed / 60
  return finite(minutes) ? minutes : { error: 'The pass duration overflowed.' }
}

export function freeSpacePathLoss(distanceKm: number, freqMhz: number): number | { error: string } {
  if (![distanceKm, freqMhz].every(finite)) return { error: 'Enter a finite distance and frequency.' }
  if (distanceKm <= 0 || freqMhz <= 0) return { error: 'Distance and frequency must be greater than zero.' }
  const loss = 20 * Math.log10(distanceKm) + 20 * Math.log10(freqMhz) + 32.44
  return finite(loss) ? loss : { error: 'The path-loss calculation overflowed.' }
}

export function stationElevation(sat: SatState, station: GroundStation): number | { error: string } {
  const lat = (station.latDeg * Math.PI) / 180
  const lon = (station.lonDeg * Math.PI) / 180
  const gx = EARTH_RADIUS_KM * Math.cos(lat) * Math.cos(lon)
  const gy = EARTH_RADIUS_KM * Math.cos(lat) * Math.sin(lon)
  const gz = EARTH_RADIUS_KM * Math.sin(lat)
  const slat = (sat.latDeg * Math.PI) / 180
  const slon = (sat.lonDeg * Math.PI) / 180
  const sx = sat.radiusKm * Math.cos(slat) * Math.cos(slon)
  const sy = sat.radiusKm * Math.cos(slat) * Math.sin(slon)
  const sz = sat.radiusKm * Math.sin(slat)
  const dx = sx - gx
  const dy = sy - gy
  const dz = sz - gz
  const range = Math.hypot(dx, dy, dz)
  if (!finite(range) || range <= 0) return { error: 'The station range overflowed.' }
  const elev = Math.asin(clamp((dx * gx + dy * gy + dz * gz) / (range * EARTH_RADIUS_KM), -1, 1))
  return finite(elev) ? (elev * 180) / Math.PI : { error: 'The elevation angle overflowed.' }
}

export const ANATOMY = [
  { id: 'power', title: 'Solar Arrays & Power/Battery', body: 'Solar arrays charge batteries and power the bus in sunlight. During eclipse, the battery carries the load until the arrays see the Sun again.' },
  { id: 'adcs', title: 'ADCS', body: 'Attitude determination and control uses sensors such as star trackers, plus actuators such as reaction wheels and magnetorquers, to point the spacecraft.' },
  { id: 'comms', title: 'Communications Payload & Antennas', body: 'Radios and antennas send telemetry and mission data to a ground station when the satellite is above the station’s minimum elevation.' },
  { id: 'obc', title: 'On-Board Computer', body: 'The flight computer runs schedules, stores data, and checks spacecraft health. This prototype does not send real commands.' },
  { id: 'thermal', title: 'Thermal Control', body: 'Radiators, heaters, and multilayer insulation keep electronics inside a safe temperature range through sunlight and eclipse.' },
  { id: 'prop', title: 'Propulsion / Station-Keeping', body: 'Some satellites carry a small thruster for orbit maintenance or end-of-life disposal. Many CubeSats have no propulsion.' },
  { id: 'bus', title: 'Structure / Bus', body: 'The bus is the spacecraft frame and shared services that support the mission payload.' },
  { id: 'payload', title: 'Mission Payload', body: 'The payload is the mission instrument, such as a camera, weather sensor, or communications relay. This library stays civilian and educational.' },
]

export const MISSION_CLASSES = [
  { id: 'cubesat', name: 'CubeSat', orbit: 'LEO', period: 'About 90 min', role: 'Education and small science' },
  { id: 'relay', name: 'LEO Relay', orbit: 'LEO shell', period: 'About 90–100 min', role: 'Store-and-forward or broadband relay concept' },
  { id: 'sso', name: 'SSO Earth-Obs', orbit: 'Polar LEO', period: 'About 95–100 min', role: 'Repeatable daylight imaging' },
  { id: 'nav', name: 'MEO Navigation Concept', orbit: 'MEO', period: 'About 12 h', role: 'Timing and navigation geometry' },
  { id: 'geo', name: 'GEO Weather/Comms', orbit: 'GEO', period: 'About 24 h', role: 'Fixed regional view or relay' },
  { id: 'deep', name: 'Deep-Space Probe', orbit: 'Escape / cruise', period: 'Not Earth-orbit bound', role: 'Planetary or heliophysics science' },
]

export const SAT_GUIDES = [
  { id: 'regimes', title: 'Orbit Regimes', body: 'LEO is a few hundred kilometers up. MEO sits higher and is common for navigation concepts. GEO is about 35,786 km and can match Earth’s rotation. Polar and sun-synchronous orbits pass near the poles.', question: 'What is a GEO orbit?', answer: 'GEO is a geostationary orbit about 35,786 km above Earth, with a period of about one sidereal day.' },
  { id: 'eclipse', title: 'Eclipse & Battery Cycles', body: 'A satellite in Earth’s shadow is in eclipse and runs on battery power. LEO satellites enter eclipse often. GEO eclipse seasons are shorter and seasonal.', question: 'Why do satellites need batteries?', answer: 'Satellites need batteries to keep operating during eclipse, when the solar arrays are not in sunlight.' },
  { id: 'stations', title: 'Ground Stations & Line of Sight', body: 'A ground station can talk to a satellite only while the spacecraft is above a minimum elevation. Higher elevation usually means a shorter slant range.', question: 'When can a ground station see a satellite?', answer: 'A ground station has line of sight when the satellite is above the station’s minimum elevation angle.' },
  { id: 'debris', title: 'Debris Mitigation / Deorbiting', body: 'Responsible operators limit debris, passivate leftover energy, and plan disposal. LEO craft may deorbit. GEO craft may move to a graveyard orbit. This is stewardship guidance, not an operations manual.', question: 'What is debris mitigation?', answer: 'Debris mitigation means limiting leftover fragments and planning a safe disposal path at the end of a satellite’s mission.' },
  { id: 'link', title: 'Link Budget Basics', body: 'A textbook link budget compares transmitter power, antenna gains, free-space path loss, and receiver needs. Free-space path loss grows with distance and frequency. This estimator is educational only.', question: 'What is free-space path loss?', answer: 'Free-space path loss is the textbook spreading loss of a radio wave, increasing with distance and carrier frequency.' },
]

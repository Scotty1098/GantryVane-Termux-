import { chargeWithTax, depositWithTax, treasuryBalances, type TaxWorld } from './worldTax'
import { placeWeather, type WeatherWorld } from './worldWeather'
import { SPACEPORT_ID } from './spaceport'
import type { CareerOpening } from './careers'
import type { Settlement } from './settlements'

export const ATMOSPHERE_BANNER = 'Simulated Earth Atmosphere & Highvane Orbital Station — Educational fiction only. Not real telemetry, forecasts, or agency operations.'
export const STATION_NAME = 'Highvane Orbital Station'
export const STATION_CALLSIGN = 'HV-1'
export const STATION_ALTITUDE_KM = 408
export const STATION_JOBS = ['Station Astronaut', 'Orbital Botanist', 'Life-Support Engineer', 'Microgravity Researcher', 'Docking Coordinator'] as const
export const STATION_EXPERIMENTS = ['Plant Growth', 'Clean-Water Filtration', 'Atmosphere Sensor Log', 'Earth Cloud Mapping', 'Astrobiology Sample Study'] as const

export type StationCrew = { id: string; name: string; role: string }
export type StationExperiment = { id: string; kind: string; note: string }

export type OrbitWorld = WeatherWorld & TaxWorld & {
  settlements: Settlement[]
  residents?: Settlement['residents']
  careerOpenings?: CareerOpening[]
  spaceportWeatherHold?: boolean
  hopperName?: string
  fictionalCountries?: { meters: { water: number; power: number; clinic: number; school: number; roads: number; food: number; jobs: number } }[]
  civicAlliances?: { name: string }[]
  atmosphereReady?: boolean
  atmosphereAltitudeKm?: number
  stationName?: string
  stationCallsign?: string
  stationPhase?: number
  stationSpotter?: boolean
  stationCrew?: StationCrew[]
  stationDocked?: boolean
  stationCraft?: string
  stationO2?: number
  stationCO2?: number
  stationWater?: number
  stationPower?: number
  stationGreens?: number
  stationScience?: number
  stationExperiments?: StationExperiment[]
  stationNote?: string
  stationModule?: string
}

const BLOCKED_NAME = /\b(ISS|NASA|ESA|SpaceX|Dragon)\b/i

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function stationNameProblem(name: string): string {
  const trimmed = name.trim()
  if (trimmed.length < 2 || trimmed.length > 48) return 'Station name must be 2 to 48 characters.'
  if (BLOCKED_NAME.test(trimmed)) return 'Use an original fictional station name.'
  return ''
}

export function atmosphereLayer(km: number): { name: string; range: string; note: string } {
  if (km < 12) return { name: 'Troposphere', range: '0–12 km', note: 'Weather, clouds, rain and snow, Highvane Peaks, and passenger planes from BVN, SPB, and QRF live here.' }
  if (km < 50) return { name: 'Stratosphere', range: '12–50 km', note: 'Calm skies, the Ozone Layer shield, and high-altitude science balloons.' }
  if (km < 85) return { name: 'Mesosphere', range: '50–85 km', note: 'Shooting-star meteor glow streaks and thin, crisp, cold air.' }
  if (km < 600) return { name: 'Thermosphere', range: '85–600 km', note: 'Kármán line near 100 km, aurora, and Highvane Orbital Station near 408 km.' }
  return { name: 'Exosphere', range: '600+ km', note: 'Transition toward satellites and the Van Allen exit path.' }
}

export function atmosphereReadout(km: number): { pressure: string; tempC: number; breath: string; radiation: string; science: string } {
  const altitude = clamp(km, 0, 700)
  const pressure = altitude < 12 ? `${Math.round(1013 * Math.exp(-altitude / 8.4))} hPa` : altitude < 50 ? `${(226 * Math.exp(-(altitude - 12) / 7)).toFixed(1)} hPa` : altitude < 85 ? `${Math.max(0.01, 1.8 * Math.exp(-(altitude - 50) / 6)).toFixed(2)} hPa` : 'trace'
  let tempC = 15 - altitude * 6.5
  if (altitude >= 12 && altitude < 50) tempC = -56 + (altitude - 12) * 2.8
  if (altitude >= 50 && altitude < 85) tempC = 0 - (altitude - 50) * 2.6
  if (altitude >= 85) tempC = -90 + Math.min(400, (altitude - 85) * 1.4)
  const breath = altitude < 3 ? 'Breathable surface air in this sample.' : altitude < 8 ? 'Thin air. Supplemental oxygen is a science note only.' : 'Not breathable. Cabin life support is required.'
  const radiation = altitude < 12 ? 'Atmosphere and ozone provide the main surface shield.' : altitude < 50 ? 'Ozone Layer shield note: most ultraviolet is absorbed here.' : altitude < 100 ? 'Thin air. Radiation rises above the mesosphere.' : 'Above the Kármán line. Station shielding and life support notes apply.'
  return {
    pressure,
    tempC: Math.round(tempC),
    breath,
    radiation,
    science: 'Temperature curve uses general Earth-science teaching values. Pressure and cabin notes are fictional simulation readings.',
  }
}

export function airSample(world: OrbitWorld, settlementId = world.activeSettlementId): { quality: 'Fresh' | 'Good' | 'Hazy'; pressure: string; ozone: string; visibility: number } {
  const place = placeWeather(world, settlementId)
  const settlement = world.settlements.find((item) => item.id === settlementId)
  const tiles = settlement?.tiles.flat() ?? []
  const green = tiles.filter((tile) => tile === 'trees' || tile === 'park' || tile === 'garden' || tile === 'orchard').length
  const clean = tiles.filter((tile) => tile === 'solar' || tile === 'ev').length
  const dust = place?.kind === 'Desert Dust Storm / Haboob'
  const visibility = dust ? Math.min(place?.visibility ?? 2, 2) : (place?.visibility ?? 10)
  const quality = dust ? 'Hazy' : green + clean >= 4 ? 'Fresh' : 'Good'
  return { quality, pressure: '1012 hPa sample', ozone: dust ? 'Ozone shield steady · dust lowers clarity' : 'Ozone Layer protection steady', visibility }
}

export function stationPoint(phase: number): { lat: number; lon: number } {
  const turn = ((phase % 1) + 1) % 1
  return { lat: Math.sin(turn * Math.PI * 2) * 48, lon: ((turn * 360 * 1.6 + 540) % 360) - 180 }
}

export function stationOverhead(phase: number, lat = 18.4, lon = -33.2): boolean {
  const point = stationPoint(phase)
  return Math.abs(point.lat - lat) < 16 && Math.abs(point.lon - lon) < 22
}

function stationJobs(world: OrbitWorld): CareerOpening[] {
  const openings = [...(world.careerOpenings ?? [])]
  const settlement = world.settlements.find((item) => item.id === SPACEPORT_ID)
  if (!settlement) return openings
  for (const title of STATION_JOBS) {
    if (openings.some((item) => item.settlementId === SPACEPORT_ID && item.title === title)) continue
    if (openings.length >= 960) break
    openings.push({
      id: `job-hv1-${title.toLowerCase().replace(/[^a-z]+/g, '-')}`,
      title,
      category: 'Spaceport & Clean Energy',
      settlementId: SPACEPORT_ID,
      country: 'Brightvane Region',
      continent: 'Home Region',
      status: 'open',
      remote: false,
      wage: 8,
      assigneeId: '',
      assigneeName: '',
      commute: '',
      skill: 'Apprentice',
      shifts: 0,
      custom: false,
      training: false,
    })
  }
  return openings
}

export function ensureOrbit<T extends OrbitWorld>(world: T): T {
  const altitude = typeof world.atmosphereAltitudeKm === 'number' && Number.isFinite(world.atmosphereAltitudeKm) ? clamp(world.atmosphereAltitudeKm, 0, 700) : 2
  const name = typeof world.stationName === 'string' && !stationNameProblem(world.stationName) ? world.stationName.trim() : STATION_NAME
  const crew = Array.isArray(world.stationCrew) ? world.stationCrew.filter((item) => item && typeof item.id === 'string' && typeof item.name === 'string').slice(0, 6) : []
  const experiments = Array.isArray(world.stationExperiments) ? world.stationExperiments.filter((item) => item && typeof item.kind === 'string').slice(0, 8) : []
  return {
    ...world,
    atmosphereReady: true,
    atmosphereAltitudeKm: altitude,
    stationName: name,
    stationCallsign: STATION_CALLSIGN,
    stationPhase: typeof world.stationPhase === 'number' && Number.isFinite(world.stationPhase) ? ((world.stationPhase % 1) + 1) % 1 : 0.18,
    stationSpotter: world.stationSpotter !== false,
    stationCrew: crew,
    stationDocked: world.stationDocked === true || crew.length > 0,
    stationCraft: typeof world.stationCraft === 'string' ? world.stationCraft.slice(0, 40) : '',
    stationO2: clamp(typeof world.stationO2 === 'number' ? world.stationO2 : 96, 0, 100),
    stationCO2: clamp(typeof world.stationCO2 === 'number' ? world.stationCO2 : 92, 0, 100),
    stationWater: clamp(typeof world.stationWater === 'number' ? world.stationWater : 88, 0, 100),
    stationPower: clamp(typeof world.stationPower === 'number' ? world.stationPower : 84, 0, 100),
    stationGreens: clamp(typeof world.stationGreens === 'number' ? world.stationGreens : 3, 0, 40),
    stationScience: clamp(typeof world.stationScience === 'number' ? world.stationScience : 40, 0, 100),
    stationExperiments: experiments,
    stationNote: typeof world.stationNote === 'string' ? world.stationNote.slice(0, 240) : '',
    stationModule: typeof world.stationModule === 'string' ? world.stationModule.slice(0, 40) : 'cupola',
    careerOpenings: stationJobs(world),
  }
}

export function worldOrbitProblem(world: Record<string, unknown>): string {
  if (world.atmosphereReady !== undefined && typeof world.atmosphereReady !== 'boolean') return 'Atmosphere migration flag is not valid.'
  if (world.atmosphereAltitudeKm !== undefined && (typeof world.atmosphereAltitudeKm !== 'number' || world.atmosphereAltitudeKm < 0 || world.atmosphereAltitudeKm > 700)) return 'Atmosphere altitude is not valid.'
  if (world.stationName !== undefined && (typeof world.stationName !== 'string' || stationNameProblem(world.stationName))) return 'Station name is not valid.'
  if (world.stationCallsign !== undefined && world.stationCallsign !== STATION_CALLSIGN) return 'Station callsign is not valid.'
  if (world.stationPhase !== undefined && (typeof world.stationPhase !== 'number' || world.stationPhase < 0 || world.stationPhase > 1)) return 'Station orbital phase is not valid.'
  if (world.stationSpotter !== undefined && typeof world.stationSpotter !== 'boolean') return 'Station spotter toggle is not valid.'
  if (world.stationDocked !== undefined && typeof world.stationDocked !== 'boolean') return 'Station dock flag is not valid.'
  if (world.stationCrew !== undefined && (!Array.isArray(world.stationCrew) || world.stationCrew.length > 6)) return 'Station crew list is not valid.'
  if (world.stationExperiments !== undefined && (!Array.isArray(world.stationExperiments) || world.stationExperiments.length > 8)) return 'Station experiment list is not valid.'
  for (const key of ['stationO2', 'stationCO2', 'stationWater', 'stationPower', 'stationScience'] as const) {
    const value = world[key]
    if (value !== undefined && (typeof value !== 'number' || value < 0 || value > 100)) return 'Station life-support meter is not valid.'
  }
  if (world.stationGreens !== undefined && (typeof world.stationGreens !== 'number' || world.stationGreens < 0 || world.stationGreens > 40)) return 'Station greenhouse count is not valid.'
  if (world.stationNote !== undefined && (typeof world.stationNote !== 'string' || world.stationNote.length > 240)) return 'Station note is not valid.'
  return ''
}

function markCitizens<T extends OrbitWorld>(world: T, ids: string[], activity: string): T {
  const settlements = world.settlements.map((settlement) => ({
    ...settlement,
    residents: settlement.residents.map((resident) => ids.includes(resident.id) ? { ...resident, activity, why: `Why: ${activity}.` } : resident),
  }))
  const active = settlements.find((item) => item.id === world.activeSettlementId)
  return { ...world, settlements, residents: active?.residents ?? world.residents }
}

export function setAtmosphereAltitude<T extends OrbitWorld>(world: T, km: number): T {
  return ensureOrbit({ ...world, atmosphereAltitudeKm: km })
}

export function renameStation<T extends OrbitWorld>(world: T, name: string): { world?: T; error?: string } {
  const problem = stationNameProblem(name)
  if (problem) return { error: problem }
  return { world: ensureOrbit({ ...world, stationName: name.trim() }) }
}

export function launchStationCrew<T extends OrbitWorld>(world: T, citizenIds: string[], includeOwen: boolean): { world?: T; error?: string; note?: string } {
  const ready = ensureOrbit(world)
  if (ready.spaceportWeatherHold) return { error: 'Scrubbed / Weather Hold. Crew stays safely at VaneOrbit until the simulated weather clears.' }
  const roster = ready.settlements.flatMap((item) => item.residents)
  const picked = citizenIds.map((id) => roster.find((item) => item.id === id)).filter((item): item is NonNullable<typeof item> => Boolean(item))
  if (includeOwen) {
    const owen = roster.find((item) => item.id === 'owen-vane')
    if (owen && !picked.some((item) => item.id === owen.id)) picked.push(owen)
  }
  if (!picked.length) return { error: 'Choose at least one fictional citizen for the crew rotation.' }
  if (picked.length > 6) return { error: 'A fictional crew rotation carries at most 6 citizens.' }
  const taxed = chargeWithTax(ready, {
    kind: 'Transit, Fuel/Charge & Air Travel Fee',
    subtotal: 6,
    settlementId: SPACEPORT_ID,
    label: `${ready.stationName || STATION_NAME} crew rotation and resupply`,
    payer: 'regional',
  })
  if (taxed.error || !taxed.world) return { error: taxed.error || 'Could not record the fictional mission tax.' }
  const crew = picked.map((item) => ({ id: item.id, name: item.name, role: item.id === 'owen-vane' ? 'Visiting engineer' : 'Station crew' }))
  const treasury = treasuryBalances(taxed.world, SPACEPORT_ID)
  const note = `${ready.hopperName || 'Gantry Hopper'} launched from VaneOrbit Spaceport, climbed through the atmosphere, and docked at ${ready.stationName || STATION_NAME} (${STATION_CALLSIGN}). Crew: ${crew.map((item) => item.name).join(', ')}. In Low Orbit — HV-1. Mission tax ${taxed.tax}. Treasury ${treasury.total}. ${ATMOSPHERE_BANNER}`
  const next = markCitizens(ensureOrbit({
    ...taxed.world,
    stationCrew: crew,
    stationDocked: true,
    stationCraft: ready.hopperName || 'Gantry Hopper',
    stationNote: note.slice(0, 240),
    atmosphereAltitudeKm: STATION_ALTITUDE_KM,
  }), crew.map((item) => item.id), 'In Low Orbit — HV-1')
  return { world: next, note }
}

export function returnStationCrew<T extends OrbitWorld>(world: T): { world?: T; error?: string; note?: string } {
  const ready = ensureOrbit(world)
  if (!ready.stationCrew?.length) return { error: 'No fictional crew is aboard the station.' }
  const ids = ready.stationCrew.map((item) => item.id)
  const note = `${ready.stationCrew.map((item) => item.name).join(', ')} returned from ${ready.stationName || STATION_NAME} to Brightvane. ${ATMOSPHERE_BANNER}`
  return { world: markCitizens(ensureOrbit({ ...ready, stationCrew: [], stationDocked: false, stationCraft: '', stationNote: note.slice(0, 240), atmosphereAltitudeKm: 1 }), ids, 'Returned to Brightvane'), note }
}

export function harvestStationGreens<T extends OrbitWorld>(world: T): T {
  const ready = ensureOrbit(world)
  return ensureOrbit({ ...ready, stationGreens: (ready.stationGreens ?? 0) + 1, stationO2: clamp((ready.stationO2 ?? 96) + 1, 0, 100), stationNote: 'Harvested fresh greens in the hydroponic greenhouse.' })
}

export function runStationExperiment<T extends OrbitWorld>(world: T, kind: string): { world?: T; error?: string; note?: string } {
  if (!STATION_EXPERIMENTS.includes(kind as typeof STATION_EXPERIMENTS[number])) return { error: 'Choose a peaceful station experiment.' }
  const ready = ensureOrbit(world)
  const note = `${kind} logged aboard ${ready.stationName || STATION_NAME}. ${kind === 'Astrobiology Sample Study' ? 'Open Astrobiology for the sample notes.' : 'Fictional science only.'}`
  return {
    world: ensureOrbit({
      ...ready,
      stationScience: clamp((ready.stationScience ?? 40) + 3, 0, 100),
      stationExperiments: [{ id: `exp-${Date.now().toString(36)}`, kind, note }, ...(ready.stationExperiments ?? [])].slice(0, 8),
      stationNote: note.slice(0, 240),
    }),
    note,
  }
}

export function payStationCrew<T extends OrbitWorld>(world: T): { world?: T; error?: string; note?: string } {
  const ready = ensureOrbit(world)
  const crew = ready.stationCrew ?? []
  if (!crew.length) return { error: 'No station crew is aboard for a fictional paycheck.' }
  let next: T = ready
  const notes: string[] = []
  for (const member of crew) {
    if (member.id === 'owen-vane') continue
    const household = next.settlements.flatMap((item) => item.households).find((item) => item.memberIds.includes(member.id))
    const account = (next.bankAccounts ?? []).find((item) => item.kind === 'checking' && household && item.ownerId === household.id)
    const paid = depositWithTax(next, { gross: 8, settlementId: SPACEPORT_ID, citizenId: member.id, citizenName: member.name, accountId: account?.id ?? '' })
    if (paid.world) {
      next = paid.world
      notes.push(paid.note || member.name)
    }
  }
  if (!notes.length) return { error: 'Owen Vane stays a visiting engineer. Choose another crew citizen for a taxed paycheck.' }
  const note = `Station crew pay deposited after virtual income tax. ${notes[0]}`
  return { world: ensureOrbit({ ...next, stationNote: note.slice(0, 240) }), note }
}

export function fundOrbitalGrant<T extends OrbitWorld>(world: T): { world?: T; error?: string; note?: string } {
  const ready = ensureOrbit(world)
  const taxed = chargeWithTax(ready, {
    kind: 'Business & Enterprise Profit Tax',
    subtotal: 4,
    settlementId: ready.activeSettlementId || 'brightvane',
    label: 'Joint Orbital Science Grant',
    payer: 'regional',
  })
  if (taxed.error || !taxed.world) return { error: taxed.error || 'Could not fund the fictional orbital grant.' }
  const countries = (taxed.world.fictionalCountries ?? []).map((country) => {
    const meters = { ...country.meters, water: Math.min(100, country.meters.water + 2) }
    return { ...country, meters }
  })
  const alliance = (taxed.world.civicAlliances ?? [])[0]
  const note = `Joint Orbital Science Grant${alliance ? ` co-funded with ${alliance.name}` : ''}. Science score up. Weather and clean-water observation notes shared with developing-country towns. Tax ${taxed.tax}. ${ATMOSPHERE_BANNER}`
  return { world: ensureOrbit({ ...taxed.world, fictionalCountries: countries, stationScience: clamp((taxed.world.stationScience ?? 40) + 6, 0, 100), stationNote: note.slice(0, 240) }), note }
}

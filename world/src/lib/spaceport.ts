import { findPii } from './pii'
import { COUNTRY_GUIDE } from './countries'
import { blankSettlementTiles, finishSettlement, householdsFor, residentsFor, stampSettlementTiles, type RegionRoute, type Settlement } from './settlements'
import { haversineKm } from './gps'
import { uid } from './storage'
import type { TileId } from './world'
import type { JobId, WorldSave } from './worldModel'

export const SPACEPORT_ID = 'vaneorbit'
export const SPACEPORT_NOTE = 'Fictional reusable-rocket campus and educational launch simulation. Original names only. Not affiliated with any real aerospace company or government space agency. No propellant recipes, weapons, or live telemetry uplinks.'
export const DEFAULT_SPACEPORT_NAME = 'VaneOrbit Spaceport'
export const DEFAULT_HOPPER_NAME = 'Gantry Hopper'
export const DEFAULT_HEAVY_NAME = 'Highvane Heavy'
export const DEFAULT_DECK_NAME = 'Steady Deck I'

export const SPACEPORT_ROLES = ['Astronaut', 'Flight Director', 'Launch Engineer', 'Pad Crew', 'Recovery Specialist', 'Payload Technician'] as const
export type SpaceportRole = (typeof SPACEPORT_ROLES)[number]

export const LAUNCH_VEHICLES = ['hopper', 'heavy'] as const
export type LaunchVehicle = (typeof LAUNCH_VEHICLES)[number]

export const LAUNCH_MISSIONS = ['Comm Satellite Deploy', 'Orbital Station Resupply', 'Science Probe', 'Citizen Orbital Loop'] as const
export type LaunchMission = (typeof LAUNCH_MISSIONS)[number]

export const LAUNCH_PHASES = ['Idle', 'T-10', 'Ignition', 'Ascent', 'Stage Separation', 'Vertical Booster Landing', 'Complete'] as const
export type LaunchPhase = (typeof LAUNCH_PHASES)[number]

export const ROLE_JOB: Record<SpaceportRole, JobId> = {
  Astronaut: 'astronaut',
  'Flight Director': 'director',
  'Launch Engineer': 'launcheng',
  'Pad Crew': 'padcrew',
  'Recovery Specialist': 'recovery',
  'Payload Technician': 'payload',
}

export type SpaceportPad = {
  id: string
  settlementId: string
  row: number
  col: number
  lat: number
  lon: number
  primary: boolean
}

export type SpaceportLaunch = {
  phase: LaunchPhase
  vehicle: LaunchVehicle
  mission: LaunchMission
  startedAt: number
  elapsedMs: number
  paused: boolean
  padId: string
  completedId: string
}

export type LaunchRecord = {
  id: string
  at: number
  vehicle: string
  mission: LaunchMission
  padId: string
  result: string
}

export type DeployedSat = {
  id: string
  name: string
  mission: LaunchMission
  at: number
  altitudeKm: number
}

export type LaunchSnapshot = {
  phase: LaunchPhase
  elapsedMs: number
  phaseT: number
  countdown: number
  running: boolean
}

const PHASE_MS: { phase: LaunchPhase; ms: number }[] = [
  { phase: 'T-10', ms: 10000 },
  { phase: 'Ignition', ms: 1800 },
  { phase: 'Ascent', ms: 3200 },
  { phase: 'Stage Separation', ms: 2400 },
  { phase: 'Vertical Booster Landing', ms: 3600 },
]

const TOTAL_MS = PHASE_MS.reduce((sum, item) => sum + item.ms, 0)
const BANNED_NAME = /\b(spacex|falcon|starship|dragon|starlink|raptor|nasa|blue origin|rocket lab)\b/i
const ADDRESS = /\b\d{1,5}\s+\w+\s+(street|st|avenue|ave|road|rd)\b/i

export function idleLaunch(): SpaceportLaunch {
  return { phase: 'Idle', vehicle: 'hopper', mission: 'Comm Satellite Deploy', startedAt: 0, elapsedMs: 0, paused: false, padId: 'pad-vaneorbit', completedId: '' }
}

export function spaceportNameProblem(name: unknown, label = 'Spaceport name'): string {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 40) return `${label} is not valid.`
  if (findPii(name).length || ADDRESS.test(name)) return `${label} cannot include personal data or a street address.`
  if (BANNED_NAME.test(name)) return `${label} must stay an original fictional name.`
  return ''
}

export function vehicleLabel(world: Pick<WorldSave, 'hopperName' | 'heavyName'>, vehicle: LaunchVehicle): string {
  return vehicle === 'heavy' ? (world.heavyName || DEFAULT_HEAVY_NAME) : (world.hopperName || DEFAULT_HOPPER_NAME)
}

export function launchElapsed(launch: SpaceportLaunch, now = Date.now()): number {
  if (launch.phase === 'Idle' || launch.phase === 'Complete') return launch.elapsedMs
  if (launch.paused) return launch.elapsedMs
  return launch.elapsedMs + Math.max(0, now - launch.startedAt)
}

export function launchSnapshot(launch: SpaceportLaunch | undefined, now = Date.now()): LaunchSnapshot {
  const current = launch ?? idleLaunch()
  const elapsedMs = launchElapsed(current, now)
  if (current.phase === 'Idle') return { phase: 'Idle', elapsedMs: 0, phaseT: 0, countdown: 10, running: false }
  if (current.phase === 'Complete' || elapsedMs >= TOTAL_MS) return { phase: 'Complete', elapsedMs: TOTAL_MS, phaseT: 1, countdown: 0, running: false }
  let cursor = 0
  for (const item of PHASE_MS) {
    if (elapsedMs < cursor + item.ms) {
      const phaseT = (elapsedMs - cursor) / item.ms
      const countdown = item.phase === 'T-10' ? Math.max(0, 10 - Math.floor((elapsedMs - cursor) / 1000)) : 0
      return { phase: item.phase, elapsedMs, phaseT, countdown, running: !current.paused }
    }
    cursor += item.ms
  }
  return { phase: 'Complete', elapsedMs: TOTAL_MS, phaseT: 1, countdown: 0, running: false }
}

export function vaneorbitTiles(): TileId[][] {
  const tiles = blankSettlementTiles()
  stampSettlementTiles(tiles, [
    [0, 1, 'solar'], [0, 2, 'solar'], [0, 3, 'solar'], [0, 5, 'highway'], [0, 6, 'ramp'], [0, 8, 'highbay'], [0, 9, 'highbay'], [0, 11, 'refurb'], [0, 12, 'refurb'],
    [1, 1, 'solar'], [1, 2, 'solar'], [1, 4, 'ev'], [1, 5, 'highway'], [1, 7, 'street'], [1, 8, 'highbay'], [1, 11, 'refurb'], [1, 13, 'station'],
    [2, 1, 'trees'], [2, 2, 'viewpark'], [2, 3, 'park'], [2, 4, 'kiosk'], [2, 5, 'street'], [2, 7, 'street'], [2, 8, 'mission'], [2, 9, 'mission'], [2, 11, 'satdeck'], [2, 12, 'satdeck'],
    [3, 1, 'trees'], [3, 2, 'viewpark'], [3, 3, 'dogpark'], [3, 4, 'park'], [3, 5, 'street'], [3, 7, 'street'], [3, 9, 'tower'], [3, 10, 'launchpad'], [3, 11, 'launchpad'], [3, 13, 'recovery'],
    [4, 2, 'viewpark'], [4, 3, 'park'], [4, 5, 'street'], [4, 6, 'bridge'], [4, 7, 'street'], [4, 9, 'tower'], [4, 10, 'launchpad'], [4, 13, 'recovery'], [4, 14, 'spacepad'],
    [5, 5, 'street'], [5, 6, 'street'], [5, 7, 'street'],
    [6, 2, 'water'], [6, 3, 'water'], [6, 4, 'water'], [6, 5, 'water'], [6, 6, 'water'], [6, 8, 'water'], [6, 9, 'water'], [6, 10, 'water'], [6, 12, 'water'], [6, 13, 'water'], [6, 14, 'water'],
    [7, 1, 'water'], [7, 2, 'water'], [7, 3, 'water'], [7, 4, 'water'], [7, 5, 'water'], [7, 6, 'water'], [7, 8, 'water'], [7, 9, 'water'], [7, 10, 'water'], [7, 12, 'water'], [7, 13, 'water'], [7, 14, 'water'], [7, 15, 'water'],
    [8, 0, 'water'], [8, 1, 'water'], [8, 2, 'water'], [8, 3, 'water'], [8, 4, 'water'], [8, 5, 'water'], [8, 6, 'water'], [8, 7, 'water'], [8, 8, 'water'], [8, 9, 'water'], [8, 10, 'water'], [8, 11, 'water'], [8, 12, 'water'], [8, 13, 'water'], [8, 14, 'water'], [8, 15, 'water'],
  ])
  for (let col = 0; col < 16; col += 1) {
    tiles[9][col] = 'water'
    tiles[10][col] = 'water'
    tiles[11][col] = 'water'
  }
  return tiles
}

export function starterSpaceport(name = DEFAULT_SPACEPORT_NAME): Settlement {
  const residents = residentsFor(SPACEPORT_ID, [
    ['Lira', 'Flight Director', 'mission', 'The simulated countdown card is ready. This is not a live uplink.'],
    ['Corin', 'Launch Engineer', 'highbay', 'The high-bay is a fictional assembly drawing.'],
    ['Nessa', 'Pad Crew', 'launchpad', 'The sample pad stays inside the illustrated safety buffer.'],
    ['Holt', 'Recovery Specialist', 'recovery', 'Steady Deck I is a fictional offshore recovery sketch.'],
    ['Pim', 'Payload Technician', 'satdeck', 'The satellite deck links to the civilian orbit sketch.'],
    ['Vela', 'Viewing Host', 'viewpark', 'The viewing park sits outside the simulated safety buffer.'],
  ])
  const settlement = finishSettlement({
    id: SPACEPORT_ID,
    name,
    kind: 'Town',
    biome: 'Coastal',
    theme: 'Eco/Tech',
    description: 'Fictional coastal launch campus near Spindlebay, with a highway spur, bridge, and EV shuttle stop.',
    lat: 17.42,
    lon: -32.12,
    home: false,
    custom: false,
    greeting: `Welcome to fictional ${name}. Simulated civilian launches only.`,
    rangeName: 'VaneOrbit Shore',
    tiles: vaneorbitTiles(),
    residents,
    pets: [{ id: `${SPACEPORT_ID}-pet`, name: 'Kite', species: 'Dog' }],
    households: householdsFor(SPACEPORT_ID, residents),
    neighborhoods: [{ id: `${SPACEPORT_ID}-hood`, name: 'VaneOrbit Campus', row0: 0, col0: 0, row1: 11, col1: 15 }],
    scope: 'region',
  })
  return {
    ...settlement,
    parks: settlement.parks.map((park, index) => ({ ...park, name: index === 0 ? 'Launch Viewing Park' : `Picnic Lawn ${index}` })),
    dogParks: settlement.dogParks.map((park) => ({ ...park, name: 'Viewing Park Pet Lawn' })),
    bridges: settlement.bridges.map((bridge) => ({ ...bridge, name: 'Spindlebay Launch Bridge' })),
    roads: settlement.roads.map((road) => ({ ...road, name: road.tier === 'highway' || road.tier === 'ramp' ? 'Coastal Launch Spur' : 'Campus Street' })),
  }
}

export function spaceportRoute(): RegionRoute {
  return {
    id: 'route-vaneorbit',
    from: 'spindlebay',
    to: SPACEPORT_ID,
    highway: 'Coastal Launch Spur',
    bridge: 'Spindlebay Launch Bridge',
    rail: 'VaneOrbit EV Shuttle',
    km: Number(haversineKm(17.7, -32.3, 17.42, -32.12).toFixed(1)),
  }
}

function padFromSettlement(settlement: Settlement, row: number, col: number, primary: boolean): SpaceportPad {
  return {
    id: primary ? 'pad-vaneorbit' : `pad-${settlement.id}-${row}-${col}`,
    settlementId: settlement.id,
    row,
    col,
    lat: settlement.lat,
    lon: settlement.lon,
    primary,
  }
}

export function scanSpaceportPads(world: WorldSave): SpaceportPad[] {
  const pads: SpaceportPad[] = []
  for (const settlement of world.settlements ?? []) {
    settlement.tiles.forEach((rowTiles, row) => rowTiles.forEach((tile, col) => {
      if (tile !== 'launchpad' && tile !== 'spacepad') return
      const primary = settlement.id === SPACEPORT_ID && tile === 'launchpad' && !pads.some((item) => item.primary)
      pads.push(padFromSettlement(settlement, row, col, primary))
    }))
  }
  if (world.activeSettlementId && world.tiles) {
    const active = (world.settlements ?? []).find((item) => item.id === world.activeSettlementId)
    world.tiles.forEach((rowTiles, row) => rowTiles.forEach((tile, col) => {
      if (tile !== 'launchpad' && tile !== 'spacepad') return
      if (pads.some((item) => item.settlementId === world.activeSettlementId && item.row === row && item.col === col)) return
      pads.push({
        id: `pad-${world.activeSettlementId}-${row}-${col}`,
        settlementId: world.activeSettlementId,
        row,
        col,
        lat: active?.lat ?? 17.42,
        lon: active?.lon ?? -32.12,
        primary: false,
      })
    }))
  }
  return pads.slice(0, 48)
}

export function syncSpaceportPads(world: WorldSave): WorldSave {
  const pads = scanSpaceportPads(world)
  const primary = pads.find((item) => item.primary) ?? pads[0]
  return {
    ...world,
    spaceportPads: pads,
    spaceportLaunch: {
      ...(world.spaceportLaunch ?? idleLaunch()),
      padId: world.spaceportLaunch?.padId && pads.some((item) => item.id === world.spaceportLaunch?.padId) ? world.spaceportLaunch.padId : (primary?.id ?? 'pad-vaneorbit'),
    },
  }
}

export function orbitalPadPin(world: WorldSave): { name: string; lat: number; lon: number } | null {
  if (!world.showOrbitalPad) return null
  const host = world.orbitalPadHost || 'quarryfen'
  if (host === 'brightvane' || host === 'quarryfen') {
    const settlement = world.settlements.find((item) => item.id === host)
    if (!settlement) return null
    return { name: `Fictional orbital pad · ${settlement.name}`, lat: settlement.lat + 0.08, lon: settlement.lon + 0.08 }
  }
  const country = COUNTRY_GUIDE.find((item) => item.name === host)
  if (!country) return null
  return { name: `Fictional orbital pad · ${country.name}`, lat: country.lat, lon: country.lon }
}

export function activeLaunchArc(world: WorldSave, now = Date.now()): { from: { lat: number; lon: number }; to: { lat: number; lon: number }; t: number } | null {
  const snap = launchSnapshot(world.spaceportLaunch, now)
  if (snap.phase === 'Idle' || snap.phase === 'Complete' || snap.phase === 'T-10') return null
  const pad = (world.spaceportPads ?? []).find((item) => item.id === world.spaceportLaunch?.padId) ?? world.spaceportPads?.[0]
  const settlement = world.settlements.find((item) => item.id === (pad?.settlementId ?? SPACEPORT_ID))
  const from = { lat: pad?.lat ?? settlement?.lat ?? 17.42, lon: pad?.lon ?? settlement?.lon ?? -32.12 }
  const to = { lat: from.lat + 8, lon: from.lon + 14 }
  const order = ['Ignition', 'Ascent', 'Stage Separation', 'Vertical Booster Landing']
  const index = Math.max(0, order.indexOf(snap.phase))
  const t = Math.min(1, (index + snap.phaseT) / order.length)
  return { from, to, t }
}

export function spaceportStatusLine(world: WorldSave, now = Date.now()): string {
  const snap = launchSnapshot(world.spaceportLaunch, now)
  const name = world.spaceportName || DEFAULT_SPACEPORT_NAME
  const sats = world.deployedSats?.length ?? 0
  if (snap.phase === 'Idle') return `${name}: no simulated launch running. Fictional satellites deployed: ${sats}.`
  if (snap.phase === 'Complete') return `${name}: last simulated launch complete. Fictional satellites deployed: ${sats}.`
  const vehicle = vehicleLabel(world, world.spaceportLaunch?.vehicle ?? 'hopper')
  return `${name}: simulated ${vehicle} · ${world.spaceportLaunch?.mission ?? 'Comm Satellite Deploy'} · ${snap.phase}${snap.phase === 'T-10' ? ` · T-${snap.countdown}` : ''}. Fictional satellites deployed: ${sats}.`
}

function withCampusCitizens(world: WorldSave, activity: string): WorldSave {
  const settlements = world.settlements.map((settlement) => settlement.id !== SPACEPORT_ID ? settlement : {
    ...settlement,
    residents: settlement.residents.map((resident) => ({ ...resident, activity, why: 'Why: A simulated launch gathered neighbors at the viewing park.' })),
  })
  const residents = world.activeSettlementId === SPACEPORT_ID
    ? world.residents.map((resident) => ({ ...resident, activity, why: 'Why: A simulated launch gathered neighbors at the viewing park.' }))
    : world.residents
  return { ...world, settlements, residents }
}

export function startSimulatedLaunch(world: WorldSave, vehicle: LaunchVehicle, mission: LaunchMission, padId?: string): WorldSave {
  const pads = world.spaceportPads?.length ? world.spaceportPads : scanSpaceportPads(world)
  const pad = pads.find((item) => item.id === padId) ?? pads.find((item) => item.primary) ?? pads[0]
  const launch: SpaceportLaunch = {
    phase: 'T-10',
    vehicle,
    mission,
    startedAt: Date.now(),
    elapsedMs: 0,
    paused: false,
    padId: pad?.id ?? 'pad-vaneorbit',
    completedId: '',
  }
  const safety = {
    id: uid('safe'),
    at: Date.now(),
    kind: 'Spaceport buffer',
    text: `Simulated buffer-zone check at ${world.spaceportName || DEFAULT_SPACEPORT_NAME}. Viewing park stays outside the illustrated safety buffer. Not a real range clearance.`,
  }
  return withCampusCitizens({
    ...world,
    spaceportPads: pads,
    spaceportLaunch: launch,
    safetyLog: [safety, ...(world.safetyLog ?? [])].slice(0, 40),
  }, 'Watching launch from Launch Viewing Park')
}

export function pauseSimulatedLaunch(world: WorldSave, now = Date.now()): WorldSave {
  const launch = world.spaceportLaunch ?? idleLaunch()
  if (launch.phase === 'Idle' || launch.phase === 'Complete') return world
  if (launch.paused) {
    return { ...world, spaceportLaunch: { ...launch, paused: false, startedAt: now } }
  }
  return { ...world, spaceportLaunch: { ...launch, paused: true, elapsedMs: launchElapsed(launch, now), startedAt: now } }
}

export function resetSimulatedLaunch(world: WorldSave): WorldSave {
  return { ...world, spaceportLaunch: { ...idleLaunch(), vehicle: world.spaceportLaunch?.vehicle ?? 'hopper', mission: world.spaceportLaunch?.mission ?? 'Comm Satellite Deploy', padId: world.spaceportLaunch?.padId ?? 'pad-vaneorbit' } }
}

function deploysSatellite(mission: LaunchMission): boolean {
  return mission === 'Comm Satellite Deploy' || mission === 'Science Probe'
}

export function completeSimulatedLaunch(world: WorldSave, now = Date.now()): { world: WorldSave; note: string } | null {
  const launch = world.spaceportLaunch ?? idleLaunch()
  const snap = launchSnapshot(launch, now)
  if (snap.phase !== 'Complete' || launch.phase === 'Complete' || launch.phase === 'Idle') return null
  const id = uid('launch')
  const vehicle = vehicleLabel(world, launch.vehicle)
  const record: LaunchRecord = {
    id,
    at: now,
    vehicle,
    mission: launch.mission,
    padId: launch.padId,
    result: 'Simulated success · booster landed vertically',
  }
  const deployed = deploysSatellite(launch.mission)
    ? [{
      id: uid('sat'),
      name: `${vehicle} ${launch.mission === 'Science Probe' ? 'Probe' : 'Relay'} ${(world.deployedSats?.length ?? 0) + 1}`,
      mission: launch.mission,
      at: now,
      altitudeKm: launch.mission === 'Science Probe' ? 520 : 480,
    }, ...(world.deployedSats ?? [])].slice(0, 24)
    : (world.deployedSats ?? [])
  const credits = Math.max(0, (world.economy.regionalCredits ?? 80) - 6)
  const crewCount = Object.keys(world.spaceportCrew ?? {}).length
  const note = `Simulated launch complete: ${vehicle} · ${launch.mission}. Vertical booster landing on ${world.deckName || DEFAULT_DECK_NAME}. Fictional satellites: ${deployed.length}. Crew roles filled: ${crewCount}. Virtual regional credits now ${credits}.`
  return {
    note,
    world: withCampusCitizens({
      ...world,
      spaceportLaunch: { ...launch, phase: 'Complete', elapsedMs: TOTAL_MS, paused: false, startedAt: now, completedId: id },
      launchHistory: [record, ...(world.launchHistory ?? [])].slice(0, 40),
      deployedSats: deployed,
      economy: { ...world.economy, regionalCredits: credits },
      progress: { ...world.progress, xp: world.progress.xp + 8 },
    }, 'Watched a simulated launch from Launch Viewing Park'),
  }
}

export function tickSpaceport(world: WorldSave, now = Date.now()): { world: WorldSave; note: string } | null {
  const launch = world.spaceportLaunch
  if (!launch || launch.phase === 'Idle' || launch.phase === 'Complete' || launch.paused) return null
  const snap = launchSnapshot(launch, now)
  if (snap.phase === 'Complete') return completeSimulatedLaunch(world, now)
  if (snap.phase === launch.phase) return null
  return { world: { ...world, spaceportLaunch: { ...launch, phase: snap.phase } }, note: '' }
}

export function assignSpaceportCrew(world: WorldSave, citizenId: string, role: SpaceportRole): WorldSave {
  const crew = { ...(world.spaceportCrew ?? {}), [citizenId]: role }
  const job = ROLE_JOB[role]
  const landmark = role
  const jobs = world.residents.some((item) => item.id === citizenId)
    ? { ...world.jobs, [citizenId]: { job, locked: true, reason: `${world.residents.find((item) => item.id === citizenId)?.name ?? 'Citizen'} was assigned ${role} for the fictional spaceport.`, landmark } }
    : world.jobs
  const settlements = world.settlements.map((settlement) => {
    if (!settlement.residents.some((item) => item.id === citizenId)) return settlement
    return {
      ...settlement,
      jobs: { ...settlement.jobs, [citizenId]: { job, locked: true, reason: `Assigned ${role} for the fictional spaceport.`, landmark } },
      residents: settlement.residents.map((resident) => resident.id === citizenId ? { ...resident, role } : resident),
    }
  })
  const residents = world.residents.map((resident) => resident.id === citizenId ? { ...resident, role } : resident)
  return { ...world, spaceportCrew: crew, jobs, settlements, residents }
}

export function renameSpaceport(world: WorldSave, name: string): WorldSave | string {
  const problem = spaceportNameProblem(name)
  if (problem) return problem
  const next = name.trim()
  const settlements = world.settlements.map((item) => item.id === SPACEPORT_ID ? { ...item, name: next, greeting: `Welcome to fictional ${next}. Simulated civilian launches only.` } : item)
  const active = world.activeSettlementId === SPACEPORT_ID
  return {
    ...world,
    spaceportName: next,
    settlements,
    name: active ? next : world.name,
    townName: active ? next : world.townName,
  }
}

export function ensureSpaceport(world: WorldSave): WorldSave {
  const named = {
    ...world,
    spaceportName: typeof world.spaceportName === 'string' && world.spaceportName.trim() ? world.spaceportName.trim() : DEFAULT_SPACEPORT_NAME,
    hopperName: typeof world.hopperName === 'string' && world.hopperName.trim() ? world.hopperName.trim() : DEFAULT_HOPPER_NAME,
    heavyName: typeof world.heavyName === 'string' && world.heavyName.trim() ? world.heavyName.trim() : DEFAULT_HEAVY_NAME,
    deckName: typeof world.deckName === 'string' && world.deckName.trim() ? world.deckName.trim() : DEFAULT_DECK_NAME,
    spaceportPads: Array.isArray(world.spaceportPads) ? world.spaceportPads : [],
    launchHistory: Array.isArray(world.launchHistory) ? world.launchHistory.slice(0, 40) : [],
    deployedSats: Array.isArray(world.deployedSats) ? world.deployedSats.slice(0, 24) : [],
    spaceportCrew: world.spaceportCrew && typeof world.spaceportCrew === 'object' ? world.spaceportCrew : {},
    spaceportLaunch: world.spaceportLaunch ?? idleLaunch(),
    showOrbitalPad: world.showOrbitalPad === true,
    orbitalPadHost: typeof world.orbitalPadHost === 'string' && world.orbitalPadHost ? world.orbitalPadHost : 'quarryfen',
  }
  if (world.spaceportReady === true) {
    const settlements = (named.settlements ?? []).map((settlement) => {
      if (settlement.id !== SPACEPORT_ID) return settlement
      const parks = settlement.parks.map((park, index) => ({ ...park, name: index === 0 ? 'Launch Viewing Park' : `Picnic Lawn ${index}` }))
      const neighborhoods = settlement.neighborhoods.map((hood) => hood.name === 'Launch Viewing Park' ? { ...hood, name: 'VaneOrbit Campus' } : hood)
      return { ...settlement, parks, neighborhoods }
    })
    const active = named.activeSettlementId === SPACEPORT_ID
    return syncSpaceportPads({
      ...named,
      settlements,
      parks: active ? (settlements.find((item) => item.id === SPACEPORT_ID)?.parks ?? named.parks) : named.parks,
      neighborhoods: active ? (settlements.find((item) => item.id === SPACEPORT_ID)?.neighborhoods ?? named.neighborhoods) : named.neighborhoods,
      spaceportReady: true,
    })
  }
  const settlements = [...(named.settlements ?? [])]
  if (!settlements.some((item) => item.id === SPACEPORT_ID) && settlements.length < 48) {
    settlements.push(starterSpaceport(named.spaceportName))
  }
  const routes = [...(named.regionRoutes ?? [])]
  const route = spaceportRoute()
  if (!routes.some((item) => item.id === route.id) && routes.length < 40) routes.push(route)
  return syncSpaceportPads({
    ...named,
    settlements,
    regionRoutes: routes,
    spaceportReady: true,
  })
}

export function spaceportPadProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A spaceport pad is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || !item.id || item.id.length > 48) return 'A spaceport pad is not valid.'
  if (typeof item.settlementId !== 'string' || item.settlementId.length > 48) return 'A spaceport pad is not valid.'
  if (typeof item.row !== 'number' || typeof item.col !== 'number' || item.row < 0 || item.row > 11 || item.col < 0 || colInvalid(item.col)) return 'A spaceport pad cell is not valid.'
  if (typeof item.lat !== 'number' || typeof item.lon !== 'number') return 'A spaceport pad pin is not valid.'
  if (typeof item.primary !== 'boolean') return 'A spaceport pad is not valid.'
  return ''
}

function colInvalid(col: number): boolean {
  return col > 15
}

export function launchProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'Simulated launch state is not valid.'
  const item = value as Record<string, unknown>
  if (!LAUNCH_PHASES.includes(item.phase as LaunchPhase)) return 'Simulated launch phase is not valid.'
  if (!LAUNCH_VEHICLES.includes(item.vehicle as LaunchVehicle)) return 'Simulated launch vehicle is not valid.'
  if (!LAUNCH_MISSIONS.includes(item.mission as LaunchMission)) return 'Simulated mission type is not valid.'
  if (typeof item.startedAt !== 'number' || typeof item.elapsedMs !== 'number' || typeof item.paused !== 'boolean') return 'Simulated launch clock is not valid.'
  if (typeof item.padId !== 'string' || item.padId.length > 48) return 'Simulated launch pad is not valid.'
  if (item.completedId !== undefined && (typeof item.completedId !== 'string' || item.completedId.length > 48)) return 'Simulated launch record is not valid.'
  return ''
}

export function launchRecordProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A launch history entry is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || item.id.length > 48) return 'A launch history entry is not valid.'
  if (typeof item.at !== 'number') return 'A launch history entry is not valid.'
  if (typeof item.vehicle !== 'string' || item.vehicle.length > 40) return 'A launch history vehicle is not valid.'
  if (!LAUNCH_MISSIONS.includes(item.mission as LaunchMission)) return 'A launch history mission is not valid.'
  if (typeof item.padId !== 'string' || item.padId.length > 48) return 'A launch history pad is not valid.'
  if (typeof item.result !== 'string' || item.result.length > 80) return 'A launch history result is not valid.'
  return ''
}

export function deployedSatProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A fictional satellite record is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || item.id.length > 48) return 'A fictional satellite record is not valid.'
  if (typeof item.name !== 'string' || !item.name.trim() || item.name.length > 48) return 'A fictional satellite name is not valid.'
  if (!LAUNCH_MISSIONS.includes(item.mission as LaunchMission)) return 'A fictional satellite mission is not valid.'
  if (typeof item.at !== 'number') return 'A fictional satellite record is not valid.'
  if (typeof item.altitudeKm !== 'number' || item.altitudeKm < 160 || item.altitudeKm > 2000) return 'A fictional satellite altitude is not valid.'
  return ''
}

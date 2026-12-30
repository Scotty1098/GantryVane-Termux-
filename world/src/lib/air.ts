import type { TileId } from './world'
import { WORLD_COLS, WORLD_ROWS } from './world'

export const AIR_BANNER = 'Fictional civilian air travel for the Brightvane Region. Not a real airline, airport, booking system, or flight procedure. Codes are fictional region codes, not IATA or ICAO.'
export const INTERNATIONAL_AIR_NOTE = 'International long-haul flights use a fictional electric/hybrid widebody labeled Illustrative / Future-Concept. Not a real airline, route, or aircraft.'
export const PLANE_TYPES = ['Electric Regional Commuter', 'Twin-Prop Hopper', 'Coastal Seaplane', 'Mid-Size Regional Jet', 'Long-Haul Electric/Hybrid Widebody'] as const
export const MAX_AIRPORTS = 48
export const MAX_FLIGHTS = 64
export const WIDEBODY_ID = 'plane-widebody'
export type PlaneType = (typeof PLANE_TYPES)[number]
export const FLIGHT_STATUSES = ['On Time', 'Boarding', 'In Flight', 'Landed', 'Weather Hold', 'Delayed'] as const
export type FlightStatus = (typeof FLIGHT_STATUSES)[number]

export type Airport = {
  id: string
  settlementId: string
  name: string
  code: string
  kind: string
  features: string[]
  row: number
  col: number
}

export type Plane = {
  id: string
  name: string
  type: PlaneType
  carrier: string
  seats: number
  homeCode: string
}

export type Flight = {
  id: string
  carrier: string
  planeId: string
  from: string
  to: string
  minutes: number
  seats: number
  fare: number
  status: FlightStatus
  crew: string[]
}

export type CitizenTrip = {
  id: string
  citizenIds: string[]
  citizenNames: string[]
  from: string
  to: string
  planeId: string
  status: 'In Transit' | 'Visiting' | 'Home'
  startedAt: number
  minutes: number
}

export type AirWorld = {
  tiles: TileId[][]
  settlements: { id: string; name: string; tiles: TileId[][]; custom: boolean }[]
  activeSettlementId: string
  airports: Airport[]
  fleet: Plane[]
  flights: Flight[]
  trips: CitizenTrip[]
  airReady: boolean
  pauseFlights: boolean
  showFlightPaths: boolean
  showRegionRoads: boolean
  showRegionRail: boolean
  residents: { id: string; name: string; activity?: string; why?: string }[]
  economy: { regionalCredits?: number }
}

const STARTER_AIRPORTS: { settlementId: string; name: string; code: string; kind: string; features: string[]; cells: [number, number, TileId][] }[] = [
  { settlementId: 'brightvane', name: 'Brightvane Regional Airport', code: 'FBVN', kind: 'Regional airport', features: ['modest terminal', '1 paved runway', 'taxiway', 'electric plane pad', 'twin-prop pad', 'EV shuttle stop', 'gate lounge'], cells: [[1, 2, 'terminal'], [1, 3, 'runway'], [1, 4, 'hangar'], [1, 6, 'road']] },
  { settlementId: 'spindlebay', name: 'Spindlebay Coastal Airfield', code: 'FSPB', kind: 'Coastal airfield', features: ['harbor airstrip', 'scenic seaplane dock'], cells: [[0, 6, 'terminal'], [0, 7, 'runway'], [0, 8, 'hangar'], [9, 6, 'seaplane']] },
  { settlementId: 'cresthollow', name: 'Cresthollow Mountain Airstrip', code: 'FCRH', kind: 'Mountain airstrip', features: ['short valley runway', 'alpine hopper pad', 'hiker shelter'], cells: [[1, 0, 'terminal'], [1, 1, 'runway'], [2, 0, 'hangar']] },
  { settlementId: 'brambleford', name: 'Brambleford Rural Strip', code: 'FBRF', kind: 'Rural strip', features: ['grass and paved strip', 'supply-hopper pad'], cells: [[0, 0, 'terminal'], [0, 1, 'runway'], [0, 2, 'hangar']] },
  { settlementId: 'quarryfen', name: 'Quarryfen Hub', code: 'FQRF', kind: 'City hub', features: ['city terminal', 'dual-gate concourse', 'solar hangar', 'EV ground carts'], cells: [[0, 9, 'terminal'], [0, 10, 'runway'], [0, 11, 'hangar'], [0, 13, 'terminal']] },
]

export const STARTER_FLEET: Plane[] = [
  { id: 'plane-commuter', name: 'Brightvane Air Commuter', type: 'Electric Regional Commuter', carrier: 'Brightvane Air', seats: 18, homeCode: 'FBVN' },
  { id: 'plane-hopper', name: 'Highvane Hopper', type: 'Twin-Prop Hopper', carrier: 'Highvane Hopper', seats: 9, homeCode: 'FCRH' },
  { id: 'plane-seaplane', name: 'Spindle Seaplane', type: 'Coastal Seaplane', carrier: 'Brightvane Air', seats: 8, homeCode: 'FSPB' },
  { id: 'plane-jet', name: 'Brightvane Air Regional Jet', type: 'Mid-Size Regional Jet', carrier: 'Brightvane Air', seats: 42, homeCode: 'FQRF' },
]

export const WIDEBODY: Plane = { id: WIDEBODY_ID, name: 'Brightvane Air Widebody', type: 'Long-Haul Electric/Hybrid Widebody', carrier: 'Brightvane Air', seats: 72, homeCode: 'FBVN' }

function paintOpen(tiles: TileId[][], cells: [number, number, TileId][]) {
  const next = tiles.map((row) => [...row])
  for (const [row, col, tile] of cells) {
    if (next[row]?.[col] === 'empty') next[row][col] = tile
  }
  return next
}

function firstOpen(tiles: TileId[][], count: number): [number, number][] {
  const found: [number, number][] = []
  for (let row = 0; row < WORLD_ROWS && found.length < count; row += 1) {
    for (let col = 0; col < WORLD_COLS && found.length < count; col += 1) {
      if (tiles[row]?.[col] === 'empty') found.push([row, col])
    }
  }
  return found
}

export function placeAirstrip(tiles: TileId[][]): TileId[][] {
  if (tiles.flat().includes('runway')) return tiles
  const spots = firstOpen(tiles, 3)
  const cells: [number, number, TileId][] = []
  if (spots[0]) cells.push([spots[0][0], spots[0][1], 'terminal'])
  if (spots[1]) cells.push([spots[1][0], spots[1][1], 'runway'])
  if (spots[2]) cells.push([spots[2][0], spots[2][1], 'hangar'])
  return paintOpen(tiles, cells)
}

function airportFromTiles(settlementId: string, name: string, code: string, kind: string, features: string[], tiles: TileId[][]): Airport | null {
  for (let row = 0; row < tiles.length; row += 1) {
    const col = tiles[row].indexOf('terminal')
    if (col >= 0) return { id: `airport-${settlementId}`, settlementId, name, code, kind, features, row, col }
  }
  return null
}

export function starterFlights(airports: Airport[]): Flight[] {
  const bySettlement = new Map(airports.map((item) => [item.settlementId, item]))
  const pairs: [string, string, string, FlightStatus][] = [
    ['brightvane', 'quarryfen', 'plane-jet', 'Boarding'],
    ['quarryfen', 'spindlebay', 'plane-jet', 'On Time'],
    ['brightvane', 'spindlebay', 'plane-commuter', 'In Flight'],
    ['brightvane', 'cresthollow', 'plane-hopper', 'On Time'],
    ['brightvane', 'brambleford', 'plane-hopper', 'Landed'],
    ['spindlebay', 'brightvane', 'plane-seaplane', 'On Time'],
  ]
  return pairs.flatMap(([from, to, planeId, status], index) => {
    const origin = bySettlement.get(from)
    const dest = bySettlement.get(to)
    const plane = STARTER_FLEET.find((item) => item.id === planeId)
    if (!origin || !dest || !plane) return []
    return [{
      id: `flight-${index + 1}`,
      carrier: plane.carrier,
      planeId,
      from: origin.code,
      to: dest.code,
      minutes: plane.type === 'Mid-Size Regional Jet' ? 28 : plane.type === 'Twin-Prop Hopper' ? 22 : 18,
      seats: plane.seats,
      fare: plane.type === 'Mid-Size Regional Jet' ? 12 : 6,
      status,
      crew: ['Pilot', 'Flight Attendant', 'Ground Crew', 'Mechanic'],
    }]
  })
}

export function ensureAir<T extends AirWorld>(world: T): T {
  const settlements = world.settlements.map((settlement) => {
    const starter = STARTER_AIRPORTS.find((item) => item.settlementId === settlement.id)
    if (!starter || world.airReady) return settlement
    let tiles = paintOpen(settlement.tiles, starter.cells)
    if (!tiles.flat().includes('terminal') || !tiles.flat().includes('runway')) tiles = placeAirstrip(tiles)
    return { ...settlement, tiles }
  })
  const activeStarter = STARTER_AIRPORTS.find((item) => item.settlementId === world.activeSettlementId)
  let tiles = world.tiles
  if (!world.airReady && activeStarter) {
    tiles = paintOpen(world.tiles, activeStarter.cells)
    if (!tiles.flat().includes('terminal') || !tiles.flat().includes('runway')) tiles = placeAirstrip(tiles)
  } else if (!world.airReady) {
    const active = settlements.find((item) => item.id === world.activeSettlementId)
    if (active) tiles = active.tiles
  }
  const airports = [...(world.airports ?? [])]
  const usedCodes = new Set(airports.map((item) => item.code))
  for (const settlement of settlements) {
    if (airports.some((item) => item.settlementId === settlement.id)) continue
    const starter = STARTER_AIRPORTS.find((item) => item.settlementId === settlement.id)
    const airport = starter
      ? airportFromTiles(settlement.id, starter.name, starter.code, starter.kind, starter.features, settlement.id === world.activeSettlementId ? tiles : settlement.tiles)
      : settlement.tiles.flat().includes('runway')
        ? airportFromTiles(settlement.id, `${settlement.name} Airstrip`, customCode(settlement.id, usedCodes), 'Local airstrip', ['optional airstrip'], settlement.tiles)
        : null
    if (airport) {
      airports.push(airport)
      usedCodes.add(airport.code)
    }
  }
  const fleet = world.fleet?.length ? world.fleet : STARTER_FLEET
  const flights = world.flights?.length ? world.flights : starterFlights(airports)
  return {
    ...world,
    tiles,
    settlements,
    airports: airports.slice(0, MAX_AIRPORTS),
    fleet: fleet.slice(0, 12),
    flights: flights.slice(0, MAX_FLIGHTS),
    trips: Array.isArray(world.trips) ? world.trips.slice(0, 40) : [],
    airReady: true,
    pauseFlights: world.pauseFlights === true,
    showFlightPaths: world.showFlightPaths !== false,
    showRegionRoads: world.showRegionRoads !== false,
    showRegionRail: world.showRegionRail !== false,
  } as T
}

export const GLOBAL_AIRPORT_CODES = ['FMRC', 'FOPV', 'FCLD', 'FRIO', 'FLNQ', 'FBLR', 'FHOL', 'FSVL', 'FHBR', 'FCDO', 'FBTX', 'FKTH', 'FSFS', 'FRGB', 'FMZQ', 'FSGO'] as const

export const FICTIONAL_AIRPORT_CODES = ['FRMK', 'FPLB', 'FRRW', 'FSGT', 'FRDB', 'FCLY', 'FWSC', 'FQMB'] as const

const RESERVED_CODES = new Set(['FBVN', 'FSPB', 'FCRH', 'FBRF', 'FQRF', ...GLOBAL_AIRPORT_CODES, ...FICTIONAL_AIRPORT_CODES])

export function customCode(id: string, used: Set<string> = new Set()): string {
  const letters = id.replace(/[^a-z]/gi, '').toUpperCase().padEnd(3, 'X').slice(0, 3)
  let code = `F${letters}`
  let step = 0
  while ((RESERVED_CODES.has(code) || used.has(code)) && step < 26) {
    const last = String.fromCharCode(65 + ((letters.charCodeAt(2) - 65 + step + 1) % 26))
    code = `F${letters.slice(0, 2)}${last}`
    step += 1
  }
  return code
}

export function addAirportToSettlement<T extends AirWorld>(world: T, settlementId: string): T {
  const settlements = world.settlements.map((settlement) => settlement.id === settlementId ? { ...settlement, tiles: placeAirstrip(settlement.tiles) } : settlement)
  const tiles = world.activeSettlementId === settlementId ? placeAirstrip(world.tiles) : world.tiles
  return ensureAir({ ...world, settlements, tiles, airports: (world.airports ?? []).filter((item) => item.settlementId !== settlementId), airReady: true } as T)
}

export const TRIP_ANIMATION_MS = 6000

export function tripProgress(trip: CitizenTrip, now = Date.now()): number {
  if (trip.status !== 'In Transit') return trip.status === 'Visiting' ? 1 : 0
  return Math.max(0, Math.min(1, (now - trip.startedAt) / TRIP_ANIMATION_MS))
}

export function landTrips<T extends AirWorld>(world: T, now = Date.now()): T {
  let changed = false
  const trips = world.trips.map((trip) => {
    if (trip.status === 'In Transit' && tripProgress(trip, now) >= 1) {
      changed = true
      return { ...trip, status: 'Visiting' as const }
    }
    return trip
  })
  if (!changed) return world
  const visiting = new Map<string, string>()
  for (const trip of trips) {
    if (trip.status !== 'Visiting') continue
    const dest = world.settlements.find((item) => item.id === trip.to)
    for (const id of trip.citizenIds) visiting.set(id, dest?.name ?? trip.to)
  }
  return {
    ...world,
    trips,
    residents: world.residents.map((resident) => visiting.has(resident.id) ? { ...resident, activity: `Visiting ${visiting.get(resident.id)}`, why: 'Why: A fictional flight arrived and the sample mood lifted.' } : resident),
  } as T
}

export function airportProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'An airport is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.name !== 'string' || !item.name.trim() || item.name.length > 48) return 'An airport name is not valid.'
  if (typeof item.code !== 'string' || !/^F[A-Z]{3}$/.test(item.code)) return 'An airport code is not valid.'
  if (typeof item.settlementId !== 'string') return 'An airport settlement is not valid.'
  return ''
}

export function flightProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A flight is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.from !== 'string' || typeof item.to !== 'string') return 'A flight route is not valid.'
  if (!FLIGHT_STATUSES.includes(item.status as FlightStatus)) return 'A flight status is not valid.'
  if (typeof item.fare !== 'number' || item.fare < 0 || item.fare > 1000) return 'A flight fare is not valid.'
  return ''
}

export function tripProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A citizen trip is not valid.'
  const item = value as Record<string, unknown>
  if (!Array.isArray(item.citizenIds) || item.citizenIds.length < 1 || item.citizenIds.length > 8) return 'A citizen trip party is not valid.'
  if (!['In Transit', 'Visiting', 'Home'].includes(String(item.status))) return 'A citizen trip status is not valid.'
  return ''
}

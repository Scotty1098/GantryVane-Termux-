import { findPii } from './pii'
import { syncHouses, type House, type Neighborhood } from './houses'
import { syncBridges, type Bridge } from './landscape'
import { syncDogParks, syncParks, syncRestaurants, syncRoads, type DogPark, type Park, type Restaurant, type RoadMeta } from './townLife'
import type { Household } from './community'
import type { Pet, Resident } from './worldModel'
import { WORLD_COLS, WORLD_ROWS, isTile, type TileId } from './world'
import { haversineKm } from './gps'

export const HOME_SETTLEMENT_ID = 'brightvane'
export const MAX_SETTLEMENTS = 48
export const REGION_BANNER = 'Fictional Brightvane Region settlements. These demo pins are separate from real countries, wonders, and street addresses. Not a real map or government.'
export const GLOBAL_PIN_LABEL = 'Fictional AI World Settlement'
export const SETTLEMENT_KINDS = ['Village', 'Town', 'City'] as const
export const SETTLEMENT_BIOMES = ['Valley', 'Coastal', 'Mountain', 'River', 'High-Desert Solar', 'Desert Oasis'] as const
export const SETTLEMENT_THEMES = ['Balanced', 'Dining & Parks', 'Dog-Friendly', 'Transit Hub', 'Eco/Tech'] as const

export type SettlementKind = (typeof SETTLEMENT_KINDS)[number]
export type SettlementBiome = (typeof SETTLEMENT_BIOMES)[number]
export type SettlementTheme = (typeof SETTLEMENT_THEMES)[number]

export type Settlement = {
  id: string
  name: string
  kind: SettlementKind
  biome: SettlementBiome
  theme: SettlementTheme
  description: string
  lat: number
  lon: number
  home: boolean
  custom: boolean
  greeting: string
  rangeName: string
  tiles: TileId[][]
  residents: Resident[]
  pets: Pet[]
  households: Household[]
  houses: House[]
  neighborhoods: Neighborhood[]
  restaurants: Restaurant[]
  parks: Park[]
  dogParks: DogPark[]
  roads: RoadMeta[]
  bridges: Bridge[]
  jobs: Record<string, { job: string; locked: boolean; reason: string; landmark: string }>
  safetyLog: { id: string; at: number; kind: string; text: string }[]
  scope?: 'region' | 'global'
  country?: string
  atlasName?: string
  continent?: string
  architecture?: string
  livability?: number
  developing?: boolean
}

export type RegionRoute = {
  id: string
  from: string
  to: string
  highway: string
  bridge: string
  rail: string
  km: number
}

export type RegionWorld = {
  name: string
  townName: string
  greeting: string
  tiles: TileId[][]
  residents: Resident[]
  pets: Pet[]
  households: Household[]
  houses: House[]
  neighborhoods: Neighborhood[]
  restaurants: Restaurant[]
  parks: Park[]
  dogParks: DogPark[]
  roads: RoadMeta[]
  bridges: Bridge[]
  jobs: Settlement['jobs']
  safetyLog: Settlement['safetyLog']
  rangeName: string
  settlements: Settlement[]
  activeSettlementId: string
  regionRoutes: RegionRoute[]
  settlementsReady: boolean
  pauseRegionTravel: boolean
  economy: { regionalCredits?: number }
  gps: { id: string; at: number; name: string; domain: string; country: string; continent: string; lat: number | null; lon: number | null; body: string; legKm: number; note: string }[]
}

const ADDRESS = /\b\d{1,5}\s+\w+\s+(street|st|avenue|ave|road|rd)\b/i

const STARTERS: { id: string; name: string; kind: SettlementKind; biome: SettlementBiome; theme: SettlementTheme; description: string; lat: number; lon: number; rangeName: string; highway: string; bridge: string; rail: string }[] = [
  { id: 'spindlebay', name: 'Spindlebay', kind: 'City', biome: 'Coastal', theme: 'Dining & Parks', description: 'Fictional coastal port city with harbor piers, a boardwalk, and a sea-breeze dog run.', lat: 17.7, lon: -32.3, rangeName: 'Spindlebay Shore', highway: 'Coastal Spur', bridge: 'Spindlebay Harbor Arch', rail: 'Brightvane Shore Shuttle' },
  { id: 'cresthollow', name: 'Cresthollow', kind: 'Town', biome: 'Mountain', theme: 'Balanced', description: 'Fictional mountain town in the Highvane Peaks, with lodge dining and a trailhead kiosk.', lat: 19.2, lon: -33.9, rangeName: 'Highvane Peaks', highway: 'Route BV-2', bridge: 'Cresthollow Gorge Bridge', rail: 'Highvane Foothill Shuttle' },
  { id: 'brambleford', name: 'Brambleford', kind: 'Town', biome: 'River', theme: 'Eco/Tech', description: 'Fictional river-valley farm town and food-and-water supply partner to the region.', lat: 18.1, lon: -34.2, rangeName: 'Brambleford Valley', highway: 'Route BV-2', bridge: 'Brambleford Timber Crossing', rail: 'Valley Supply Shuttle' },
  { id: 'quarryfen', name: 'Quarryfen', kind: 'City', biome: 'High-Desert Solar', theme: 'Transit Hub', description: 'Fictional solar and tech city with an EV interchange and illustrative clean-energy campus.', lat: 18.9, lon: -32.5, rangeName: 'Quarryfen Flats', highway: 'Route BV-1', bridge: 'Quarryfen Junction Span', rail: 'Quarryfen Regional Rail' },
]

export function blankSettlementTiles(): TileId[][] {
  return Array.from({ length: WORLD_ROWS }, () => Array.from({ length: WORLD_COLS }, () => 'empty' as TileId))
}

export function stampSettlementTiles(tiles: TileId[][], cells: [number, number, TileId][]) {
  for (const [row, col, tile] of cells) {
    if (tiles[row]?.[col] !== undefined) tiles[row][col] = tile
  }
}

function blank(): TileId[][] {
  return blankSettlementTiles()
}

function stamp(tiles: TileId[][], cells: [number, number, TileId][]) {
  stampSettlementTiles(tiles, cells)
}

export function residentsFor(id: string, people: [string, string, TileId, string][]): Resident[] {
  const colors = ['#f0b429', '#7aa2ff', '#3dd6c6', '#7ee0a3', '#d7a6ff', '#e0a15a']
  return people.map((person, index) => ({
    id: `${id}-${index}`,
    name: person[0],
    role: person[1],
    favorite: person[2],
    greeting: person[3],
    color: colors[index % colors.length],
    activity: `Sharing a fictional day in ${id}`,
  }))
}

export function householdsFor(id: string, residents: Resident[]): Household[] {
  return [{
    id: `${id}-house`,
    name: `${residents[0]?.name ?? 'Neighbor'} household`,
    memberIds: residents.slice(0, 2).map((item) => item.id),
    home: 'Fictional local home',
    petId: `${id}-pet`,
    bio: 'Fictional household. Not a real family or address.',
    traditionsNote: 'Local simulation only.',
  }]
}

export function finishSettlement(base: Omit<Settlement, 'houses' | 'restaurants' | 'parks' | 'dogParks' | 'roads' | 'bridges' | 'jobs' | 'safetyLog'> & Partial<Settlement>): Settlement {
  const houses = syncHouses(base.tiles, base.houses ?? [])
  const household = base.households[0]
  if (household && houses[0]) {
    houses[0] = { ...houses[0], householdId: household.id, residentIds: household.memberIds.slice(0, 4) }
  }
  return {
    ...base,
    houses,
    restaurants: renameLife(syncRestaurants(base.tiles, []), base.id, 'restaurant'),
    parks: renameLife(syncParks(base.tiles, []), base.id, 'park'),
    dogParks: renameLife(syncDogParks(base.tiles, []), base.id, 'dog'),
    roads: syncRoads(base.tiles, []).map((road) => ({ ...road, name: roadName(base.id, road.tier, road.name) })),
    bridges: syncBridges(base.tiles, []).map((bridge, index) => ({ ...bridge, name: bridgeName(base.id, index, bridge.name) })),
    jobs: {},
    safetyLog: [],
  }
}

function renameLife<T extends { name: string }>(items: T[], id: string, kind: string): T[] {
  const names: Record<string, string[]> = {
    spindlebay: kind === 'restaurant' ? ['Pier Lantern Kitchen', 'Boardwalk Kettle'] : kind === 'park' ? ['Harbor Breeze Park', 'Tideglass Green'] : ['Spindlebay Dog Beach Run'],
    cresthollow: kind === 'restaurant' ? ['Timber Lodge Hearth', 'Switchback Cocoa Room'] : kind === 'park' ? ['Alpine Meadow Park'] : ['Cresthollow Pocket Dog Run'],
    brambleford: kind === 'restaurant' ? ['Riverbend Bakery Diner', 'Orchard Pantry'] : kind === 'park' ? ['Riverfront Picnic Park'] : ['Brambleford Farm Dog Run'],
    quarryfen: kind === 'restaurant' ? ['Solar Court Kitchen', 'Interchange Noodle Bar'] : kind === 'park' ? ['Quarryfen Civic Green'] : ['Quarryfen City Dog Run'],
  }
  const chosen = names[id] ?? []
  return items.map((item, index) => ({ ...item, name: chosen[index] ?? `Local ${kind} ${index + 1}` }))
}

function roadName(id: string, tier: string, fallback: string): string {
  if (id === 'spindlebay') return tier === 'highway' || tier === 'ramp' ? 'Coastal Spur' : 'Harbor Boardwalk'
  if (id === 'cresthollow') return tier === 'highway' || tier === 'ramp' ? 'Route BV-2' : 'Foothill Lane'
  if (id === 'brambleford') return tier === 'highway' ? 'Route BV-2' : 'Riverbend Lane'
  if (id === 'quarryfen') return tier === 'highway' || tier === 'ramp' ? 'Route BV-1' : tier === 'avenue' ? 'Quarryfen Junction' : 'Solar Court'
  if (id.startsWith('custom-')) return tier === 'highway' || tier === 'ramp' ? 'Route BV-2' : 'Local Lane'
  return fallback
}

function bridgeName(id: string, index: number, fallback: string): string {
  const names: Record<string, string[]> = {
    spindlebay: ['Spindlebay Harbor Arch'],
    cresthollow: ['Cresthollow Gorge Bridge'],
    brambleford: ['Brambleford Timber Crossing', 'Orchard Footbridge'],
    quarryfen: ['Quarryfen Junction Span', 'Solar Court Overpass'],
  }
  return names[id]?.[index] ?? fallback
}

function spindlebayTiles(): TileId[][] {
  const tiles = blank()
  stamp(tiles, [
    [0, 1, 'cottage'], [0, 2, 'duplex'], [0, 4, 'lane'], [0, 5, 'apartment'], [1, 1, 'lane'], [1, 2, 'lane'], [1, 4, 'park'],
    [2, 2, 'restaurant'], [2, 4, 'street'], [2, 6, 'hall'], [2, 8, 'market'], [3, 2, 'street'], [3, 4, 'street'], [3, 6, 'clinic'],
    [4, 0, 'highway'], [4, 1, 'ramp'], [4, 2, 'street'], [4, 4, 'ev'], [4, 8, 'restaurant'], [5, 2, 'dogpark'], [5, 4, 'street'], [5, 7, 'station'],
    [6, 2, 'lane'], [6, 4, 'street'], [6, 6, 'park'], [7, 4, 'road'], [7, 8, 'bridge'], [8, 4, 'road'], [8, 8, 'road'],
    [9, 3, 'water'], [9, 4, 'water'], [9, 5, 'water'], [9, 8, 'water'], [10, 3, 'water'], [10, 4, 'water'], [10, 5, 'water'], [10, 8, 'water'],
    [11, 2, 'water'], [11, 3, 'water'], [11, 4, 'water'], [11, 5, 'water'], [11, 6, 'water'], [11, 8, 'water'],
    [1, 10, 'trees'], [3, 10, 'beacon'], [6, 10, 'solar'],
  ])
  return tiles
}

function cresthollowTiles(): TileId[][] {
  const tiles = blank()
  stamp(tiles, [
    [0, 2, 'mountain'], [0, 3, 'mountain'], [0, 4, 'falls'], [0, 5, 'mountain'], [0, 8, 'foothill'], [0, 9, 'mountain'],
    [1, 3, 'trail'], [1, 4, 'overlook'], [1, 5, 'kiosk'], [1, 6, 'trail'], [1, 8, 'foothill'],
    [2, 2, 'cottage'], [2, 5, 'gorge'], [2, 6, 'street'], [2, 8, 'restaurant'],
    [3, 2, 'lane'], [3, 6, 'street'], [3, 8, 'hall'], [3, 10, 'park'],
    [4, 2, 'duplex'], [4, 6, 'street'], [4, 9, 'station'], [5, 6, 'street'], [5, 8, 'restaurant'],
    [6, 1, 'highway'], [6, 2, 'ramp'], [6, 6, 'street'], [7, 1, 'highway'], [7, 6, 'lane'], [7, 8, 'dogpark'],
    [8, 1, 'highway'], [8, 4, 'trees'], [9, 1, 'ramp'], [9, 6, 'ev'], [10, 8, 'creek'], [4, 12, 'trees'],
  ])
  return tiles
}

function bramblefordTiles(): TileId[][] {
  const tiles = blank()
  stamp(tiles, [
    [1, 2, 'orchard'], [1, 3, 'orchard'], [1, 5, 'greenhouse'], [1, 7, 'garden'], [2, 2, 'cottage'], [2, 5, 'lane'], [2, 8, 'creek'],
    [3, 2, 'lane'], [3, 5, 'market'], [3, 6, 'restaurant'], [3, 8, 'footbridge'], [4, 5, 'street'], [4, 8, 'creek'],
    [5, 1, 'hall'], [5, 5, 'street'], [5, 7, 'park'], [5, 8, 'creek'], [6, 5, 'street'], [6, 8, 'footbridge'], [6, 10, 'station'],
    [7, 3, 'duplex'], [7, 5, 'lane'], [7, 8, 'creek'], [8, 5, 'dogpark'], [8, 8, 'water'], [9, 8, 'water'],
    [4, 12, 'highway'], [5, 12, 'ramp'], [6, 12, 'highway'], [2, 10, 'trees'], [9, 2, 'pump'],
  ])
  return tiles
}

function quarryfenTiles(): TileId[][] {
  const tiles = blank()
  stamp(tiles, [
    [0, 1, 'apartment'], [0, 2, 'apartment'], [0, 3, 'ecohome'], [0, 5, 'solar'], [0, 6, 'solar'], [0, 8, 'robot'],
    [1, 1, 'lane'], [1, 3, 'lane'], [1, 5, 'workshop'], [1, 8, 'ev'], [2, 1, 'avenue'], [2, 2, 'avenue'], [2, 3, 'avenue'], [2, 4, 'avenue'], [2, 5, 'avenue'], [2, 6, 'hall'], [2, 8, 'restaurant'],
    [3, 4, 'street'], [3, 6, 'market'], [3, 8, 'clinic'], [4, 0, 'highway'], [4, 1, 'ramp'], [4, 4, 'street'], [4, 7, 'span'], [4, 8, 'avenue'], [4, 10, 'apartment'],
    [5, 4, 'street'], [5, 6, 'school'], [5, 8, 'restaurant'], [5, 10, 'station'], [6, 4, 'avenue'], [6, 5, 'avenue'], [6, 6, 'avenue'], [6, 7, 'bridge'], [6, 8, 'avenue'],
    [7, 2, 'park'], [7, 4, 'street'], [7, 8, 'dogpark'], [8, 4, 'ev'], [8, 8, 'hover'], [9, 0, 'highway'], [9, 1, 'highway'], [9, 2, 'ramp'], [9, 4, 'street'],
    [1, 12, 'solar'], [3, 12, 'greenhouse'], [7, 12, 'trees'],
  ])
  return tiles
}

function customTiles(biome: SettlementBiome, theme: SettlementTheme): TileId[][] {
  const tiles = blank()
  stamp(tiles, [
    [2, 2, 'cottage'], [2, 4, 'lane'], [3, 4, 'hall'], [3, 6, 'station'], [4, 4, 'street'], [5, 2, 'restaurant'], [5, 4, 'street'], [5, 6, 'park'],
    [6, 4, 'lane'], [6, 7, 'dogpark'], [1, 8, 'trees'], [7, 2, 'duplex'],
  ])
  if (biome === 'Coastal') stamp(tiles, [[9, 3, 'water'], [9, 4, 'water'], [9, 5, 'water'], [8, 4, 'road'], [8, 5, 'bridge']])
  if (biome === 'Mountain') stamp(tiles, [[0, 3, 'mountain'], [0, 4, 'mountain'], [1, 4, 'trail'], [1, 5, 'overlook'], [1, 6, 'kiosk'], [2, 6, 'gorge']])
  if (biome === 'River') stamp(tiles, [[2, 9, 'creek'], [3, 9, 'creek'], [4, 9, 'footbridge'], [5, 9, 'creek'], [1, 2, 'orchard'], [1, 3, 'greenhouse']])
  if (biome === 'High-Desert Solar') stamp(tiles, [[0, 2, 'solar'], [0, 3, 'solar'], [0, 6, 'ev'], [4, 8, 'robot']])
  if (biome === 'Desert Oasis') stamp(tiles, [[0, 2, 'solar'], [1, 8, 'pump'], [8, 5, 'water'], [8, 6, 'water'], [9, 5, 'trees'], [4, 8, 'pavilion']])
  if (biome === 'Valley') stamp(tiles, [[1, 2, 'garden'], [7, 6, 'greenhouse']])
  if (theme === 'Dining & Parks') stamp(tiles, [[6, 2, 'restaurant'], [7, 5, 'park']])
  if (theme === 'Dog-Friendly') stamp(tiles, [[7, 8, 'dogpark'], [6, 8, 'trees']])
  if (theme === 'Transit Hub') stamp(tiles, [[8, 1, 'highway'], [8, 2, 'ramp'], [8, 4, 'ev'], [4, 1, 'avenue']])
  if (theme === 'Eco/Tech') stamp(tiles, [[0, 8, 'solar'], [3, 8, 'greenhouse'], [6, 9, 'robot']])
  if (theme === 'Balanced') stamp(tiles, [[4, 8, 'library'], [7, 4, 'market']])
  return tiles
}

function starterSettlement(spec: (typeof STARTERS)[number]): Settlement {
  const tiles = spec.id === 'spindlebay' ? spindlebayTiles() : spec.id === 'cresthollow' ? cresthollowTiles() : spec.id === 'brambleford' ? bramblefordTiles() : quarryfenTiles()
  const people: Record<string, [string, string, TileId, string][]> = {
    spindlebay: [['Marlow', 'Harbor Host', 'restaurant', 'The fictional boardwalk is open for a sample stroll.'], ['Tess', 'Pier Cook', 'restaurant', 'Waterfront plates here are simulated.'], ['Quill', 'Dock Steward', 'bridge', 'The harbor arch is an illustrated span.'], ['Brin', 'Beach Run Keeper', 'dogpark', 'The dog beach run is a local drawing.']],
    cresthollow: [['Alder', 'Lodge Cook', 'restaurant', 'The timber lodge serves fictional trail meals.'], ['Pike', 'Trail Guide', 'trail', 'Highvane trails here are simulated.'], ['Sable', 'Gorge Steward', 'gorge', 'The gorge bridge is illustrative only.'], ['Larch', 'Kiosk Keeper', 'kiosk', 'This trail kiosk is not a real agency station.']],
    brambleford: [['Hearth', 'Bakery Cook', 'restaurant', 'The bakery diner shares fictional river-town plates.'], ['Millet', 'Orchard Keeper', 'orchard', 'The orchards are a sample food supply.'], ['Clover', 'River Park Host', 'park', 'The picnic park is a local drawing.'], ['Rill', 'Water Steward', 'pump', 'Clean-water notes here are simulated.']],
    quarryfen: [['Vesper', 'Solar Planner', 'solar', 'The sample arrays are a local drawing.'], ['Kite', 'Rail Host', 'ev', 'The interchange shuttle is simulated.'], ['Orrin', 'Campus Guide', 'robot', 'The robotics campus is illustrative, with no company names.'], ['Pax', 'Junction Steward', 'span', 'The overpass is not a real highway structure.']],
  }
  const residents = residentsFor(spec.id, people[spec.id])
  return finishSettlement({
    id: spec.id,
    name: spec.name,
    kind: spec.kind,
    biome: spec.biome,
    theme: spec.theme,
    description: spec.description,
    lat: spec.lat,
    lon: spec.lon,
    home: false,
    custom: false,
    greeting: `Welcome to fictional ${spec.name}. ${spec.description}`,
    rangeName: spec.rangeName,
    tiles,
    residents,
    pets: [{ id: `${spec.id}-pet`, name: spec.id === 'spindlebay' ? 'Drift' : spec.id === 'cresthollow' ? 'Flint' : spec.id === 'brambleford' ? 'Nettle' : 'Coil', species: spec.id === 'quarryfen' ? 'Mini Robot Pup' : 'Dog' }],
    households: householdsFor(spec.id, residents),
    neighborhoods: [{ id: `${spec.id}-hood`, name: `${spec.name} Center`, row0: 0, col0: 0, row1: 11, col1: 15 }],
  })
}

export function starterRoutes(): RegionRoute[] {
  return STARTERS.map((spec) => ({
    id: `route-${spec.id}`,
    from: HOME_SETTLEMENT_ID,
    to: spec.id,
    highway: spec.highway,
    bridge: spec.bridge,
    rail: spec.rail,
    km: Number(haversineKm(18.4, -33.2, spec.lat, spec.lon).toFixed(1)),
  }))
}

export function govLabel(kind: SettlementKind | undefined, name: string, settlement?: Pick<Settlement, 'scope' | 'country'>): string {
  if (settlement?.scope === 'global' || (settlement?.country && settlement.country !== 'Brightvane Region')) return `Local Gov — ${name}`
  const tier = kind === 'City' ? 'City Gov' : kind === 'Village' ? 'Village Gov' : 'Town Gov'
  return `${tier} — ${name}`
}

export function settlementNameProblem(name: unknown, existing: string[] = []): string {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 40) return 'Settlement name is not valid.'
  if (findPii(name).length || ADDRESS.test(name)) return 'Settlement names cannot include personal data or a street address.'
  if (existing.some((item) => item.toLowerCase() === name.trim().toLowerCase())) return 'That settlement name is already in the fictional region.'
  return ''
}

export function captureSettlement(world: RegionWorld, current?: Settlement): Settlement {
  const id = world.activeSettlementId || HOME_SETTLEMENT_ID
  return {
    id,
    name: world.townName || world.name,
    kind: current?.kind ?? (id === HOME_SETTLEMENT_ID ? 'Town' : 'Town'),
    biome: current?.biome ?? 'Valley',
    theme: current?.theme ?? 'Balanced',
    description: current?.description ?? 'Fictional home settlement.',
    lat: current?.lat ?? 18.4,
    lon: current?.lon ?? -33.2,
    home: id === HOME_SETTLEMENT_ID,
    custom: current?.custom ?? false,
    greeting: world.greeting,
    rangeName: world.rangeName,
    tiles: world.tiles,
    residents: world.residents,
    pets: world.pets,
    households: world.households,
    houses: world.houses,
    neighborhoods: world.neighborhoods,
    restaurants: world.restaurants,
    parks: world.parks,
    dogParks: world.dogParks,
    roads: world.roads,
    bridges: world.bridges,
    jobs: world.jobs,
    safetyLog: world.safetyLog,
    scope: current?.scope,
    country: current?.country,
    atlasName: current?.atlasName,
    continent: current?.continent,
    architecture: current?.architecture,
    livability: current?.livability,
    developing: current?.developing,
  }
}

export function applySettlement<T extends RegionWorld>(world: T, settlement: Settlement): T {
  return {
    ...world,
    name: settlement.name,
    townName: settlement.name,
    greeting: settlement.greeting,
    tiles: settlement.tiles,
    residents: settlement.residents,
    pets: settlement.pets,
    households: settlement.households,
    houses: settlement.houses,
    neighborhoods: settlement.neighborhoods,
    restaurants: settlement.restaurants,
    parks: settlement.parks,
    dogParks: settlement.dogParks,
    roads: settlement.roads,
    bridges: settlement.bridges,
    jobs: settlement.jobs,
    safetyLog: settlement.safetyLog,
    rangeName: settlement.rangeName,
    activeSettlementId: settlement.id,
  }
}

export function syncActiveSettlement<T extends RegionWorld>(world: T): T {
  const settlements = world.settlements ?? []
  if (!settlements.length) return world
  const current = settlements.find((item) => item.id === world.activeSettlementId)
  const captured = captureSettlement(world, current)
  return { ...world, settlements: settlements.map((item) => item.id === captured.id ? captured : item) }
}

export function switchSettlement<T extends RegionWorld>(world: T, id: string): T {
  const synced = syncActiveSettlement(world)
  const target = synced.settlements.find((item) => item.id === id)
  if (!target) return synced
  return applySettlement(synced, target)
}

export function ensureSettlements<T extends RegionWorld>(world: T): T {
  const existing = Array.isArray(world.settlements) ? world.settlements : []
  const savedHome = existing.find((item) => item.id === HOME_SETTLEMENT_ID)
  const capturedHome = captureSettlement({ ...world, activeSettlementId: HOME_SETTLEMENT_ID, townName: !world.settlementsReady && (!world.activeSettlementId || world.activeSettlementId === HOME_SETTLEMENT_ID) ? (world.townName || 'Brightvane') : (savedHome?.name || 'Brightvane') }, {
    id: HOME_SETTLEMENT_ID,
    name: 'Brightvane',
    kind: 'Town',
    biome: 'Valley',
    theme: 'Balanced',
    description: 'Fictional home town of the Brightvane Region.',
    lat: 18.4,
    lon: -33.2,
    home: true,
    custom: false,
    greeting: world.greeting,
    rangeName: world.rangeName,
    tiles: world.tiles,
    residents: world.residents,
    pets: world.pets,
    households: world.households,
    houses: world.houses,
    neighborhoods: world.neighborhoods,
    restaurants: world.restaurants,
    parks: world.parks,
    dogParks: world.dogParks,
    roads: world.roads,
    bridges: world.bridges,
    jobs: world.jobs,
    safetyLog: world.safetyLog,
  })
  const home = !world.settlementsReady && (!world.activeSettlementId || world.activeSettlementId === HOME_SETTLEMENT_ID)
    ? capturedHome
    : (savedHome ?? capturedHome)
  const settlements = [{ ...home, id: HOME_SETTLEMENT_ID, home: true, name: home.name || 'Brightvane' }]
  for (const spec of STARTERS) {
    settlements.push(existing.find((item) => item.id === spec.id) ?? starterSettlement(spec))
  }
  for (const item of existing) {
    if (!settlements.some((entry) => entry.id === item.id)) settlements.push(item)
  }
  const routes = [...(world.regionRoutes ?? [])]
  for (const route of starterRoutes()) {
    if (!routes.some((item) => item.id === route.id)) routes.push(route)
  }
  const activeId = settlements.some((item) => item.id === world.activeSettlementId) ? world.activeSettlementId : HOME_SETTLEMENT_ID
  const next = {
    ...world,
    settlements: settlements.slice(0, MAX_SETTLEMENTS),
    regionRoutes: routes.slice(0, 40),
    settlementsReady: true,
    activeSettlementId: activeId,
    pauseRegionTravel: world.pauseRegionTravel === true,
    economy: { ...world.economy, regionalCredits: typeof world.economy?.regionalCredits === 'number' ? world.economy.regionalCredits : 80 },
  }
  if (!world.settlementsReady) {
    const active = next.settlements.find((item) => item.id === activeId) ?? next.settlements[0]
    return applySettlement(next, active)
  }
  return syncActiveSettlement(next)
}

export function createCustomSettlement(world: RegionWorld, input: { name: string; kind: SettlementKind; biome: SettlementBiome; theme: SettlementTheme; connectTo: string }): { world?: RegionWorld; error?: string } {
  const problem = settlementNameProblem(input.name, world.settlements.map((item) => item.name))
  if (problem) return { error: problem }
  if (world.settlements.length >= MAX_SETTLEMENTS) return { error: 'The fictional world already has the maximum number of settlements.' }
  const id = `custom-${world.settlements.length + 1}-${Date.now().toString(36)}`
  const residents = residentsFor(id, [['Lumenor', 'Town Host', 'hall', 'This custom settlement is a local simulation.'], ['Pella', 'Park Keeper', 'park', 'The sample park is ready.'], ['Oren', 'Kitchen Cook', 'restaurant', 'Sample meals use virtual credits.']])
  const index = world.settlements.length
  const settlement = finishSettlement({
    id,
    name: input.name.trim(),
    kind: input.kind,
    biome: input.biome,
    theme: input.theme,
    description: `Fictional ${input.kind.toLowerCase()} with a ${input.biome.toLowerCase()} setting.`,
    lat: 18.4 + ((index % 3) - 1) * 0.45,
    lon: -33.2 + (index % 2 === 0 ? 0.7 : -0.7),
    home: false,
    custom: true,
    greeting: `Welcome to fictional ${input.name.trim()}. Local simulation only.`,
    rangeName: `${input.name.trim()} Backdrop`,
    tiles: customTiles(input.biome, input.theme),
    residents,
    pets: [{ id: `${id}-pet`, name: 'Pip', species: 'Dog' }],
    households: householdsFor(id, residents),
    neighborhoods: [{ id: `${id}-hood`, name: `${input.name.trim()} Commons`, row0: 0, col0: 0, row1: 11, col1: 15 }],
  })
  const anchor = world.settlements.find((item) => item.id === input.connectTo) ?? world.settlements[0]
  const route: RegionRoute = {
    id: `route-${id}`,
    from: anchor.id,
    to: id,
    highway: input.biome === 'Coastal' ? 'Coastal Spur' : 'Route BV-2',
    bridge: `${settlement.name} Link Bridge`,
    rail: `${settlement.name} Shuttle`,
    km: Number(haversineKm(anchor.lat, anchor.lon, settlement.lat, settlement.lon).toFixed(1)),
  }
  const synced = syncActiveSettlement(world)
  return { world: { ...synced, settlements: [...synced.settlements, settlement], regionRoutes: [...synced.regionRoutes, route].slice(0, 40) } }
}

export function travelPreview(world: RegionWorld, fromId: string, toId: string): { km: number; driveMin: number; shuttleMin: number; highway: string; rail: string } | null {
  const from = world.settlements.find((item) => item.id === fromId)
  const to = world.settlements.find((item) => item.id === toId)
  if (!from || !to) return null
  const route = world.regionRoutes.find((item) => (item.from === fromId && item.to === toId) || (item.from === toId && item.to === fromId))
  const km = route?.km ?? Number(haversineKm(from.lat, from.lon, to.lat, to.lon).toFixed(1))
  return { km, driveMin: Math.max(4, Math.round(km * 1.6)), shuttleMin: Math.max(6, Math.round(km * 2.1)), highway: route?.highway ?? 'Route BV-2', rail: route?.rail ?? 'Regional Shuttle' }
}

export function settlementProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A settlement is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || !item.id || item.id.length > 48) return 'A settlement id is not valid.'
  const nameProblem = settlementNameProblem(item.name)
  if (nameProblem) return nameProblem
  if (!SETTLEMENT_KINDS.includes(item.kind as SettlementKind)) return 'A settlement type is not valid.'
  if (typeof item.description !== 'string' || item.description.length > 240) return 'A settlement description is not valid.'
  if (typeof item.lat !== 'number' || typeof item.lon !== 'number') return 'A settlement pin is not valid.'
  if (!Array.isArray(item.tiles) || item.tiles.length !== WORLD_ROWS) return 'A settlement map is not valid.'
  for (const row of item.tiles) {
    if (!Array.isArray(row) || row.length !== WORLD_COLS || !row.every((tile) => typeof tile === 'string' && isTile(tile))) return 'A settlement map contains an unknown tile.'
  }
  if (item.scope !== undefined && item.scope !== 'region' && item.scope !== 'global') return 'A settlement scope is not valid.'
  if (item.country !== undefined && (typeof item.country !== 'string' || item.country.length > 40)) return 'A settlement country is not valid.'
  if (item.atlasName !== undefined && (typeof item.atlasName !== 'string' || item.atlasName.length > 40)) return 'A settlement atlas name is not valid.'
  if (item.continent !== undefined && (typeof item.continent !== 'string' || item.continent.length > 24)) return 'A settlement continent is not valid.'
  if (item.architecture !== undefined && (typeof item.architecture !== 'string' || item.architecture.length > 60)) return 'A settlement architecture is not valid.'
  if (item.livability !== undefined && (typeof item.livability !== 'number' || !Number.isFinite(item.livability) || item.livability < 0 || item.livability > 100)) return 'A settlement livability score is not valid.'
  if (item.developing !== undefined && typeof item.developing !== 'boolean') return 'A settlement region flag is not valid.'
  return ''
}

export function routeProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A regional route is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.from !== 'string' || typeof item.to !== 'string' || typeof item.highway !== 'string' || item.highway.length > 40) return 'A regional route is not valid.'
  if (typeof item.km !== 'number' || !Number.isFinite(item.km) || item.km < 0 || item.km > 20000) return 'A regional route distance is not valid.'
  return ''
}

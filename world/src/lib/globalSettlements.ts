import { WIDEBODY, WIDEBODY_ID, type Airport, type Flight, type Plane } from './air'
import { COUNTRY_CARDS } from './countryStudy'
import { haversineKm } from './gps'
import { HOUSE_TILES, isHouseTile, syncHouses, type HouseTile } from './houses'
import {
  GLOBAL_PIN_LABEL,
  HOME_SETTLEMENT_ID,
  MAX_SETTLEMENTS,
  blankSettlementTiles,
  finishSettlement,
  householdsFor,
  residentsFor,
  settlementNameProblem,
  stampSettlementTiles,
  syncActiveSettlement,
  type Settlement,
  type SettlementBiome,
  type SettlementKind,
  type SettlementTheme,
} from './settlements'
import type { TileId } from './world'
import { WORLD_COLS, WORLD_ROWS } from './world'

export const GLOBAL_BANNER = 'Fictional AI World Settlements linked to real countries for study. Pins are not real towns, street addresses, airlines, or government sites.'
export const HOME_REGION = 'Brightvane Region'
export const WORLD_FILTERS = ['Home Region (Brightvane)', 'All Continents', 'North America', 'South America', 'Europe', 'Africa', 'Asia', 'Oceania', 'Antarctica', 'Low-Income / Developing Regions', 'Fictional Developing', 'Custom Built'] as const
export type WorldFilter = (typeof WORLD_FILTERS)[number]
export const HOME_STYLES = ['Courtyard home', 'Coastal stilt / terrace home', 'Mud-brick / rammed-earth eco-home', 'Alpine chalet', 'Tiled rowhouse', 'Modern solar apartment', 'Bamboo garden cottage'] as const
export type HomeStyle = (typeof HOME_STYLES)[number]
export const AID_KITS = ['Solar Microgrid Kit', 'School Kit', 'Clean-Water Kit'] as const
export type AidKit = (typeof AID_KITS)[number]

export type TravelStamp = {
  id: string
  citizenId: string
  citizenName: string
  settlementId: string
  settlementName: string
  country: string
  at: number
  note: string
}

export type Relocation = {
  id: string
  citizenId: string
  citizenName: string
  from: string
  to: string
  country: string
  homeName: string
  at: number
}

export type GlobalWorld = {
  settlements: Settlement[]
  activeSettlementId: string
  airports: Airport[]
  fleet: Plane[]
  flights: Flight[]
  trips: { id: string; citizenIds: string[]; citizenNames: string[]; from: string; to: string; status: string }[]
  residents: { id: string; name: string; role: string; favorite: TileId; greeting: string; color: string; activity?: string; why?: string }[]
  tiles: TileId[][]
  houses: Settlement['houses']
  economy: { regionalCredits?: number }
  globalReady?: boolean
  travelStamps?: TravelStamp[]
  relocations?: Relocation[]
  worldMapFilter?: string
  showInternationalFlights?: boolean
}

type GlobalSpec = {
  id: string
  name: string
  kind: SettlementKind
  biome: SettlementBiome
  theme: SettlementTheme
  country: string
  atlasName: string
  continent: string
  architecture: HomeStyle
  description: string
  lat: number
  lon: number
  code: string
  developing: boolean
  people: [string, string, TileId, string][]
  rangeName: string
}

export const GLOBAL_STARTERS: GlobalSpec[] = [
  { id: 'marrowcreek', name: 'Marrowcreek', kind: 'Town', biome: 'River', theme: 'Balanced', country: 'Canada', atlasName: 'Canada', continent: 'North America', architecture: 'Tiled rowhouse', description: 'Fictional northern timber town with tiled rowhouses, a river bridge, and a community timber market.', lat: 54.2, lon: -108.4, code: 'FMRC', developing: false, rangeName: 'Marrowcreek Timber Reach', people: [['Rowan', 'Timber Host', 'market', 'The fictional timber market is open for a sample stroll.'], ['Ellis', 'Bridge Steward', 'bridge', 'The river bridge is an illustrated span.'], ['Nia', 'Clinic Host', 'clinic', 'The sample clinic is not a real medical service.'], ['Bram', 'Park Keeper', 'park', 'The town park is a local drawing.']] },
  { id: 'opalina-verde', name: 'Opalina Verde', kind: 'Town', biome: 'High-Desert Solar', theme: 'Dining & Parks', country: 'Mexico', atlasName: 'Mexico', continent: 'North America', architecture: 'Courtyard home', description: 'Fictional sunny courtyard town with shaded family homes, a market kitchen, and a plaza park.', lat: 20.6, lon: -100.4, code: 'FOPV', developing: false, rangeName: 'Opalina Verde Courtyards', people: [['Luz', 'Courtyard Host', 'courtyard', 'The courtyard homes are fictional and welcoming.'], ['Mateo', 'Market Cook', 'restaurant', 'Sample plates use virtual credits.'], ['Sol', 'Plaza Keeper', 'park', 'The plaza park is a local drawing.'], ['Inez', 'Safety Desk', 'station', 'The community safety desk is simulated.']] },
  { id: 'cloudstep-valley', name: 'Cloudstep Valley', kind: 'Town', biome: 'Mountain', theme: 'Dining & Parks', country: 'Peru', atlasName: 'Peru', continent: 'South America', architecture: 'Coastal stilt / terrace home', description: 'Fictional Andean terrace and market town with stepped homes, a footbridge, and a highland kitchen.', lat: -13.4, lon: -72.1, code: 'FCLD', developing: false, rangeName: 'Cloudstep Terraces', people: [['Amaru', 'Terrace Host', 'cottage', 'The terrace homes are a respectful fictional drawing.'], ['Killa', 'Market Cook', 'market', 'The highland market is simulated.'], ['Sumaq', 'Trail Guide', 'trail', 'The valley trail is illustrative.'], ['Inti', 'Bridge Steward', 'footbridge', 'The footbridge is not a real structure.']] },
  { id: 'riomare-cove', name: 'Riomaré Cove', kind: 'City', biome: 'Coastal', theme: 'Dining & Parks', country: 'Brazil', atlasName: 'Brazil', continent: 'South America', architecture: 'Coastal stilt / terrace home', description: 'Fictional river-edge coastal neighborhood city with terrace homes, a boardwalk kitchen, and a cove park.', lat: -12.8, lon: -38.4, code: 'FRIO', developing: false, rangeName: 'Riomaré Cove Shore', people: [['Caio', 'Cove Host', 'cottage', 'The cove homes are fictional.'], ['Lina', 'Boardwalk Cook', 'restaurant', 'Waterfront plates here are simulated.'], ['Davi', 'Park Keeper', 'park', 'The cove park is a local drawing.'], ['Bia', 'Dog Run Host', 'dogpark', 'The dog run is fictional.']] },
  { id: 'lanternquay', name: 'Lanternquay', kind: 'Town', biome: 'River', theme: 'Transit Hub', country: 'Netherlands', atlasName: 'Netherlands', continent: 'Europe', architecture: 'Tiled rowhouse', description: 'Fictional canal and bike-bridge town with tiled rowhouses, a quay kitchen, and a canal park.', lat: 52.15, lon: 5.12, code: 'FLNQ', developing: false, rangeName: 'Lanternquay Canals', people: [['Noor', 'Quay Host', 'duplex', 'The canal rowhouses are fictional.'], ['Pim', 'Bike Steward', 'ev', 'The bike plaza is simulated.'], ['Esme', 'Kitchen Cook', 'restaurant', 'Sample meals use virtual credits.'], ['Joris', 'Bridge Steward', 'bridge', 'The bike bridge is an illustrated span.']] },
  { id: 'bellstone-ridge', name: 'Bellstone Ridge', kind: 'Town', biome: 'Mountain', theme: 'Eco/Tech', country: 'Switzerland', atlasName: 'Switzerland', continent: 'Europe', architecture: 'Alpine chalet', description: 'Fictional alpine solar village with chalet homes, a ridge trail, and a warm lodge kitchen.', lat: 46.62, lon: 7.98, code: 'FBLR', developing: false, rangeName: 'Bellstone Ridge', people: [['Lea', 'Chalet Host', 'cottage', 'The alpine chalets are fictional.'], ['Nico', 'Solar Steward', 'solar', 'The sample arrays are a local drawing.'], ['Mira', 'Lodge Cook', 'restaurant', 'Trail meals here are simulated.'], ['Jan', 'Trail Guide', 'trail', 'The ridge trail is illustrative.']] },
  { id: 'hillolive', name: 'Hillolive', kind: 'Town', biome: 'Mountain', theme: 'Dining & Parks', country: 'Greece', atlasName: 'Greece', continent: 'Europe', architecture: 'Courtyard home', description: 'Fictional stone-courtyard hillside town with olive terraces, a hillside kitchen, and a courtyard park.', lat: 37.55, lon: 22.35, code: 'FHOL', developing: false, rangeName: 'Hillolive Terraces', people: [['Eleni', 'Courtyard Host', 'courtyard', 'The stone courtyards are a fictional drawing.'], ['Nikos', 'Kitchen Cook', 'restaurant', 'Sample hillside plates use virtual credits.'], ['Sofia', 'Park Keeper', 'park', 'The terrace park is local.'], ['Petros', 'Safety Desk', 'station', 'The community safety desk is simulated.']] },
  { id: 'savanna-loom', name: 'Savanna Loom', kind: 'Town', biome: 'High-Desert Solar', theme: 'Eco/Tech', country: 'Kenya', atlasName: 'Kenya', continent: 'Africa', architecture: 'Modern solar apartment', description: 'Fictional solar microgrid and market town with shared apartments, a clinic, and a savanna park.', lat: -0.42, lon: 36.95, code: 'FSVL', developing: true, rangeName: 'Savanna Loom Flats', people: [['Amina', 'Microgrid Host', 'solar', 'The solar microgrid is a fictional sample.'], ['Juma', 'Market Cook', 'market', 'The market kitchen is simulated.'], ['Wanjiku', 'Clinic Host', 'clinic', 'The sample clinic is not a real medical service.'], ['Kito', 'School Guide', 'school', 'The learning center is fictional.']] },
  { id: 'harborreed', name: 'Harborreed', kind: 'Town', biome: 'Coastal', theme: 'Balanced', country: 'Ghana', atlasName: 'Ghana', continent: 'Africa', architecture: 'Coastal stilt / terrace home', description: 'Fictional coastal craft and clinic town with terrace homes, a reed harbor, and a shore park.', lat: 5.35, lon: -0.55, code: 'FHBR', developing: true, rangeName: 'Harborreed Shore', people: [['Ama', 'Craft Host', 'market', 'The craft market is fictional.'], ['Kojo', 'Clinic Host', 'clinic', 'The sample clinic is not a real medical service.'], ['Efua', 'Shore Cook', 'restaurant', 'Sample shore meals use virtual credits.'], ['Yaw', 'Park Keeper', 'park', 'The shore park is a local drawing.']] },
  { id: 'cedarwind-oasis', name: 'Cedarwind Oasis', kind: 'Town', biome: 'High-Desert Solar', theme: 'Balanced', country: 'Morocco', atlasName: 'Morocco', continent: 'Africa', architecture: 'Mud-brick / rammed-earth eco-home', description: 'Fictional courtyard earth-brick town with shaded homes, a clean-water court, and a market lane.', lat: 31.4, lon: -6.8, code: 'FCDO', developing: true, rangeName: 'Cedarwind Oasis', people: [['Samira', 'Courtyard Host', 'ecohome', 'The earth-brick homes are a fictional drawing.'], ['Youssef', 'Water Steward', 'pump', 'Clean-water notes here are simulated.'], ['Nadia', 'Market Cook', 'market', 'The oasis market is fictional.'], ['Omar', 'Safety Desk', 'station', 'The community safety desk is simulated.']] },
  { id: 'bamboo-terrace', name: 'Bamboo Terrace', kind: 'Town', biome: 'River', theme: 'Dining & Parks', country: 'Japan', atlasName: 'Japan', continent: 'Asia', architecture: 'Bamboo garden cottage', description: 'Fictional garden-bridge and tea-house town with bamboo cottages, a garden bridge, and a quiet park.', lat: 35.05, lon: 135.75, code: 'FBTX', developing: false, rangeName: 'Bamboo Terrace Gardens', people: [['Hana', 'Garden Host', 'cottage', 'The bamboo cottages are fictional.'], ['Ren', 'Tea Cook', 'restaurant', 'The tea-house is a simulated kitchen.'], ['Aoi', 'Bridge Steward', 'footbridge', 'The garden bridge is illustrated.'], ['Sora', 'Park Keeper', 'park', 'The garden park is local.']] },
  { id: 'kiteharbor', name: 'Kiteharbor', kind: 'City', biome: 'Coastal', theme: 'Transit Hub', country: 'Vietnam', atlasName: 'Vietnam', continent: 'Asia', architecture: 'Modern solar apartment', description: 'Fictional waterfront transit and solar tower city with apartments, a harbor kitchen, and a kite park.', lat: 16.05, lon: 108.22, code: 'FKTH', developing: false, rangeName: 'Kiteharbor Waterfront', people: [['Linh', 'Harbor Host', 'apartment', 'The solar apartments are fictional.'], ['Minh', 'Transit Steward', 'ev', 'The waterfront shuttle is simulated.'], ['An', 'Kitchen Cook', 'restaurant', 'Sample harbor plates use virtual credits.'], ['Hoa', 'Park Keeper', 'park', 'The kite park is a local drawing.']] },
  { id: 'saffron-steps', name: 'Saffron Steps', kind: 'Town', biome: 'Valley', theme: 'Balanced', country: 'India', atlasName: 'India', continent: 'Asia', architecture: 'Courtyard home', description: 'Fictional courtyard market and school town with stepped lanes, a learning center, and a shared kitchen.', lat: 22.7, lon: 77.4, code: 'FSFS', developing: true, rangeName: 'Saffron Steps', people: [['Meera', 'Courtyard Host', 'courtyard', 'The courtyard homes are fictional.'], ['Arun', 'School Guide', 'school', 'The learning center is a sample stop.'], ['Priya', 'Market Cook', 'market', 'The market kitchen is simulated.'], ['Dev', 'Safety Desk', 'station', 'The community safety desk is simulated.']] },
  { id: 'reefglass-bend', name: 'Reefglass Bend', kind: 'Town', biome: 'Coastal', theme: 'Dog-Friendly', country: 'Australia', atlasName: 'Australia', continent: 'Oceania', architecture: 'Coastal stilt / terrace home', description: 'Fictional reef-safe coastal park and boardwalk town with terrace homes and a shore dog run.', lat: -27.4, lon: 153.15, code: 'FRGB', developing: false, rangeName: 'Reefglass Bend Shore', people: [['Talia', 'Boardwalk Host', 'cottage', 'The terrace homes are fictional.'], ['Ned', 'Reef Guide', 'park', 'The reef-safe park is illustrative.'], ['Pia', 'Kitchen Cook', 'restaurant', 'Sample boardwalk meals use virtual credits.'], ['Owen', 'Dog Run Host', 'dogpark', 'The shore dog run is fictional.']] },
  { id: 'mossfjord', name: 'Mossfjord', kind: 'Town', biome: 'Mountain', theme: 'Eco/Tech', country: 'New Zealand', atlasName: 'New Zealand', continent: 'Oceania', architecture: 'Alpine chalet', description: 'Fictional fjord-trail and hydro town with chalets, a trail bridge, and a warm lodge kitchen.', lat: -45.05, lon: 168.65, code: 'FMZQ', developing: false, rangeName: 'Mossfjord Trail', people: [['Isla', 'Fjord Host', 'cottage', 'The fjord chalets are fictional.'], ['Tane', 'Hydro Steward', 'pump', 'The sample hydro notes are simulated.'], ['Moana', 'Lodge Cook', 'restaurant', 'Trail meals here are fictional.'], ['Ari', 'Trail Guide', 'trail', 'The fjord trail is illustrative.']] },
  { id: 'southglass-outpost', name: 'Southglass Outpost', kind: 'Village', biome: 'Mountain', theme: 'Eco/Tech', country: 'Antarctica', atlasName: 'Antarctica', continent: 'Antarctica', architecture: 'Modern solar apartment', description: 'Tiny fictional climate and astrobiology research outpost with warm living pods and a greenhouse. Not a real agency base.', lat: -75.2, lon: 18.4, code: 'FSGO', developing: false, rangeName: 'Southglass Ice Shelf', people: [['Vera', 'Pod Host', 'apartment', 'The warm living pods are fictional.'], ['Quin', 'Greenhouse Steward', 'greenhouse', 'The sample greenhouse is a local drawing.'], ['Solen', 'Climate Note', 'library', 'Climate notes here are educational.'], ['Ash', 'Safety Desk', 'station', 'The community safety desk is simulated.']] },
]

const STYLE_TILE: Record<HomeStyle, HouseTile> = {
  'Courtyard home': 'courtyard',
  'Coastal stilt / terrace home': 'cottage',
  'Mud-brick / rammed-earth eco-home': 'ecohome',
  'Alpine chalet': 'cottage',
  'Tiled rowhouse': 'duplex',
  'Modern solar apartment': 'apartment',
  'Bamboo garden cottage': 'cottage',
}

export function styleTile(style: string): HouseTile {
  return STYLE_TILE[style as HomeStyle] ?? 'cottage'
}

export function isGlobalSettlement(item: Pick<Settlement, 'scope' | 'country'> | undefined): boolean {
  return item?.scope === 'global' || Boolean(item?.country && item.country !== HOME_REGION)
}

export function settlementMatchesFilter(item: Settlement, filter: string): boolean {
  if (filter === 'Home Region (Brightvane)' || !filter) return !isGlobalSettlement(item)
  if (filter === 'All Continents') return true
  if (filter === 'Low-Income / Developing Regions') return item.developing === true
  if (filter === 'Fictional Developing') return item.continent === 'Fictional'
  if (filter === 'Custom Built') return item.custom === true
  return item.continent === filter
}

function biomeCells(biome: SettlementBiome, style: HouseTile): [number, number, TileId][] {
  const cells: [number, number, TileId][] = [
    [2, 2, style], [2, 4, style], [2, 6, 'lane'], [3, 2, 'lane'], [3, 4, 'street'], [3, 6, 'hall'],
    [4, 2, 'market'], [4, 4, 'street'], [4, 6, 'restaurant'], [4, 8, 'clinic'],
    [5, 2, 'park'], [5, 4, 'street'], [5, 6, 'school'], [5, 8, 'station'],
    [6, 2, 'dogpark'], [6, 4, 'lane'], [6, 6, style], [7, 4, 'road'],
    [0, 12, 'terminal'], [0, 13, 'runway'], [0, 14, 'hangar'],
  ]
  if (biome === 'Coastal') cells.push([9, 3, 'water'], [9, 4, 'water'], [9, 5, 'water'], [8, 4, 'road'], [8, 5, 'bridge'], [10, 4, 'water'])
  else if (biome === 'Mountain') cells.push([0, 2, 'mountain'], [0, 3, 'foothill'], [1, 3, 'trail'], [1, 4, 'overlook'], [1, 5, 'kiosk'], [8, 5, 'footbridge'], [9, 5, 'creek'])
  else if (biome === 'River') cells.push([8, 8, 'creek'], [9, 8, 'creek'], [7, 8, 'footbridge'], [10, 8, 'water'], [1, 8, 'trees'])
  else if (biome === 'High-Desert Solar') cells.push([0, 2, 'solar'], [0, 3, 'solar'], [1, 8, 'pump'], [8, 6, 'greenhouse'], [8, 5, 'footbridge'], [9, 5, 'creek'])
  else if (biome === 'Desert Oasis') cells.push([0, 2, 'solar'], [1, 8, 'pump'], [8, 5, 'water'], [8, 6, 'water'], [9, 5, 'trees'], [7, 5, 'footbridge'])
  else cells.push([1, 8, 'garden'], [8, 6, 'greenhouse'], [8, 5, 'footbridge'], [9, 5, 'creek'])
  return cells
}

function occupyHomes(settlement: Settlement): Settlement {
  const houses = syncHouses(settlement.tiles, settlement.houses)
  const residents = settlement.residents
  houses.forEach((house, index) => {
    const resident = residents[index]
    if (!resident) return
    houses[index] = { ...house, residentIds: [resident.id], householdId: settlement.households[0]?.id ?? '' }
  })
  return { ...settlement, houses }
}

function buildGlobalSettlement(spec: GlobalSpec): Settlement {
  const tiles = blankSettlementTiles()
  stampSettlementTiles(tiles, biomeCells(spec.biome, styleTile(spec.architecture)))
  const residents = residentsFor(spec.id, spec.people)
  const settlement = finishSettlement({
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
    greeting: `Welcome to fictional ${spec.name}. ${GLOBAL_PIN_LABEL}.`,
    rangeName: spec.rangeName,
    tiles,
    residents,
    pets: [{ id: `${spec.id}-pet`, name: spec.id === 'southglass-outpost' ? 'Lumen' : 'Pip', species: spec.id === 'southglass-outpost' ? 'Mini Robot Pup' : 'Dog' }],
    households: householdsFor(spec.id, residents),
    neighborhoods: [
      { id: `${spec.id}-homes`, name: `${spec.name} Homes`, row0: 0, col0: 0, row1: 5, col1: 7 },
      { id: `${spec.id}-commons`, name: `${spec.name} Commons`, row0: 6, col0: 0, row1: 11, col1: 15 },
    ],
    scope: 'global',
    country: spec.country,
    atlasName: spec.atlasName,
    continent: spec.continent,
    architecture: spec.architecture,
    livability: spec.developing ? 58 : 72,
    developing: spec.developing,
  })
  return occupyHomes({
    ...settlement,
    restaurants: settlement.restaurants.map((item, index) => ({ ...item, name: index === 0 ? `${spec.name} Kitchen` : item.name })),
    parks: settlement.parks.map((item, index) => ({ ...item, name: index === 0 ? `${spec.name} Park` : item.name })),
    dogParks: settlement.dogParks.map((item, index) => ({ ...item, name: index === 0 ? `${spec.name} Dog Run` : item.name })),
  })
}

export function starterGlobalSettlements(): Settlement[] {
  return GLOBAL_STARTERS.map((spec) => buildGlobalSettlement(spec))
}

export function ensureGlobalSettlements<T extends GlobalWorld>(world: T): T {
  const existing = Array.isArray(world.settlements) ? world.settlements : []
  const settlements = [...existing]
  if (world.globalReady !== true) {
    for (const spec of GLOBAL_STARTERS) {
      if (!settlements.some((item) => item.id === spec.id) && settlements.length < MAX_SETTLEMENTS) settlements.push(buildGlobalSettlement(spec))
    }
  }
  return {
    ...world,
    settlements: settlements.slice(0, MAX_SETTLEMENTS),
    globalReady: true,
    travelStamps: Array.isArray(world.travelStamps) ? world.travelStamps.slice(0, 80) : [],
    relocations: Array.isArray(world.relocations) ? world.relocations.slice(0, 40) : [],
    worldMapFilter: WORLD_FILTERS.includes(world.worldMapFilter as WorldFilter) ? world.worldMapFilter : 'Home Region (Brightvane)',
    showInternationalFlights: world.showInternationalFlights !== false,
  }
}

export function ensureInternationalAir<T extends GlobalWorld>(world: T): T {
  const airports = world.airports.map((airport) => {
    const spec = GLOBAL_STARTERS.find((item) => item.id === airport.settlementId)
    if (!spec) return airport
    return { ...airport, code: spec.code, name: `${spec.name} Regional Airport`, kind: 'Regional airport' }
  })
  const codeByOld = new Map(world.airports.map((airport, index) => [airport.code, airports[index]?.code ?? airport.code]))
  const fleet = world.fleet.some((item) => item.id === WIDEBODY_ID) ? world.fleet : [...world.fleet, WIDEBODY].slice(0, 12)
  const flights = world.flights.map((flight) => ({ ...flight, from: codeByOld.get(flight.from) ?? flight.from, to: codeByOld.get(flight.to) ?? flight.to }))
  const home = airports.find((item) => item.settlementId === HOME_SETTLEMENT_ID) ?? airports.find((item) => item.settlementId === 'quarryfen')
  if (home) {
    for (const settlement of world.settlements) {
      if (!isGlobalSettlement(settlement)) continue
      const airport = airports.find((item) => item.settlementId === settlement.id)
      if (!airport) continue
      if (flights.some((flight) => (flight.from === home.code && flight.to === airport.code) || (flight.from === airport.code && flight.to === home.code))) continue
      if (flights.length >= 64) break
      const km = haversineKm(18.4, -33.2, settlement.lat, settlement.lon)
      flights.push({
        id: `intl-${settlement.id}`,
        carrier: 'Brightvane Air',
        planeId: WIDEBODY_ID,
        from: home.code,
        to: airport.code,
        minutes: Math.max(90, Math.round(km / 12)),
        seats: WIDEBODY.seats,
        fare: 18,
        status: 'On Time',
        crew: ['Pilot', 'Flight Attendant', 'Ground Crew', 'Mechanic'],
      })
    }
  }
  return { ...world, airports, fleet, flights: flights.slice(0, 64) }
}

function countryCard(country: string) {
  return COUNTRY_CARDS.find((item) => item.name === country || item.atlasName === country)
}

export function createGlobalSettlement(world: GlobalWorld, input: { name: string; kind: SettlementKind; biome: SettlementBiome; theme: SettlementTheme; country: string; architecture: HomeStyle; airstrip: boolean; starterPack: boolean; connectTo: string }): { world?: GlobalWorld; error?: string } {
  const problem = settlementNameProblem(input.name, world.settlements.map((item) => item.name))
  if (problem) return { error: problem }
  if (world.settlements.length >= MAX_SETTLEMENTS) return { error: 'The fictional world already has the maximum number of settlements.' }
  const card = countryCard(input.country)
  if (!card) return { error: 'Choose a country from the study list for this fictional settlement.' }
  const id = `global-${world.settlements.length + 1}-${Date.now().toString(36)}`
  const tiles = blankSettlementTiles()
  const style = styleTile(input.architecture)
  if (input.starterPack) stampSettlementTiles(tiles, biomeCells(input.biome, style))
  else stampSettlementTiles(tiles, [[2, 2, style], [3, 2, 'lane'], [3, 4, 'hall'], [4, 4, 'station'], [5, 2, 'park'], [5, 4, 'restaurant'], [6, 2, 'dogpark'], [7, 4, 'footbridge'], [8, 4, 'creek']])
  if (input.airstrip) stampSettlementTiles(tiles, [[0, 12, 'terminal'], [0, 13, 'runway'], [0, 14, 'hangar']])
  const residents = residentsFor(id, [['Lumenor', 'Town Host', 'hall', 'This custom settlement is a local simulation.'], ['Pella', 'Park Keeper', 'park', 'The sample park is ready.'], ['Oren', 'Kitchen Cook', 'restaurant', 'Sample meals use virtual credits.']])
  const developing = card.income === 'Lower-Middle' || card.income === 'Low'
  const settlement = occupyHomes(finishSettlement({
    id,
    name: input.name.trim(),
    kind: input.kind,
    biome: input.biome,
    theme: input.theme,
    description: `Fictional ${input.kind.toLowerCase()} in a study link to ${card.name}. ${input.architecture}. ${GLOBAL_PIN_LABEL}.`,
    lat: card.lat,
    lon: card.lon,
    home: false,
    custom: true,
    greeting: `Welcome to fictional ${input.name.trim()}. ${GLOBAL_PIN_LABEL}.`,
    rangeName: `${input.name.trim()} Backdrop`,
    tiles,
    residents,
    pets: [{ id: `${id}-pet`, name: 'Pip', species: 'Dog' }],
    households: householdsFor(id, residents),
    neighborhoods: [{ id: `${id}-hood`, name: `${input.name.trim()} Commons`, row0: 0, col0: 0, row1: 11, col1: 15 }],
    scope: 'global',
    country: card.name,
    atlasName: card.atlasName,
    continent: card.continent,
    architecture: input.architecture,
    livability: developing ? 56 : 70,
    developing,
  }))
  const synced = syncActiveSettlement(world as GlobalWorld & Parameters<typeof syncActiveSettlement>[0])
  return { world: { ...synced, settlements: [...synced.settlements, settlement] } }
}

export function addHomeInSettlement<T extends GlobalWorld>(world: T, settlementId: string, styleName: HomeStyle): { world?: T; error?: string } {
  const synced = syncActiveSettlement(world as T & Parameters<typeof syncActiveSettlement>[0]) as T
  const target = synced.settlements.find((item) => item.id === settlementId)
  if (!target) return { error: 'Choose a fictional settlement for the new home.' }
  const tile = styleTile(styleName)
  let placed: [number, number] | null = null
  const tiles = target.tiles.map((row) => [...row])
  for (let row = 0; row < WORLD_ROWS && !placed; row += 1) {
    for (let col = 0; col < WORLD_COLS && !placed; col += 1) {
      if (tiles[row][col] === 'empty') {
        tiles[row][col] = tile
        placed = [row, col]
      }
    }
  }
  if (!placed) return { error: 'That fictional settlement has no open tile for another home.' }
  const houses = syncHouses(tiles, target.houses)
  const settlements = synced.settlements.map((item) => item.id === settlementId ? { ...item, tiles, houses, architecture: styleName } : item)
  const active = synced.activeSettlementId === settlementId
  return { world: { ...synced, settlements, tiles: active ? tiles : synced.tiles, houses: active ? houses : synced.houses } }
}

export function settlementsInCountry(world: GlobalWorld, country: string): Settlement[] {
  const card = countryCard(country)
  return world.settlements.filter((item) => item.country === country || item.atlasName === country || (card && (item.country === card.name || item.atlasName === card.atlasName)))
}

export function moveCitizenToSettlement<T extends GlobalWorld>(world: T, citizenId: string, settlementId: string): { world?: T; error?: string; note?: string } {
  const synced = syncActiveSettlement(world as T & Parameters<typeof syncActiveSettlement>[0]) as T
  const dest = synced.settlements.find((item) => item.id === settlementId)
  const citizen = synced.settlements.flatMap((item) => item.residents).find((item) => item.id === citizenId) ?? synced.residents.find((item) => item.id === citizenId)
  if (!dest || !citizen) return { error: 'Choose a fictional citizen and a home settlement.' }
  if (dest.residents.length >= 24 && !dest.residents.some((item) => item.id === citizenId)) return { error: 'That fictional settlement already has the maximum sample residents.' }
  const origin = synced.settlements.find((item) => item.residents.some((resident) => resident.id === citizenId))
  const moved = { ...citizen, activity: `Living in ${dest.name}`, why: `Why: A fictional move to ${dest.name} updated the sample home.` }
  const settlements = synced.settlements.map((item) => {
    if (item.id === dest.id) {
      const residents = item.residents.some((resident) => resident.id === citizenId) ? item.residents.map((resident) => resident.id === citizenId ? moved : resident) : [...item.residents, moved]
      const houses = item.houses.map((house, index) => index === 0 ? { ...house, residentIds: [...new Set([...house.residentIds, citizenId])].slice(0, 6) } : house)
      return { ...item, residents, houses }
    }
    if (origin && item.id === origin.id && origin.id !== dest.id) {
      return { ...item, residents: item.residents.map((resident) => resident.id === citizenId ? moved : resident) }
    }
    return item
  })
  const relocation: Relocation = {
    id: `move-${Date.now().toString(36)}`,
    citizenId,
    citizenName: citizen.name,
    from: origin?.id ?? synced.activeSettlementId,
    to: dest.id,
    country: dest.country || HOME_REGION,
    homeName: dest.houses[0]?.name ?? `${dest.name} home`,
    at: Date.now(),
  }
  const active = settlements.find((item) => item.id === synced.activeSettlementId)
  return {
    world: {
      ...synced,
      settlements,
      residents: active?.residents ?? synced.residents,
      houses: active?.houses ?? synced.houses,
      relocations: [...(synced.relocations ?? []), relocation].slice(-40),
    },
    note: `Moved fictional citizen ${citizen.name} to a home in ${dest.name}${dest.country ? `, ${dest.country}` : ''}. Local simulation only.`,
  }
}

export function shareAidKit<T extends GlobalWorld>(world: T, settlementId: string, kit: AidKit): { world?: T; error?: string; note?: string } {
  const target = world.settlements.find((item) => item.id === settlementId)
  if (!target || !isGlobalSettlement(target)) return { error: 'Choose a fictional town in another country.' }
  if (!target.developing) return { error: 'Aid kits are offered to fictional lower-income and developing towns.' }
  const credits = world.economy.regionalCredits ?? 80
  if (credits < 6) return { error: 'Not enough virtual regional credits for that sample kit.' }
  const livability = Math.min(100, (target.livability ?? 58) + 4)
  const settlements = world.settlements.map((item) => item.id === settlementId ? { ...item, livability } : item)
  return {
    world: { ...world, settlements, economy: { ...world.economy, regionalCredits: credits - 6 } },
    note: `Shared a fictional ${kit} with ${target.name}. Livability ${livability}. Virtual credits only. Not a real donation.`,
  }
}

export function stampsForLanding<T extends GlobalWorld>(world: T): T {
  const stamps = [...(world.travelStamps ?? [])]
  for (const trip of world.trips) {
    if (trip.status !== 'Visiting') continue
    const dest = world.settlements.find((item) => item.id === trip.to)
    if (!dest || !isGlobalSettlement(dest)) continue
    for (let index = 0; index < trip.citizenIds.length; index += 1) {
      const citizenId = trip.citizenIds[index]
      if (stamps.some((stamp) => stamp.citizenId === citizenId && stamp.settlementId === dest.id && stamp.note.includes(trip.id))) continue
      stamps.push({
        id: `stamp-${trip.id}-${citizenId}`,
        citizenId,
        citizenName: trip.citizenNames[index] ?? citizenId,
        settlementId: dest.id,
        settlementName: dest.name,
        country: dest.country || '',
        at: Date.now(),
        note: `Virtual Travel Stamp for fictional ${dest.name}. Game badge only, not a passport. Trip ${trip.id}. Language note: a greeting practice linked to Language Forge and Values & Traditions.`,
      })
    }
  }
  return { ...world, travelStamps: stamps.slice(-80) }
}

export function stampProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A travel stamp is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.citizenName !== 'string' || item.citizenName.length > 32) return 'A travel stamp is not valid.'
  if (typeof item.settlementName !== 'string' || item.settlementName.length > 40) return 'A travel stamp is not valid.'
  if (typeof item.note !== 'string' || item.note.length > 280) return 'A travel stamp note is not valid.'
  return ''
}

export function relocationProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A relocation is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.citizenId !== 'string' || typeof item.to !== 'string') return 'A relocation is not valid.'
  return ''
}

export function isHomeStyle(value: string): value is HomeStyle {
  return (HOME_STYLES as readonly string[]).includes(value)
}

export function houseStyles(): readonly HouseTile[] {
  return HOUSE_TILES
}

export function tileIsHome(tile: TileId): boolean {
  return isHouseTile(tile)
}

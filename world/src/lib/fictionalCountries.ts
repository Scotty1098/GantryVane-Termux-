import { findPii } from './pii'
import { chargeWithTax, type TaxWorld } from './worldTax'
import { FICTIONAL_AIRPORT_CODES, MAX_AIRPORTS, MAX_FLIGHTS, WIDEBODY_ID, type Airport, type Flight, type Plane } from './air'
import { haversineKm } from './gps'
import { HOUSE_CAPACITY } from './houses'
import {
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
} from './settlements'
import { syncBridges } from './landscape'
import { syncHouses } from './houses'
import { syncDogParks, syncParks, syncRestaurants, syncRoads } from './townLife'
import type { TileId } from './world'

export const FICTIONAL_COUNTRY_BADGE = 'Fictional Developing Country — Simulated'
export const SIM_CREDIT_NOTE = 'All credits, aid, and countries here are simulated only — no real money or donations.'
export const INCOME_TIERS = ['Low-Income', 'Developing', 'Middle-Income', 'High-Income'] as const
export type IncomeTier = (typeof INCOME_TIERS)[number]
export const METER_KEYS = ['water', 'power', 'clinic', 'school', 'roads', 'food', 'jobs'] as const
export type MeterKey = (typeof METER_KEYS)[number]
export const METER_LABELS: Record<MeterKey, string> = {
  water: 'Clean Water Access',
  power: 'Electricity / Solar Coverage',
  clinic: 'Clinic & Health Access',
  school: 'School & Library Access',
  roads: 'All-Weather Roads & Bridges',
  food: 'Food Security & Harvests',
  jobs: 'Local Jobs Filled',
}
export const UPGRADE_ACTIONS = [
  { id: 'water', label: 'Build Clean-Water Filtration Station', meter: 'water' as MeterKey, cost: 8 },
  { id: 'solar', label: 'Install Solar Microgrid', meter: 'power' as MeterKey, cost: 8 },
  { id: 'clinic', label: 'Upgrade Clinic & Supply Kits', meter: 'clinic' as MeterKey, cost: 8 },
  { id: 'school', label: 'Expand School & Library', meter: 'school' as MeterKey, cost: 8 },
  { id: 'roads', label: 'Pave Road & Build Steel Arch Bridge', meter: 'roads' as MeterKey, cost: 8 },
  { id: 'flight', label: 'Send Virtual Supply Flight', meter: 'food' as MeterKey, cost: 6 },
  { id: 'training', label: 'Launch Local Job Training', meter: 'jobs' as MeterKey, cost: 6 },
] as const
export type UpgradeId = (typeof UPGRADE_ACTIONS)[number]['id']

export type DevelopmentMeters = Record<MeterKey, number>

export type FictionalCountry = {
  id: string
  name: string
  regionNote: string
  incomeTier: IncomeTier
  settlementIds: string[]
  meters: DevelopmentMeters
  developmentIndex: number
  upgrades: string[]
}

export type CountryWorld = {
  settlements: Settlement[]
  activeSettlementId: string
  tiles: TileId[][]
  houses: Settlement['houses']
  residents: Settlement['residents']
  restaurants: Settlement['restaurants']
  parks: Settlement['parks']
  dogParks: Settlement['dogParks']
  roads: Settlement['roads']
  bridges: Settlement['bridges']
  airports: Airport[]
  fleet: Plane[]
  flights: Flight[]
  economy: { regionalCredits?: number }
  stewardship: { water: number; food: number; harmony: number }
  developingReady?: boolean
  fictionalCountries?: FictionalCountry[]
  careerOpenings?: { id: string; settlementId: string; status: string; title: string; category: string; remote: boolean; wage: number; skill: string; custom: boolean; country: string; continent: string }[]
}

type TownSpec = {
  id: string
  name: string
  kind: SettlementKind
  biome: SettlementBiome
  lat: number
  lon: number
  code: (typeof FICTIONAL_AIRPORT_CODES)[number]
  style: TileId
  people: [string, string, TileId, string][]
}

type CountrySpec = {
  id: string
  name: string
  regionNote: string
  incomeTier: IncomeTier
  meters: DevelopmentMeters
  towns: TownSpec[]
}

const STARTERS: CountrySpec[] = [
  {
    id: 'tamarind-republic',
    name: 'Tamarind Republic',
    regionNote: 'Tropical coastal and river farming region. Fictional, and separate from every real country.',
    incomeTier: 'Developing',
    meters: { water: 46, power: 38, clinic: 42, school: 44, roads: 34, food: 52, jobs: 28 },
    towns: [
      { id: 'reefmarket', name: 'Reefmarket', kind: 'Town', biome: 'Coastal', lat: 12.6, lon: -41.4, code: 'FRMK', style: 'cottage', people: [['Sela', 'Market Host', 'market', 'The open-air craft market is a fictional gathering place.'], ['Tavi', 'Well Steward', 'pump', 'The community well is a sample clean-water stop.'], ['Nima', 'Clinic Host', 'clinic', 'The small clinic is educational only. For real emergencies, call 911.'], ['Oren', 'School Guide', 'school', 'The schoolhouse keeps sample lessons.']] },
      { id: 'palmbend', name: 'Palmbend', kind: 'Village', biome: 'River', lat: 12.1, lon: -40.7, code: 'FPLB', style: 'courtyard', people: [['Lira', 'River Host', 'courtyard', 'The courtyard homes are a fictional drawing.'], ['Pim', 'Harvest Helper', 'garden', 'The river gardens are simulated.'], ['Ada', 'Footbridge Keeper', 'footbridge', 'The timber footbridge is illustrative.'], ['Koel', 'Well Steward', 'pump', 'The village well is a sample stop.']] },
    ],
  },
  {
    id: 'kora-plateau',
    name: 'Kora Plateau',
    regionNote: 'Highland agricultural and valley region. Fictional, and separate from every real country.',
    incomeTier: 'Low-Income',
    meters: { water: 36, power: 30, clinic: 34, school: 38, roads: 28, food: 46, jobs: 22 },
    towns: [
      { id: 'redrock-wells', name: 'Redrock Wells', kind: 'Town', biome: 'High-Desert Solar', lat: 22.4, lon: -44.8, code: 'FRRW', style: 'ecohome', people: [['Mara', 'Market Host', 'market', 'The highland market is fictional and welcoming.'], ['Jori', 'Well Steward', 'pump', 'The community wells are sample stops.'], ['Suri', 'Clinic Host', 'clinic', 'The clinic note is educational only.'], ['Ben', 'Trail Guide', 'trail', 'The valley trail is a local drawing.']] },
      { id: 'sungrain-terrace', name: 'Sungrain Terrace', kind: 'Village', biome: 'Mountain', lat: 22.9, lon: -44.1, code: 'FSGT', style: 'ecohome', people: [['Hana', 'Terrace Host', 'ecohome', 'The hillside homes are fictional.'], ['Lio', 'Grower', 'orchard', 'The terrace harvest is simulated.'], ['Nia', 'School Guide', 'school', 'The schoolhouse keeps sample lessons.'], ['Remy', 'Well Steward', 'pump', 'The village well is a sample stop.']] },
    ],
  },
  {
    id: 'mirella-delta',
    name: 'Mirella Delta',
    regionNote: 'Delta islands and wetland trade region. Fictional, and separate from every real country.',
    incomeTier: 'Developing',
    meters: { water: 42, power: 36, clinic: 40, school: 41, roads: 32, food: 50, jobs: 26 },
    towns: [
      { id: 'reedbridge', name: 'Reedbridge', kind: 'Town', biome: 'River', lat: 9.8, lon: -36.4, code: 'FRDB', style: 'cottage', people: [['Ivo', 'Crossing Host', 'footbridge', 'The river crossing is a fictional drawing.'], ['Sia', 'Market Host', 'market', 'The wetland market is simulated.'], ['Quin', 'Clinic Host', 'clinic', 'The clinic note is educational only.'], ['Pia', 'School Guide', 'school', 'The schoolhouse keeps sample lessons.']] },
      { id: 'clayshore', name: 'Clayshore', kind: 'Village', biome: 'Coastal', lat: 9.2, lon: -35.8, code: 'FCLY', style: 'ecohome', people: [['Noa', 'Shore Host', 'ecohome', 'The mud-brick homes are fictional.'], ['Ari', 'Well Steward', 'pump', 'The community well is a sample stop.'], ['Tess', 'Garden Helper', 'garden', 'The shore garden is simulated.'], ['Bo', 'Solar Learner', 'solar', 'The sample solar note is a local drawing.']] },
    ],
  },
  {
    id: 'sunder-steppe',
    name: 'Sunder Steppe',
    regionNote: 'Arid plateau and wind and solar frontier. Fictional, and separate from every real country.',
    incomeTier: 'Low-Income',
    meters: { water: 32, power: 34, clinic: 30, school: 33, roads: 26, food: 40, jobs: 20 },
    towns: [
      { id: 'wellspring-crossing', name: 'Wellspring Crossing', kind: 'Town', biome: 'High-Desert Solar', lat: 25.1, lon: -28.2, code: 'FWSC', style: 'courtyard', people: [['Rafi', 'Oasis Host', 'courtyard', 'The oasis courtyard is fictional.'], ['Mina', 'Well Steward', 'pump', 'The community well is a sample stop.'], ['Sol', 'Market Host', 'market', 'The crossing market is simulated.'], ['Eli', 'Clinic Host', 'clinic', 'The clinic note is educational only.']] },
      { id: 'mesa-lantern', name: 'Mesa Lantern', kind: 'Village', biome: 'High-Desert Solar', lat: 25.6, lon: -27.5, code: 'FQMB', style: 'ecohome', people: [['Willa', 'Pasture Host', 'ecohome', 'The pastoral homes are fictional.'], ['Tom', 'Well Steward', 'pump', 'The village well is a sample stop.'], ['Una', 'School Guide', 'school', 'The schoolhouse keeps sample lessons.'], ['Vic', 'Trail Guide', 'trail', 'The mesa trail is illustrative.']] },
    ],
  },
]

export function developmentIndex(meters: DevelopmentMeters): number {
  const total = METER_KEYS.reduce((sum, key) => sum + meters[key], 0)
  return Math.round(total / METER_KEYS.length)
}

function clampMeter(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)))
}

function starterMeters(tier: IncomeTier): DevelopmentMeters {
  const base = tier === 'Low-Income' ? 32 : tier === 'Developing' ? 44 : tier === 'Middle-Income' ? 62 : 78
  return { water: base, power: base - 4, clinic: base - 2, school: base, roads: base - 6, food: base + 4, jobs: base - 8 }
}

function earlyTiles(style: TileId, biome: SettlementBiome): TileId[][] {
  const tiles = blankSettlementTiles()
  const home = style === 'courtyard' || style === 'ecohome' || style === 'cottage' ? style : 'cottage'
  stampSettlementTiles(tiles, [
    [2, 2, home], [2, 4, home], [2, 6, 'lane'], [3, 2, 'lane'], [3, 4, 'lane'], [3, 6, 'hall'],
    [4, 2, 'market'], [4, 4, 'lane'], [4, 6, 'clinic'], [5, 2, 'school'], [5, 4, 'lane'], [5, 6, 'pump'],
    [6, 2, home], [6, 4, 'lane'], [6, 6, 'garden'], [7, 4, 'footbridge'], [8, 4, 'creek'],
    [0, 12, 'terminal'], [0, 13, 'runway'], [0, 14, 'hangar'],
  ])
  if (biome === 'Coastal') stampSettlementTiles(tiles, [[9, 3, 'water'], [9, 4, 'water'], [9, 5, 'water']])
  if (biome === 'Mountain') stampSettlementTiles(tiles, [[1, 3, 'trail'], [1, 4, 'overlook']])
  if (biome === 'High-Desert Solar') stampSettlementTiles(tiles, [[1, 8, 'orchard']])
  if (biome === 'Desert Oasis') stampSettlementTiles(tiles, [[1, 8, 'pump'], [8, 5, 'water'], [9, 5, 'trees']])
  return tiles
}

function buildTown(country: CountrySpec, town: TownSpec): Settlement {
  const tiles = earlyTiles(town.style, town.biome)
  const residents = residentsFor(town.id, town.people)
  const settlement = finishSettlement({
    id: town.id,
    name: town.name,
    kind: town.kind,
    biome: town.biome,
    theme: 'Balanced',
    description: `Fictional ${town.kind.toLowerCase()} in ${country.name}. ${FICTIONAL_COUNTRY_BADGE}.`,
    lat: town.lat,
    lon: town.lon,
    home: false,
    custom: false,
    greeting: `Welcome to fictional ${town.name}. ${FICTIONAL_COUNTRY_BADGE}.`,
    rangeName: `${country.name} Backdrop`,
    tiles,
    residents,
    pets: [{ id: `${town.id}-pet`, name: 'Pip', species: 'Dog' }],
    households: householdsFor(town.id, residents),
    neighborhoods: [{ id: `${town.id}-homes`, name: `${town.name} Homes`, row0: 0, col0: 0, row1: 11, col1: 15 }],
    scope: 'global',
    country: country.name,
    atlasName: country.name,
    continent: 'Fictional',
    architecture: town.style === 'ecohome' ? 'Mud-brick / rammed-earth eco-home' : town.style === 'courtyard' ? 'Courtyard home' : 'Coastal stilt / terrace home',
    livability: developmentIndex(country.meters),
    developing: country.incomeTier === 'Low-Income' || country.incomeTier === 'Developing',
  })
  const houses = syncHouses(settlement.tiles, settlement.houses)
  residents.forEach((resident, index) => {
    if (houses[index]) houses[index] = { ...houses[index], residentIds: [resident.id], householdId: settlement.households[0]?.id ?? '' }
  })
  return { ...settlement, houses }
}

function countryRecord(spec: CountrySpec): FictionalCountry {
  return {
    id: spec.id,
    name: spec.name,
    regionNote: spec.regionNote,
    incomeTier: spec.incomeTier,
    settlementIds: spec.towns.map((town) => town.id),
    meters: { ...spec.meters },
    developmentIndex: developmentIndex(spec.meters),
    upgrades: [],
  }
}

function airportFor(settlement: Settlement, code: string): Airport | null {
  let row = -1
  let col = -1
  settlement.tiles.forEach((line, rowIndex) => {
    const found = line.findIndex((tile) => tile === 'terminal' || tile === 'runway')
    if (found >= 0 && row < 0) {
      row = rowIndex
      col = found
    }
  })
  if (row < 0) return null
  return { id: `airport-${settlement.id}`, settlementId: settlement.id, name: `${settlement.name} Supply Strip`, code, kind: 'Grassy supply strip', features: ['grassy airstrip', 'supply hopper pad'], row, col }
}

function codeFor(settlementId: string, used: Set<string>): string {
  const starter = STARTERS.flatMap((country) => country.towns).find((town) => town.id === settlementId)
  if (starter && !used.has(starter.code)) return starter.code
  const letters = settlementId.replace(/[^a-z]/gi, '').toUpperCase().padEnd(3, 'X').slice(0, 3)
  let code = `F${letters}`
  let step = 0
  while ((used.has(code) || (FICTIONAL_AIRPORT_CODES as readonly string[]).includes(code)) && step < 26) {
    code = `F${letters.slice(0, 2)}${String.fromCharCode(65 + step)}`
    step += 1
  }
  return code
}

function ensureAirLinks<T extends CountryWorld>(world: T): T {
  const airports = [...world.airports]
  const used = new Set(airports.map((item) => item.code))
  const flights = [...world.flights]
  const home = airports.find((item) => item.settlementId === HOME_SETTLEMENT_ID) ?? airports.find((item) => item.settlementId === 'brambleford') ?? airports.find((item) => item.settlementId === 'quarryfen')
  for (const country of world.fictionalCountries ?? []) {
    for (const settlementId of country.settlementIds) {
      const settlement = world.settlements.find((item) => item.id === settlementId)
      if (!settlement) continue
      let airport = airports.find((item) => item.settlementId === settlementId)
      if (!airport && airports.length < MAX_AIRPORTS) {
        const code = codeFor(settlementId, used)
        const created = airportFor(settlement, code)
        if (created) {
          airports.push(created)
          used.add(code)
          airport = created
        }
      }
      if (!home || !airport || flights.length >= MAX_FLIGHTS) continue
      if (flights.some((flight) => (flight.from === home.code && flight.to === airport!.code) || (flight.from === airport!.code && flight.to === home.code))) continue
      const km = haversineKm(18.4, -33.2, settlement.lat, settlement.lon)
      flights.push({
        id: `supply-${settlement.id}`,
        carrier: 'Brightvane Air',
        planeId: world.fleet.some((plane) => plane.id === WIDEBODY_ID) ? WIDEBODY_ID : (world.fleet[0]?.id ?? 'plane-commuter'),
        from: home.code,
        to: airport.code,
        minutes: Math.max(70, Math.round(km / 12)),
        seats: 18,
        fare: 8,
        status: 'On Time',
        crew: ['Pilot', 'Ground Crew'],
      })
    }
  }
  return { ...world, airports: airports.slice(0, MAX_AIRPORTS), flights: flights.slice(0, MAX_FLIGHTS) }
}

export function ensureDevelopingCountries<T extends CountryWorld>(world: T): T {
  const settlements = [...world.settlements]
  const countries = Array.isArray(world.fictionalCountries) ? world.fictionalCountries.map((country) => ({ ...country, meters: { ...country.meters }, upgrades: [...(country.upgrades ?? [])] })) : []
  if (world.developingReady !== true) {
    for (const spec of STARTERS) {
      if (!countries.some((country) => country.id === spec.id) && countries.length < 12) countries.push(countryRecord(spec))
      for (const town of spec.towns) {
        if (!settlements.some((item) => item.id === town.id) && settlements.length < MAX_SETTLEMENTS) settlements.push(buildTown(spec, town))
      }
    }
  }
  const next = ensureAirLinks({
    ...world,
    settlements: settlements.slice(0, MAX_SETTLEMENTS),
    fictionalCountries: countries.slice(0, 12).map((country) => ({ ...country, developmentIndex: developmentIndex(country.meters) })),
    developingReady: true,
  })
  return next
}

export function fictionalCountryProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A fictional country is not valid.'
  const country = value as Record<string, unknown>
  if (typeof country.id !== 'string' || !country.id || country.id.length > 40) return 'A fictional country id is not valid.'
  if (typeof country.name !== 'string' || !country.name.trim() || country.name.length > 40) return 'A fictional country name is not valid.'
  if (typeof country.regionNote !== 'string' || country.regionNote.length > 180) return 'A fictional country note is not valid.'
  if (!INCOME_TIERS.includes(country.incomeTier as IncomeTier)) return 'A fictional country income tier is not valid.'
  if (!Array.isArray(country.settlementIds) || country.settlementIds.length > 8 || !country.settlementIds.every((id) => typeof id === 'string' && id.length <= 48)) return 'A fictional country settlement list is not valid.'
  if (!country.meters || typeof country.meters !== 'object') return 'A fictional country meter set is not valid.'
  const meters = country.meters as Record<string, unknown>
  for (const key of METER_KEYS) {
    if (typeof meters[key] !== 'number' || !Number.isFinite(meters[key]) || (meters[key] as number) < 0 || (meters[key] as number) > 100) return 'A fictional country meter is not valid.'
  }
  if (typeof country.developmentIndex !== 'number' || country.developmentIndex < 0 || country.developmentIndex > 100) return 'A development index is not valid.'
  if (!Array.isArray(country.upgrades) || country.upgrades.length > 24) return 'A fictional country upgrade list is not valid.'
  return ''
}

export function countryNameProblem(name: string, taken: string[]): string {
  const trimmed = name.trim()
  if (!trimmed || trimmed.length > 40) return 'Enter a short fictional country name.'
  if (findPii(trimmed).length) return 'A fictional country name cannot include personal data.'
  if (taken.some((item) => item.toLowerCase() === trimmed.toLowerCase())) return 'That fictional country name is already in use.'
  return ''
}

function paintUpgrade(tiles: TileId[][], upgrade: UpgradeId): TileId[][] {
  const next = tiles.map((row) => [...row])
  const stampEmpty = (tile: TileId) => {
    for (let row = 0; row < next.length; row += 1) {
      for (let col = 0; col < next[row].length; col += 1) {
        if (next[row][col] === 'empty') {
          next[row][col] = tile
          return
        }
      }
    }
  }
  if (upgrade === 'water') stampEmpty('pump')
  if (upgrade === 'solar') stampEmpty('solar')
  if (upgrade === 'clinic') stampEmpty('clinic')
  if (upgrade === 'school') {
    stampEmpty('school')
    stampEmpty('library')
  }
  if (upgrade === 'roads') {
    for (let row = 0; row < next.length; row += 1) {
      for (let col = 0; col < next[row].length; col += 1) {
        if (next[row][col] === 'lane') next[row][col] = 'street'
        if (next[row][col] === 'footbridge') next[row][col] = 'bridge'
      }
    }
  }
  return next
}

function refreshSettlement(settlement: Settlement, tiles: TileId[][], livability: number): Settlement {
  return {
    ...settlement,
    tiles,
    houses: syncHouses(tiles, settlement.houses),
    restaurants: syncRestaurants(tiles, settlement.restaurants),
    parks: syncParks(tiles, settlement.parks),
    dogParks: syncDogParks(tiles, settlement.dogParks),
    roads: syncRoads(tiles, settlement.roads),
    bridges: syncBridges(tiles, settlement.bridges),
    livability,
  }
}

export function renameFictionalCountry<T extends CountryWorld>(world: T, countryId: string, name: string): { world?: T; error?: string } {
  const problem = countryNameProblem(name, (world.fictionalCountries ?? []).filter((country) => country.id !== countryId).map((country) => country.name))
  if (problem) return { error: problem }
  const current = world.fictionalCountries?.find((country) => country.id === countryId)
  if (!current) return { error: 'Choose a fictional developing country.' }
  const nextName = name.trim()
  return {
    world: {
      ...world,
      fictionalCountries: (world.fictionalCountries ?? []).map((country) => country.id === countryId ? { ...country, name: nextName } : country),
      settlements: world.settlements.map((settlement) => current.settlementIds.includes(settlement.id) ? { ...settlement, country: nextName, atlasName: nextName, description: settlement.description.replace(current.name, nextName).slice(0, 240) } : settlement),
    },
  }
}

export function createFictionalCountry<T extends CountryWorld>(world: T, input: { name: string; incomeTier: IncomeTier; townName: string; villageName: string }): { world?: T; error?: string; note?: string } {
  const countries = world.fictionalCountries ?? []
  if (countries.length >= 12) return { error: 'The fictional world already has the maximum number of developing countries.' }
  if (world.settlements.length + 2 > MAX_SETTLEMENTS) return { error: 'The fictional world already has the maximum number of settlements.' }
  const nameProblem = countryNameProblem(input.name, countries.map((country) => country.name))
  if (nameProblem) return { error: nameProblem }
  if (!INCOME_TIERS.includes(input.incomeTier)) return { error: 'Choose a starting income tier.' }
  const townProblem = settlementNameProblem(input.townName, world.settlements.map((item) => item.name))
  if (townProblem) return { error: townProblem }
  const villageProblem = settlementNameProblem(input.villageName, [...world.settlements.map((item) => item.name), input.townName.trim()])
  if (villageProblem) return { error: villageProblem }
  const id = `country-${Date.now().toString(36)}`
  const meters = starterMeters(input.incomeTier)
  const spec: CountrySpec = {
    id,
    name: input.name.trim(),
    regionNote: 'Custom fictional developing country. Simulated only, and separate from every real country.',
    incomeTier: input.incomeTier,
    meters,
    towns: [
      { id: `${id}-town`, name: input.townName.trim(), kind: 'Town', biome: 'River', lat: 14.2, lon: -46.2, code: 'FRMK', style: 'courtyard', people: [['Ari', 'Town Host', 'hall', 'This fictional town is a local simulation.'], ['Bea', 'Well Steward', 'pump', 'The community well is a sample stop.'], ['Cal', 'Market Host', 'market', 'The market is fictional.'], ['Dee', 'School Guide', 'school', 'The schoolhouse keeps sample lessons.']] },
      { id: `${id}-village`, name: input.villageName.trim(), kind: 'Village', biome: 'Valley', lat: 14.7, lon: -45.6, code: 'FPLB', style: 'ecohome', people: [['Eve', 'Village Host', 'ecohome', 'This fictional village is a local simulation.'], ['Fay', 'Well Steward', 'pump', 'The village well is a sample stop.'], ['Gus', 'Grower', 'garden', 'The garden is simulated.'], ['Hal', 'Clinic Host', 'clinic', 'The clinic note is educational only.']] },
    ],
  }
  const settlements = [...world.settlements, buildTown(spec, spec.towns[0]), buildTown(spec, spec.towns[1])]
  const country = countryRecord(spec)
  const next = ensureAirLinks({ ...world, settlements, fictionalCountries: [...countries, country], developingReady: true })
  return { world: next, note: `Created ${FICTIONAL_COUNTRY_BADGE} ${country.name} with ${spec.towns[0].name} and ${spec.towns[1].name}. ${SIM_CREDIT_NOTE}` }
}

export function applyCountryUpgrade<T extends CountryWorld>(world: T, countryId: string, upgradeId: UpgradeId, settlementId?: string): { world?: T; error?: string; note?: string } {
  const action = UPGRADE_ACTIONS.find((item) => item.id === upgradeId)
  const country = world.fictionalCountries?.find((item) => item.id === countryId)
  if (!action || !country) return { error: 'Choose a fictional developing country and an upgrade.' }
  const credits = world.economy.regionalCredits ?? 80
  if (credits < action.cost) return { error: 'Not enough virtual regional credits for that simulated upgrade.' }
  const targetId = settlementId && country.settlementIds.includes(settlementId) ? settlementId : country.settlementIds[0]
  const target = world.settlements.find((item) => item.id === targetId)
  if (!target) return { error: 'That fictional settlement is missing.' }
  const meters = { ...country.meters, [action.meter]: clampMeter(country.meters[action.meter] + 12) }
  if (upgradeId === 'flight') meters.clinic = clampMeter(meters.clinic + 4)
  if (upgradeId === 'training') meters.school = clampMeter(meters.school + 4)
  const index = developmentIndex(meters)
  const tiles = paintUpgrade(target.tiles, upgradeId)
  const settlements = world.settlements.map((settlement) => country.settlementIds.includes(settlement.id) ? refreshSettlement(settlement.id === target.id ? settlement : settlement, settlement.id === target.id ? tiles : settlement.tiles, index) : settlement)
  let flights = world.flights
  if (upgradeId === 'flight') {
    const dest = world.airports.find((item) => item.settlementId === target.id)
    const origin = world.airports.find((item) => item.settlementId === 'brightvane') ?? world.airports.find((item) => item.settlementId === 'brambleford') ?? world.airports.find((item) => item.settlementId === 'quarryfen')
    if (dest && origin) {
      flights = world.flights.map((flight) => (flight.from === origin.code && flight.to === dest.code) || (flight.from === dest.code && flight.to === origin.code) ? { ...flight, status: 'In Flight' as const } : flight)
      if (!flights.some((flight) => flight.status === 'In Flight' && (flight.to === dest.code || flight.from === dest.code)) && flights.length < MAX_FLIGHTS) {
        flights = [...flights, { id: `aid-${target.id}-${Date.now().toString(36)}`, carrier: 'Brightvane Air', planeId: world.fleet[0]?.id ?? 'plane-hopper', from: origin.code, to: dest.code, minutes: 80, seats: 9, fare: 0, status: 'In Flight', crew: ['Pilot', 'Ground Crew'] }]
      }
    }
  }
  const active = settlements.find((item) => item.id === world.activeSettlementId)
  const next: T = {
    ...world,
    settlements,
    flights,
    fictionalCountries: (world.fictionalCountries ?? []).map((item) => item.id === countryId ? { ...item, meters, developmentIndex: index, upgrades: [...item.upgrades, upgradeId].slice(-24) } : item),
    economy: { ...world.economy, regionalCredits: credits },
    stewardship: { ...world.stewardship, water: Math.min(100, world.stewardship.water + (upgradeId === 'water' ? 2 : 0)), food: Math.min(100, world.stewardship.food + (upgradeId === 'flight' ? 2 : 0)) },
    tiles: active?.id === target.id ? tiles : world.tiles,
    houses: active?.id === target.id ? (settlements.find((item) => item.id === target.id)?.houses ?? world.houses) : world.houses,
    roads: active?.id === target.id ? (settlements.find((item) => item.id === target.id)?.roads ?? world.roads) : world.roads,
    bridges: active?.id === target.id ? (settlements.find((item) => item.id === target.id)?.bridges ?? world.bridges) : world.bridges,
  }
  const taxed = chargeWithTax(next as T & TaxWorld, { kind: upgradeId === 'flight' ? 'Transit, Fuel/Charge & Air Travel Fee' : 'Land, Construction & Asset Purchase Fee', subtotal: action.cost, settlementId: target.id, label: `${action.label} aid kit for ${target.name}`, payer: 'regional', exempt: 'aid' })
  if (taxed.error || !taxed.world) return { error: taxed.error || 'Not enough virtual regional credits for that simulated upgrade.' }
  return { world: syncActiveSettlement(taxed.world as unknown as T & Parameters<typeof syncActiveSettlement>[0]) as T, note: `${action.label} in fictional ${target.name}, ${country.name}. Development Index ${index}. ${taxed.note ?? ''} ${SIM_CREDIT_NOTE}` }
}

export function housingRoom(settlement: Settlement): number {
  const capacity = settlement.houses.reduce((sum, house) => sum + (HOUSE_CAPACITY[house.style] ?? 2), 0)
  return Math.max(0, capacity - settlement.residents.length)
}

export function countryForSettlement(world: { fictionalCountries?: FictionalCountry[] }, settlementId: string): FictionalCountry | undefined {
  return world.fictionalCountries?.find((country) => country.settlementIds.includes(settlementId))
}

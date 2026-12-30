import { assignCareer } from './careers'
import { runChurchAction } from './churches'
import { applyCountryUpgrade, type CountryWorld, type UpgradeId } from './fictionalCountries'
import { setMood } from './mood'
import { convertCredits, createTradeRoute, currencyForPlace, openTradeRoute, type GoodId, type StrategyWorld } from './strategy'
import { chargeWithTax, type TaxWorld } from './worldTax'
import type { CareerOpening, CareerWorld } from './careers'
import type { ChurchDrive, ChurchWorld, CommunityChurch } from './churches'
import type { Household } from './community'
import type { FictionalCountry } from './fictionalCountries'
import type { House } from './houses'
import type { MoodState } from './mood'
import type { School } from './schools'
import type { Settlement } from './settlements'
import type { FictionalState } from './states'
import type { FictionalCurrency } from './strategy'
import type { Airport, Flight } from './air'
import type { TileId } from './world'

export const WORLD_ECONOMY_BANNER = 'Simulated Virtual Economy & Banking — Educational Only (No Real Money, No Real Banks, No Financial Advice, No Real Crypto)'
export const WORLD_ECONOMY_NOTE = 'Toy classroom math for the fictional AI World. Virtual credits only. Fictional banks use DEMO account tags. This hub does not read real banks, brokerage, or market accounts.'

export const ECONOMY_GOODS = [
  'Food & Produce',
  'Clean Water',
  'Solar & Electricity',
  'Housing & Timber',
  'Dining & Hospitality',
  'Transit & Air Travel',
  'Education & Tech Kits',
  'Spaceport Payloads',
] as const
export type EconomyGood = (typeof ECONOMY_GOODS)[number]

export const ECONOMY_CONDITIONS = [
  'Steady Growth',
  'Harvest Surplus',
  'Spring Superbloom Tourism',
  'Clean-Energy Dividend',
  'Construction Boom',
  'Supply Shortage',
  'Tariff Slowdown',
] as const
export type EconomyCondition = (typeof ECONOMY_CONDITIONS)[number]

export const COOP_PROJECTS = ['bridges', 'solar', 'schools', 'water'] as const
export type CoopProject = (typeof COOP_PROJECTS)[number]
export const HOUSEHOLD_SPENDS = ['upgrade', 'trip', 'pantry'] as const
export type HouseholdSpend = (typeof HOUSEHOLD_SPENDS)[number]
export const SIM_SPANS = ['day', 'week', 'quarter'] as const
export type SimSpan = (typeof SIM_SPANS)[number]

export type EconomyGoodStat = {
  good: EconomyGood
  supply: number
  demand: number
  surplus: number
  price: number
  localPrice: string
  badge: 'Surplus' | 'Balanced' | 'Shortage'
}

export type EconomyOverview = {
  gdp: number
  avgIncome: number
  jobsFilled: number
  priceIndex: number
  tradeBalance: number
  treasury: number
  cleanEnergy: number
  prosperity: number
}

export type EconomyLedgerEntry = { id: string; at: number; tick: number; kind: string; text: string }
export type EconomyHouseholdLedger = {
  householdId: string
  name: string
  wages: number
  housing: number
  food: number
  transit: number
  taxes: number
  savings: number
}
export type EconomyBusinessCard = { id: string; name: string; kind: string; revenue: number; note: string }

export type WorldEconomyWorld = Omit<StrategyWorld, 'fictionalCountries'> & {
  residents: Settlement['residents']
  households: Household[]
  houses: House[]
  restaurants: { id: string; name: string; menu: { credits: number }[]; seating: number }[]
  tiles: TileId[][]
  airports: Airport[]
  flights: Flight[]
  schools?: School[]
  churches?: CommunityChurch[]
  churchDrives?: ChurchDrive[]
  fictionalCountries?: FictionalCountry[]
  fictionalStates?: FictionalState[]
  careerOpenings?: CareerOpening[]
  launchHistory?: { id: string }[]
  spaceportCrew?: Record<string, string>
  spaceportName?: string
  seasonId?: string
  mood: MoodState
  worldEconomyReady?: boolean
  economyScope?: string
  economyTick?: number
  economyCondition?: EconomyCondition
  economyAutoSim?: boolean
  economyPaused?: boolean
  economyPriceHistory?: Partial<Record<EconomyGood, number[]>>
  economyGoods?: EconomyGoodStat[]
  economyLedger?: EconomyLedgerEntry[]
  economyHouseholds?: EconomyHouseholdLedger[]
  economyBusinesses?: EconomyBusinessCard[]
  economyCoopRate?: number
  economyCoopReserve?: number
  economyCoopFunded?: string
  economyHouseholdFocus?: string
  economyBoosts?: Partial<Record<EconomyGood, number>>
  economyEventNote?: string
  economyOverview?: EconomyOverview
}

const BLOCKED = /\b(robinhood|brokerage|bank account|bitcoin|ethereum|stock ticker|crypto token)\b/i
const MAX_LEDGER = 16
const MAX_HISTORY = 16
const MAX_HOUSEHOLDS = 12
const MAX_BUSINESSES = 10
const BASE_PRICE: Record<EconomyGood, number> = {
  'Food & Produce': 4,
  'Clean Water': 3,
  'Solar & Electricity': 5,
  'Housing & Timber': 8,
  'Dining & Hospitality': 6,
  'Transit & Air Travel': 7,
  'Education & Tech Kits': 6,
  'Spaceport Payloads': 12,
}
const TRADE_GOOD: Partial<Record<EconomyGood, GoodId>> = {
  'Food & Produce': 'Food & Orchards',
  'Clean Water': 'Clean Water',
  'Solar & Electricity': 'Solar Energy',
  'Housing & Timber': 'Timber & Building Kits',
  'Dining & Hospitality': 'Food & Orchards',
  'Education & Tech Kits': 'Science & School Kits',
  'Spaceport Payloads': 'Science & School Kits',
}
const HIRE_TITLE: Record<EconomyGood, string> = {
  'Food & Produce': 'Orchard Grower',
  'Clean Water': 'Clean-Water Technician',
  'Solar & Electricity': 'Solar Roofer',
  'Housing & Timber': 'Carpenter',
  'Dining & Hospitality': 'Chef',
  'Transit & Air Travel': 'EV Shuttle Driver',
  'Education & Tech Kits': 'School Teacher',
  'Spaceport Payloads': 'Launch Pad Technician',
}
const CONDITION_CAUSE: Record<EconomyCondition, string> = {
  'Steady Growth': 'Steady Growth: filled jobs, open trade, and stable fictional currencies keep virtual output rising slowly.',
  'Harvest Surplus': 'Harvest Surplus: orchard and farm supply rose, so Food & Produce and Dining prices eased.',
  'Spring Superbloom Tourism': 'Spring Superbloom Tourism: visitors raised Dining and Transit demand and sample household trips.',
  'Clean-Energy Dividend': 'Clean-Energy Dividend: solar supply rose, power prices eased, and the virtual treasury gained a small reserve.',
  'Construction Boom': 'Construction Boom: housing and timber demand rose while carpenter and road jobs paid a little more.',
  'Supply Shortage': 'Supply Shortage: closed routes and thin reserves pushed several local prices up.',
  'Tariff Slowdown': 'Tariff Slowdown: higher fictional tariffs slowed trade and lifted imported-good prices.',
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)))
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function tileCount(tiles: TileId[][] | undefined, names: TileId[]): number {
  if (!tiles) return 0
  return tiles.flat().filter((tile) => names.includes(tile)).length
}

function isHomeRegion(settlement: Settlement): boolean {
  return settlement.home || !settlement.country || settlement.country === 'Brightvane Region'
}

export function economyScopeOptions(world: WorldEconomyWorld): { id: string; label: string }[] {
  const options = [
    { id: 'globe', label: 'Whole Globe' },
    { id: 'brightvane-region', label: 'Brightvane Region' },
    { id: 'developing', label: 'Developing Nations' },
  ]
  for (const state of world.fictionalStates ?? []) options.push({ id: `state:${state.id}`, label: state.name })
  for (const country of world.fictionalCountries ?? []) options.push({ id: `country:${country.id}`, label: country.name })
  for (const settlement of world.settlements) options.push({ id: `town:${settlement.id}`, label: `${settlement.name} · ${settlement.kind}` })
  return options
}

export function settlementsInScope(world: WorldEconomyWorld, scope = world.economyScope || 'brightvane-region'): Settlement[] {
  if (scope === 'globe') return world.settlements
  if (scope === 'brightvane-region') return world.settlements.filter(isHomeRegion)
  if (scope === 'developing') {
    const ids = new Set((world.fictionalCountries ?? []).flatMap((country) => country.settlementIds))
    return world.settlements.filter((item) => ids.has(item.id))
  }
  if (scope.startsWith('state:')) {
    const state = (world.fictionalStates ?? []).find((item) => item.id === scope.slice(6))
    return world.settlements.filter((item) => state?.settlementIds.includes(item.id))
  }
  if (scope.startsWith('country:')) {
    const country = (world.fictionalCountries ?? []).find((item) => item.id === scope.slice(8) || item.name === scope.slice(8))
    return world.settlements.filter((item) => country?.settlementIds.includes(item.id) || item.country === country?.name)
  }
  const townId = scope.startsWith('town:') ? scope.slice(5) : scope
  const town = world.settlements.find((item) => item.id === townId)
  return town ? [town] : world.settlements.filter(isHomeRegion)
}

function scopeJobs(world: WorldEconomyWorld, settlements: Settlement[]): CareerOpening[] {
  const ids = new Set(settlements.map((item) => item.id))
  return (world.careerOpenings ?? []).filter((job) => ids.has(job.settlementId))
}

function taxRate(world: WorldEconomyWorld, settlementId: string): number {
  const book = (world.taxBooks ?? []).find((item) => item.councilId === settlementId) ?? (world.taxBooks ?? []).find((item) => item.councilId === 'brightvane')
  if (!book) return 6
  return book.rates['Local Sales/Market Fee'] + book.rates['Property/Land Care Levy'] + book.rates['Transit/Airport Fee']
}

function conditionFor(world: WorldEconomyWorld, tick: number): EconomyCondition {
  const routes = world.tradeRoutes ?? []
  const paused = routes.filter((route) => !route.open || route.embargo).length
  const highTariff = routes.some((route) => route.open && route.tariff >= 20)
  if (paused >= 2) return 'Supply Shortage'
  if (highTariff) return 'Tariff Slowdown'
  if (world.seasonId === 'Spring' && tick % 7 === 3) return 'Spring Superbloom Tourism'
  const cycle = tick % 7
  if (cycle === 1) return 'Harvest Surplus'
  if (cycle === 2) return 'Clean-Energy Dividend'
  if (cycle === 4) return 'Construction Boom'
  if (cycle === 6 && paused) return 'Supply Shortage'
  return 'Steady Growth'
}

function boostOf(world: WorldEconomyWorld, good: EconomyGood): number {
  const value = world.economyBoosts?.[good]
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(40, value)) : 0
}

export function measureGoods(world: WorldEconomyWorld, settlements = settlementsInScope(world)): EconomyGoodStat[] {
  const ids = new Set(settlements.map((item) => item.id))
  const routes = (world.tradeRoutes ?? []).filter((route) => ids.has(route.fromId) || ids.has(route.toId) || world.economyScope === 'globe')
  const openGood = (good: GoodId) => routes.filter((route) => route.good === good && route.open && !route.embargo).reduce((sum, route) => sum + route.surplus, 0)
  const farms = settlements.reduce((sum, item) => sum + tileCount(item.tiles, ['orchard', 'garden', 'greenhouse']), 0) + tileCount(world.tiles, ['orchard', 'garden', 'greenhouse'])
  const wells = settlements.reduce((sum, item) => sum + tileCount(item.tiles, ['pump', 'water', 'creek']), 0)
  const solar = settlements.reduce((sum, item) => sum + tileCount(item.tiles, ['solar']), 0) + tileCount(world.tiles, ['solar'])
  const homes = settlements.reduce((sum, item) => sum + item.houses.length, 0)
  const timber = settlements.reduce((sum, item) => sum + tileCount(item.tiles, ['trees', 'workshop']), 0)
  const dining = settlements.reduce((sum, item) => sum + item.restaurants.length, 0)
  const airports = (world.airports ?? []).filter((item) => ids.has(item.settlementId)).length
  const flights = (world.flights ?? []).filter((item) => ids.has(item.from) || ids.has(item.to) || world.economyScope === 'globe').length
  const schools = (world.schools ?? []).filter((item) => ids.has(item.settlementId)).length
  const launches = (world.launchHistory ?? []).length
  const crew = Object.keys(world.spaceportCrew ?? {}).length
  const countries = (world.fictionalCountries ?? []).filter((country) => settlements.some((item) => country.settlementIds.includes(item.id)))
  const waterMeter = countries.length ? countries.reduce((sum, item) => sum + item.meters.water, 0) / countries.length : world.stewardship.water
  const powerMeter = countries.length ? countries.reduce((sum, item) => sum + item.meters.power, 0) / countries.length : 40 + solar * 4
  const foodMeter = countries.length ? countries.reduce((sum, item) => sum + item.meters.food, 0) / countries.length : world.stewardship.food
  const drives = (world.churchDrives ?? []).filter((item) => ids.has(item.settlementId)).length
  const condition = world.economyCondition ?? 'Steady Growth'
  const raw: Record<EconomyGood, { supply: number; demand: number }> = {
    'Food & Produce': { supply: 8 + farms * 3 + openGood('Food & Orchards') + drives * 2 + boostOf(world, 'Food & Produce') + foodMeter / 8, demand: 10 + settlements.reduce((sum, item) => sum + item.residents.length, 0) * 0.7 },
    'Clean Water': { supply: 6 + wells * 3 + openGood('Clean Water') + boostOf(world, 'Clean Water') + waterMeter / 8, demand: 8 + settlements.reduce((sum, item) => sum + item.households.length, 0) },
    'Solar & Electricity': { supply: 5 + solar * 4 + openGood('Solar Energy') + boostOf(world, 'Solar & Electricity') + powerMeter / 10, demand: 9 + homes + schools },
    'Housing & Timber': { supply: 6 + timber * 2 + openGood('Timber & Building Kits') + openGood('Crafts & Goods') + boostOf(world, 'Housing & Timber'), demand: 8 + homes * 1.4 },
    'Dining & Hospitality': { supply: 4 + dining * 4 + farms + boostOf(world, 'Dining & Hospitality'), demand: 7 + dining * 3 + (condition === 'Spring Superbloom Tourism' ? 8 : 0) },
    'Transit & Air Travel': { supply: 5 + airports * 4 + flights + settlements.reduce((sum, item) => sum + item.roads.length, 0) / 8 + boostOf(world, 'Transit & Air Travel'), demand: 8 + airports * 3 + (condition === 'Spring Superbloom Tourism' ? 6 : 0) },
    'Education & Tech Kits': { supply: 4 + schools * 3 + openGood('Science & School Kits') + boostOf(world, 'Education & Tech Kits'), demand: 6 + schools * 2 + settlements.length },
    'Spaceport Payloads': { supply: 3 + launches * 2 + crew + boostOf(world, 'Spaceport Payloads'), demand: 6 + Math.max(2, launches) },
  }
  if (condition === 'Harvest Surplus') raw['Food & Produce'].supply += 8
  if (condition === 'Clean-Energy Dividend') raw['Solar & Electricity'].supply += 8
  if (condition === 'Construction Boom') raw['Housing & Timber'].demand += 6
  if (condition === 'Supply Shortage') for (const good of ECONOMY_GOODS) raw[good].supply = Math.max(1, raw[good].supply - 5)
  if (condition === 'Tariff Slowdown') for (const good of ECONOMY_GOODS) raw[good].supply = Math.max(1, raw[good].supply - 2)
  const placeId = settlements[0]?.id ?? world.activeSettlementId
  return ECONOMY_GOODS.map((good) => {
    const supply = Math.max(1, Math.round(raw[good].supply))
    const demand = Math.max(1, Math.round(raw[good].demand))
    const surplus = supply - demand
    const pressure = demand / supply
    const tariff = routes.filter((route) => route.open).reduce((sum, route) => sum + route.tariff, 0) / Math.max(1, routes.filter((route) => route.open).length)
    const price = round1(BASE_PRICE[good] * (0.75 + pressure * 0.45) * (1 + tariff / 200))
    const badge = surplus >= 3 ? 'Surplus' : surplus <= -2 ? 'Shortage' : 'Balanced'
    return { good, supply, demand, surplus, price, localPrice: convertCredits(world, price, placeId), badge }
  })
}

export function measureOverview(world: WorldEconomyWorld, settlements = settlementsInScope(world), goods = measureGoods(world, settlements)): EconomyOverview {
  const jobs = scopeJobs(world, settlements)
  const filled = jobs.filter((job) => job.status === 'filled')
  const households = Math.max(1, settlements.reduce((sum, item) => sum + item.households.length, 0))
  const wages = settlements.reduce((sum, settlement) => sum + settlement.households.reduce((inner, household) => {
    const jobWages = (world.careerOpenings ?? []).filter((job) => job.status === 'filled' && household.memberIds.includes(job.assigneeId)).reduce((total, job) => total + job.wage, 0)
    return inner + jobWages + 18 + household.memberIds.length * 3 + ((world.economyTick ?? 0) % 3)
  }, 0), 0)
  const residents = Math.max(1, settlements.reduce((sum, item) => sum + item.residents.length, 0))
  const ids = new Set(settlements.map((item) => item.id))
  const exports = (world.tradeRoutes ?? []).filter((route) => route.open && !route.embargo && ids.has(route.fromId)).reduce((sum, route) => sum + route.surplus, 0)
  const imports = (world.tradeRoutes ?? []).filter((route) => route.open && !route.embargo && ids.has(route.toId)).reduce((sum, route) => sum + Math.max(0, route.surplus - route.tariff / 10), 0)
  const treasury = (world.taxBooks ?? []).filter((book) => ids.has(book.councilId) || book.councilId === 'brightvane').reduce((sum, book) => sum + book.revenue, 0) + (world.economy.regionalCredits ?? 80) / 4
  const solar = settlements.reduce((sum, item) => sum + tileCount(item.tiles, ['solar']), 0)
  const powerTiles = solar + settlements.reduce((sum, item) => sum + tileCount(item.tiles, ['pump', 'workshop']), 0)
  const countries = (world.fictionalCountries ?? []).filter((country) => settlements.some((item) => country.settlementIds.includes(item.id)))
  const cleanEnergy = countries.length ? Math.round(countries.reduce((sum, item) => sum + item.meters.power, 0) / countries.length) : clamp(28 + solar * 8 + (powerTiles ? 10 : 0))
  const priceIndex = round1(goods.reduce((sum, item) => sum + item.price, 0) / goods.length)
  const jobsFilled = jobs.length ? Math.round((filled.length / jobs.length) * 100) : 0
  const livability = settlements.reduce((sum, item) => sum + (item.livability ?? 60), 0) / settlements.length
  const gdp = Math.round(wages * 8 + exports * 3 + settlements.reduce((sum, item) => sum + item.restaurants.length, 0) * 12 + (world.launchHistory ?? []).length * 18 + residents * 2)
  const prosperity = clamp((livability + jobsFilled + cleanEnergy + (world.communitySpirit ?? 64) + world.stewardship.harmony) / 5)
  return {
    gdp,
    avgIncome: round1(wages / households),
    jobsFilled,
    priceIndex,
    tradeBalance: round1(exports - imports),
    treasury: Math.round(treasury),
    cleanEnergy,
    prosperity,
  }
}

function householdLedgers(world: WorldEconomyWorld, settlements: Settlement[], goods: EconomyGoodStat[]): EconomyHouseholdLedger[] {
  const foodPrice = goods.find((item) => item.good === 'Food & Produce')?.price ?? 4
  const diningPrice = goods.find((item) => item.good === 'Dining & Hospitality')?.price ?? 6
  const transitPrice = goods.find((item) => item.good === 'Transit & Air Travel')?.price ?? 7
  const housingPrice = goods.find((item) => item.good === 'Housing & Timber')?.price ?? 8
  const rows: EconomyHouseholdLedger[] = []
  for (const settlement of settlements) {
    for (const household of settlement.households) {
      const jobWages = (world.careerOpenings ?? []).filter((job) => job.status === 'filled' && household.memberIds.includes(job.assigneeId)).reduce((sum, job) => sum + job.wage, 0)
      const wages = jobWages + 18 + household.memberIds.length * 3 + ((world.economyTick ?? 0) % 3)
      const house = settlement.houses.find((item) => item.householdId === household.id)
      const housing = round1((house ? 3 + (house.style === 'apartment' ? 2 : house.style === 'ecohome' ? 1 : 0) : 2) + housingPrice / 4)
      const food = round1(household.memberIds.length * (foodPrice * 0.18 + diningPrice * 0.08))
      const trips = 0
      const transit = round1(1 + transitPrice * 0.2 + trips)
      const taxes = round1(wages * taxRate(world, settlement.id) / 100)
      rows.push({
        householdId: household.id,
        name: `${household.name} · ${settlement.name}`,
        wages: round1(wages),
        housing,
        food,
        transit,
        taxes,
        savings: round1(wages - housing - food - transit - taxes),
      })
      if (rows.length >= MAX_HOUSEHOLDS) return rows
    }
  }
  return rows
}

function businessCards(world: WorldEconomyWorld, settlements: Settlement[], goods: EconomyGoodStat[]): EconomyBusinessCard[] {
  const dining = goods.find((item) => item.good === 'Dining & Hospitality')?.price ?? 6
  const cards: EconomyBusinessCard[] = []
  for (const settlement of settlements) {
    for (const restaurant of settlement.restaurants.slice(0, 3)) {
      const menu = restaurant.menu.reduce((sum, dish) => sum + dish.credits, 0)
      cards.push({ id: `${settlement.id}-${restaurant.id}`, name: restaurant.name, kind: 'Restaurant', revenue: Math.round(restaurant.seating * 0.4 + menu + dining), note: `${settlement.name} sample dining. Virtual credits only.` })
      if (cards.length >= MAX_BUSINESSES - 2) break
    }
  }
  const ids = new Set(settlements.map((item) => item.id))
  const flights = (world.flights ?? []).filter((flight) => ids.has(flight.from) || ids.has(flight.to) || world.economyScope === 'globe')
  cards.push({ id: 'airline', name: 'Fictional Regional Airline', kind: 'Airline', revenue: flights.reduce((sum, flight) => sum + flight.fare, 0) || 6, note: 'Simulated fares only. No real airline.' })
  if (world.economyScope === 'globe' || world.economyScope === 'brightvane-region' || settlements.some((item) => item.id === 'brightvane' || item.id === world.activeSettlementId)) {
    cards.push({ id: 'spaceport', name: world.spaceportName || 'VaneOrbit Spaceport', kind: 'Spaceport', revenue: 10 + (world.launchHistory ?? []).length * 8 + Object.keys(world.spaceportCrew ?? {}).length * 2, note: 'Fictional payload and crew wages. Not a real launch provider.' })
  }
  return cards.slice(0, MAX_BUSINESSES)
}

function pushHistory(history: Partial<Record<EconomyGood, number[]>> | undefined, goods: EconomyGoodStat[]): Partial<Record<EconomyGood, number[]>> {
  const next: Partial<Record<EconomyGood, number[]>> = {}
  for (const item of goods) next[item.good] = [...(history?.[item.good] ?? []), item.price].slice(-MAX_HISTORY)
  return next
}

function snapshot<T extends WorldEconomyWorld>(world: T, note?: string): T {
  const settlements = settlementsInScope(world)
  const goods = measureGoods(world, settlements)
  const overview = measureOverview(world, settlements, goods)
  const focus = world.economyHouseholdFocus && householdLedgers(world, world.settlements, goods).some((item) => item.householdId === world.economyHouseholdFocus)
    ? world.economyHouseholdFocus
    : householdLedgers(world, settlements, goods)[0]?.householdId ?? ''
  return {
    ...world,
    economyGoods: goods,
    economyOverview: overview,
    economyHouseholds: householdLedgers(world, settlements, goods),
    economyBusinesses: businessCards(world, settlements, goods),
    economyHouseholdFocus: focus,
    economyPriceHistory: world.worldEconomyReady ? world.economyPriceHistory : pushHistory(undefined, goods),
    economyEventNote: note ?? world.economyEventNote ?? CONDITION_CAUSE[world.economyCondition ?? 'Steady Growth'],
  }
}

export function ensureWorldEconomy<T extends WorldEconomyWorld>(world: T): T {
  const scope = typeof world.economyScope === 'string' && economyScopeOptions(world).some((item) => item.id === world.economyScope) ? world.economyScope : 'brightvane-region'
  const condition = ECONOMY_CONDITIONS.includes(world.economyCondition as EconomyCondition) ? world.economyCondition as EconomyCondition : 'Steady Growth'
  const history: Partial<Record<EconomyGood, number[]>> = {}
  for (const good of ECONOMY_GOODS) {
    const series = world.economyPriceHistory?.[good]
    history[good] = Array.isArray(series) ? series.filter((item) => typeof item === 'number' && Number.isFinite(item)).slice(-MAX_HISTORY) : []
  }
  const boosts: Partial<Record<EconomyGood, number>> = {}
  for (const good of ECONOMY_GOODS) boosts[good] = boostOf(world, good)
  let careerOpenings = world.careerOpenings
  if (world.worldEconomyReady !== true && Array.isArray(careerOpenings)) {
    const openings = careerOpenings.map((job) => ({ ...job }))
    for (const settlement of world.settlements) {
      if (openings.some((job) => job.settlementId === settlement.id && job.status === 'filled')) continue
      const residents = settlement.residents.filter((resident) => resident.id !== 'owen-vane')
      let hired = 0
      for (const job of openings) {
        if (hired >= 3 || hired >= residents.length) break
        if (job.settlementId !== settlement.id || job.status !== 'open') continue
        const resident = residents[hired]
        job.status = 'filled'
        job.assigneeId = resident.id
        job.assigneeName = resident.name
        job.commute = job.remote ? 'remote' : 'shuttle'
        hired += 1
      }
    }
    careerOpenings = openings
  }
  const ready = {
    ...world,
    careerOpenings,
    worldEconomyReady: true,
    economyScope: scope,
    economyTick: typeof world.economyTick === 'number' && world.economyTick >= 0 ? Math.min(100000, Math.round(world.economyTick)) : 0,
    economyCondition: condition,
    economyAutoSim: world.economyAutoSim === true,
    economyPaused: world.economyPaused === true,
    economyPriceHistory: history,
    economyLedger: Array.isArray(world.economyLedger) ? world.economyLedger.filter((item) => item && typeof item.text === 'string' && !BLOCKED.test(item.text)).slice(0, MAX_LEDGER) : [],
    economyCoopRate: typeof world.economyCoopRate === 'number' ? clamp(world.economyCoopRate, 0, 12) : 3,
    economyCoopReserve: typeof world.economyCoopReserve === 'number' ? Math.max(0, Math.min(100000, world.economyCoopReserve)) : 24,
    economyCoopFunded: typeof world.economyCoopFunded === 'string' ? world.economyCoopFunded.slice(0, 40) : '',
    economyHouseholdFocus: typeof world.economyHouseholdFocus === 'string' ? world.economyHouseholdFocus : '',
    economyBoosts: boosts,
    economyEventNote: typeof world.economyEventNote === 'string' && !BLOCKED.test(world.economyEventNote) ? world.economyEventNote.slice(0, 240) : CONDITION_CAUSE[condition],
  }
  const goods = measureGoods(ready)
  if (!history[ECONOMY_GOODS[0]]?.length) ready.economyPriceHistory = pushHistory(undefined, goods)
  return snapshot(ready)
}

export function worldEconomyProblem(world: {
  worldEconomyReady?: unknown
  economyScope?: unknown
  economyTick?: unknown
  economyCondition?: unknown
  economyAutoSim?: unknown
  economyPaused?: unknown
  economyPriceHistory?: unknown
  economyGoods?: unknown
  economyLedger?: unknown
  economyHouseholds?: unknown
  economyBusinesses?: unknown
  economyCoopRate?: unknown
  economyCoopReserve?: unknown
  economyEventNote?: unknown
}): string {
  if (world.worldEconomyReady !== undefined && typeof world.worldEconomyReady !== 'boolean') return 'World economy migration flag is not valid.'
  if (world.economyScope !== undefined && (typeof world.economyScope !== 'string' || world.economyScope.length > 80)) return 'Economy scope is not valid.'
  if (world.economyTick !== undefined && (typeof world.economyTick !== 'number' || !Number.isFinite(world.economyTick) || world.economyTick < 0 || world.economyTick > 100000)) return 'Economy tick is not valid.'
  if (world.economyCondition !== undefined && !ECONOMY_CONDITIONS.includes(world.economyCondition as EconomyCondition)) return 'Economy condition is not valid.'
  if (world.economyAutoSim !== undefined && typeof world.economyAutoSim !== 'boolean') return 'Economy auto-sim toggle is not valid.'
  if (world.economyPaused !== undefined && typeof world.economyPaused !== 'boolean') return 'Economy pause toggle is not valid.'
  if (world.economyPriceHistory !== undefined && (!world.economyPriceHistory || typeof world.economyPriceHistory !== 'object')) return 'Economy price history is not valid.'
  if (world.economyGoods !== undefined && (!Array.isArray(world.economyGoods) || world.economyGoods.length > 8)) return 'Economy goods list is not valid.'
  if (world.economyLedger !== undefined) {
    if (!Array.isArray(world.economyLedger) || world.economyLedger.length > MAX_LEDGER) return 'Economy ledger is not valid.'
    for (const item of world.economyLedger) {
      if (!item || typeof item !== 'object' || typeof (item as EconomyLedgerEntry).text !== 'string' || (item as EconomyLedgerEntry).text.length > 280) return 'An economy ledger entry is not valid.'
      if (BLOCKED.test((item as EconomyLedgerEntry).text)) return 'Economy ledger cannot include real-market or brokerage references.'
    }
  }
  if (world.economyHouseholds !== undefined && (!Array.isArray(world.economyHouseholds) || world.economyHouseholds.length > MAX_HOUSEHOLDS)) return 'Household economy ledger is not valid.'
  if (world.economyBusinesses !== undefined && (!Array.isArray(world.economyBusinesses) || world.economyBusinesses.length > MAX_BUSINESSES)) return 'Business economy cards are not valid.'
  if (world.economyCoopRate !== undefined && (typeof world.economyCoopRate !== 'number' || world.economyCoopRate < 0 || world.economyCoopRate > 12)) return 'Co-op rate is not valid.'
  if (world.economyCoopReserve !== undefined && (typeof world.economyCoopReserve !== 'number' || world.economyCoopReserve < 0 || world.economyCoopReserve > 100000)) return 'Co-op reserve is not valid.'
  if (world.economyEventNote !== undefined && (typeof world.economyEventNote !== 'string' || world.economyEventNote.length > 240 || BLOCKED.test(world.economyEventNote))) return 'Economy event note is not valid.'
  return ''
}

function ledgerEntry(world: WorldEconomyWorld, kind: string, text: string): EconomyLedgerEntry {
  return { id: `econ-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, at: Date.now(), tick: world.economyTick ?? 0, kind, text: text.slice(0, 280) }
}

export function setEconomyScope<T extends WorldEconomyWorld>(world: T, scope: string): T {
  const next = economyScopeOptions(world).some((item) => item.id === scope) ? scope : 'brightvane-region'
  return snapshot({ ...world, economyScope: next }, `Switched the fictional economy view to ${economyScopeOptions(world).find((item) => item.id === next)?.label ?? next}.`)
}

export function setEconomyControls<T extends WorldEconomyWorld>(world: T, patch: { auto?: boolean; paused?: boolean }): T {
  return {
    ...world,
    economyAutoSim: patch.auto ?? world.economyAutoSim === true,
    economyPaused: patch.paused ?? world.economyPaused === true,
  }
}

export function setCoopRate<T extends WorldEconomyWorld>(world: T, rate: number): T {
  return { ...world, economyCoopRate: clamp(rate, 0, 12) }
}

export function setHouseholdFocus<T extends WorldEconomyWorld>(world: T, householdId: string): T {
  return { ...world, economyHouseholdFocus: householdId }
}

function applyOneDay<T extends WorldEconomyWorld>(world: T): T {
  const tick = (world.economyTick ?? 0) + 1
  const condition = conditionFor(world, tick)
  const wageDelta = condition === 'Construction Boom' || condition === 'Steady Growth' ? 1 : condition === 'Supply Shortage' || condition === 'Tariff Slowdown' ? -1 : 0
  const careerOpenings = (world.careerOpenings ?? []).map((job) => job.status === 'filled' ? { ...job, wage: Math.max(1, Math.min(20, job.wage + (tick % 3 === 0 ? wageDelta : 0))) } : job)
  const tradeRoutes = (world.tradeRoutes ?? []).map((route) => {
    if (!route.open || route.embargo) return route
    const drift = condition === 'Harvest Surplus' || condition === 'Steady Growth' ? 1 : condition === 'Tariff Slowdown' ? -1 : 0
    return { ...route, surplus: Math.max(1, Math.min(40, route.surplus + drift)) }
  })
  const taxBooks = (world.taxBooks ?? []).map((book) => ({ ...book, revenue: Math.max(0, Math.min(100, book.revenue + (condition === 'Clean-Energy Dividend' ? 2 : 1))) }))
  const currencies = (world.currencies ?? []).map((currency) => {
    const reserve = Math.max(0, Math.min(100, currency.reserve + (condition === 'Steady Growth' ? 1 : condition === 'Tariff Slowdown' ? -1 : 0)))
    const mint = Math.max(0, Math.min(100, currency.mint + (condition === 'Construction Boom' ? 1 : 0)))
    const rate = Math.max(0.2, Math.min(5, round1(currency.rate + (condition === 'Supply Shortage' ? 0.1 : condition === 'Harvest Surplus' ? -0.1 : 0))))
    return { ...currency, reserve, mint, rate }
  })
  const fictionalCountries = (world.fictionalCountries ?? []).map((country) => {
    if (tick % 7 !== 0) return country
    const meters = { ...country.meters, food: clamp(country.meters.food + 1), jobs: clamp(country.meters.jobs + 1), power: clamp(country.meters.power + (condition === 'Clean-Energy Dividend' ? 1 : 0)) }
    const developmentIndex = Math.round((meters.water + meters.power + meters.clinic + meters.school + meters.roads + meters.food + meters.jobs) / 7)
    return { ...country, meters, developmentIndex }
  })
  const coopReserve = round1((world.economyCoopReserve ?? 24) * (1 + (world.economyCoopRate ?? 3) / 1000) + 0.2)
  const credits = Math.min(100000, (world.economy.regionalCredits ?? 80) + (condition === 'Steady Growth' || condition === 'Clean-Energy Dividend' ? 1 : 0))
  const drafted = {
    ...world,
    economyTick: tick,
    economyCondition: condition,
    careerOpenings,
    tradeRoutes,
    taxBooks,
    currencies,
    fictionalCountries,
    economyCoopReserve: Math.min(100000, coopReserve),
    economy: { ...world.economy, regionalCredits: credits },
    stewardship: {
      ...world.stewardship,
      food: clamp(world.stewardship.food + (condition === 'Harvest Surplus' ? 2 : condition === 'Supply Shortage' ? -1 : 0)),
      water: clamp(world.stewardship.water + (condition === 'Clean-Energy Dividend' ? 1 : 0)),
    },
  }
  const goods = measureGoods(drafted)
  const note = `${CONDITION_CAUSE[condition]} Day ${tick}. ${WORLD_ECONOMY_BANNER}`
  return snapshot({
    ...drafted,
    economyPriceHistory: pushHistory(world.economyPriceHistory, goods),
    economyLedger: [ledgerEntry({ ...drafted, economyTick: tick }, 'tick', note), ...(world.economyLedger ?? [])].slice(0, MAX_LEDGER),
    mood: setMood(world.mood, condition === 'Supply Shortage' || condition === 'Tariff Slowdown' ? 'Concerned' : 'Curious', note.slice(0, 180)),
  }, note)
}

export function simulateEconomy<T extends WorldEconomyWorld>(world: T, span: SimSpan): { world?: T; error?: string; note?: string } {
  if (!SIM_SPANS.includes(span)) return { error: 'Choose a fictional day, week, or quarter.' }
  const steps = span === 'day' ? 1 : span === 'week' ? 7 : 12
  let next = world
  for (let step = 0; step < steps; step += 1) next = applyOneDay(next)
  const label = span === 'quarter' ? 'fictional quarter (12 compressed market days)' : span
  const note = `Simulated one ${label}. Tick ${next.economyTick}. ${next.economyCondition}. Prices, wages, trade, and the co-op reserve updated. ${WORLD_ECONOMY_BANNER}`
  return { world: next, note }
}

export function fixShortage<T extends WorldEconomyWorld>(world: T, good: EconomyGood): { world?: T; error?: string; note?: string } {
  if (!ECONOMY_GOODS.includes(good)) return { error: 'Choose a fictional good or service.' }
  const tradeGood = TRADE_GOOD[good]
  const closed = tradeGood ? (world.tradeRoutes ?? []).find((route) => route.good === tradeGood && (!route.open || route.embargo)) : undefined
  if (closed) {
    const opened = openTradeRoute(world, closed.id, Math.min(closed.tariff, 8), false)
    if (opened.world) return { world: snapshot({ ...opened.world, economyBoosts: { ...world.economyBoosts, [good]: boostOf(world, good) + 3 } }, opened.note), note: `Opened a fictional trade route to ease the ${good} shortage. ${WORLD_ECONOMY_BANNER}` }
  }
  const settlements = settlementsInScope(world)
  const country = (world.fictionalCountries ?? []).find((item) => settlements.some((settlement) => item.settlementIds.includes(settlement.id)))
  const upgrade: UpgradeId | '' = good === 'Clean Water' ? 'water' : good === 'Solar & Electricity' ? 'solar' : good === 'Food & Produce' || good === 'Dining & Hospitality' ? 'flight' : good === 'Education & Tech Kits' ? 'school' : ''
  if (country && upgrade) {
    const applied = applyCountryUpgrade(world as T & CountryWorld, country.id, upgrade)
    if (applied.world) return { world: snapshot({ ...(applied.world as T), economyBoosts: { ...world.economyBoosts, [good]: boostOf(world, good) + 4 } }, applied.note), note: `${applied.note} ${good} supply rose. ${WORLD_ECONOMY_BANNER}` }
  }
  const job = (world.careerOpenings ?? []).find((item) => item.status === 'open' && item.title === HIRE_TITLE[good])
  const worker = settlements.flatMap((item) => item.residents).find((resident) => resident.id !== 'owen-vane' && !(world.careerOpenings ?? []).some((opening) => opening.assigneeId === resident.id && opening.status === 'filled'))
  if (job && worker) {
    const hired = assignCareer(world as T & CareerWorld, job.id, worker.id, job.remote ? 'remote' : 'shuttle')
    if (hired.world) return { world: snapshot({ ...(hired.world as T), economyBoosts: { ...world.economyBoosts, [good]: boostOf(world, good) + 2 } }, hired.note), note: `Hired ${worker.name} as ${job.title} to ease the ${good} shortage. ${WORLD_ECONOMY_BANNER}` }
  }
  if (tradeGood && settlements.length >= 1) {
    const fromId = settlements.find((item) => item.id === 'brambleford')?.id ?? settlements[0].id
    const toId = world.activeSettlementId === fromId ? (world.settlements.find((item) => item.id !== fromId)?.id ?? fromId) : world.activeSettlementId
    if (fromId !== toId) {
      const created = createTradeRoute(world, { fromId, toId, mode: good === 'Transit & Air Travel' || good === 'Spaceport Payloads' ? 'Cargo Hopper Plane' : 'Highway & Bridge', good: tradeGood })
      if (created.world) return { world: snapshot({ ...created.world, economyBoosts: { ...world.economyBoosts, [good]: boostOf(world, good) + 3 } }, created.note), note: `Created a fictional supply route for ${good}. ${WORLD_ECONOMY_BANNER}` }
    }
  }
  const credits = world.economy.regionalCredits ?? 80
  if (credits < 4) return { error: 'Not enough virtual credits to fund that fictional shortage fix.' }
  const note = `Built a local fictional ${good} supply boost with virtual credits. ${WORLD_ECONOMY_BANNER}`
  return {
    world: snapshot({
      ...world,
      economy: { ...world.economy, regionalCredits: credits - 4 },
      economyBoosts: { ...world.economyBoosts, [good]: boostOf(world, good) + 5 },
      stewardship: {
        ...world.stewardship,
        food: good === 'Food & Produce' || good === 'Dining & Hospitality' ? clamp(world.stewardship.food + 3) : world.stewardship.food,
        water: good === 'Clean Water' ? clamp(world.stewardship.water + 3) : world.stewardship.water,
      },
    }, note),
    note,
  }
}

export function fundCoopProject<T extends WorldEconomyWorld>(world: T, project: CoopProject): { world?: T; error?: string; note?: string } {
  if (!COOP_PROJECTS.includes(project)) return { error: 'Choose a fictional co-op project.' }
  const reserve = world.economyCoopReserve ?? 24
  if (reserve < 8) return { error: 'The virtual community co-op needs at least 8 virtual credits.' }
  const labels = { bridges: 'local bridges', solar: 'solar upgrades', schools: 'school kits', water: 'clean-water upgrades' }
  const note = `The Virtual Community Savings Co-op funded ${labels[project]} with 8 virtual credits. Educational reserve math only. ${WORLD_ECONOMY_BANNER}`
  const boostGood: EconomyGood = project === 'solar' ? 'Solar & Electricity' : project === 'schools' ? 'Education & Tech Kits' : project === 'water' ? 'Clean Water' : 'Housing & Timber'
  return {
    world: snapshot({
      ...world,
      economyCoopReserve: round1(reserve - 8),
      economyCoopFunded: project,
      economyBoosts: { ...world.economyBoosts, [boostGood]: boostOf(world, boostGood) + 4 },
      stewardship: {
        ...world.stewardship,
        water: project === 'water' ? clamp(world.stewardship.water + 2) : world.stewardship.water,
        harmony: clamp(world.stewardship.harmony + 1),
      },
      economyLedger: [ledgerEntry(world, 'coop', note), ...(world.economyLedger ?? [])].slice(0, MAX_LEDGER),
    }, note),
    note,
  }
}

export function spendHousehold<T extends WorldEconomyWorld>(world: T, householdId: string, action: HouseholdSpend): { world?: T; error?: string; note?: string } {
  if (!HOUSEHOLD_SPENDS.includes(action)) return { error: 'Choose a fictional household action.' }
  const ledger = (world.economyHouseholds ?? []).find((item) => item.householdId === householdId) ?? householdLedgers(world, world.settlements, measureGoods(world)).find((item) => item.householdId === householdId)
  if (!ledger) return { error: 'Choose a fictional household.' }
  const cost = action === 'upgrade' ? 6 : 4
  if (ledger.savings < cost) return { error: 'That fictional household does not have enough virtual savings yet.' }
  if (action === 'pantry') {
    const church = (world.churches ?? []).find((item) => world.settlements.some((settlement) => settlement.id === item.settlementId && settlement.households.some((household) => household.id === householdId)))
      ?? (world.churches ?? [])[0]
    if (church) {
      const driven = runChurchAction(world as T & ChurchWorld, church.id, 'Host Food & Water Pantry Drive')
      if (driven.world) {
        const note = `${ledger.name} contributed virtual savings to a community pantry drive. ${driven.note}`
        return { world: snapshot({ ...(driven.world as T), mood: setMood(world.mood, 'Inspired', note.slice(0, 180)) }, note), note }
      }
    }
  }
  const note = action === 'upgrade'
    ? `${ledger.name} used virtual savings for a sample home upgrade. Mood rose. No real purchase.`
    : action === 'trip'
      ? `${ledger.name} set aside virtual savings for a fictional local trip. No real ticket was sold.`
      : `${ledger.name} contributed virtual savings to a community pantry. No real donation was collected.`
  const taxed = chargeWithTax(world as T & TaxWorld, {
    kind: action === 'upgrade' ? 'Land, Construction & Asset Purchase Fee' : action === 'trip' ? 'Transit, Fuel/Charge & Air Travel Fee' : 'Sales & Dining Tax',
    subtotal: cost,
    settlementId: world.activeSettlementId,
    label: note,
    payer: 'regional',
    exempt: action === 'pantry' ? 'pantry' : undefined,
  })
  if (taxed.error || !taxed.world) return { error: taxed.error || 'Not enough virtual credits for that taxed household action.' }
  return {
    world: snapshot({
      ...(taxed.world as T),
      economyHouseholdFocus: householdId,
      communitySpirit: clamp((world.communitySpirit ?? 64) + 1),
      mood: setMood(world.mood, 'Inspired', note.slice(0, 180)),
      economyLedger: [ledgerEntry(world, 'household', `${note} ${taxed.note ?? ''}`), ...(world.economyLedger ?? [])].slice(0, MAX_LEDGER),
    }, note),
    note: `${note} ${taxed.note ?? ''} ${WORLD_ECONOMY_BANNER}`,
  }
}

export function comparisonRows(world: WorldEconomyWorld): { name: string; gdpPerResident: number; currency: string; taxRate: number; openJobs: number; water: number; solar: number; tradeBalance: number }[] {
  const rows: { name: string; gdpPerResident: number; currency: string; taxRate: number; openJobs: number; water: number; solar: number; tradeBalance: number }[] = []
  const add = (name: string, settlements: Settlement[], currencyPlace: string, taxId: string, water: number, solar: number) => {
    const overview = measureOverview({ ...world, economyScope: 'globe' }, settlements)
    const residents = Math.max(1, settlements.reduce((sum, item) => sum + item.residents.length, 0))
    const currency = currencyForPlace(world, currencyPlace)
    const jobs = scopeJobs(world, settlements)
    rows.push({
      name,
      gdpPerResident: round1(overview.gdp / residents),
      currency: currency ? `${currency.symbol} ${currency.name} · ${currency.rate.toFixed(2)}` : 'Brightvane Sol · 1.00',
      taxRate: taxRate(world, taxId),
      openJobs: jobs.filter((job) => job.status === 'open').length,
      water,
      solar,
      tradeBalance: overview.tradeBalance,
    })
  }
  const home = world.settlements.filter(isHomeRegion)
  add('Brightvane Region', home, 'brightvane', 'brightvane', world.stewardship.water, clamp(30 + home.reduce((sum, item) => sum + tileCount(item.tiles, ['solar']), 0) * 8))
  for (const country of world.fictionalCountries ?? []) {
    const settlements = world.settlements.filter((item) => country.settlementIds.includes(item.id))
    add(country.name, settlements, settlements[0]?.id ?? country.id, settlements[0]?.id ?? 'brightvane', country.meters.water, country.meters.power)
  }
  for (const state of world.fictionalStates ?? []) {
    const settlements = world.settlements.filter((item) => state.settlementIds.includes(item.id))
    if (!settlements.length) continue
    add(state.name, settlements, settlements[0].id, settlements[0].id, world.stewardship.water, clamp(30 + settlements.reduce((sum, item) => sum + tileCount(item.tiles, ['solar']), 0) * 6))
  }
  return rows.slice(0, 16)
}

export function productionChains(world: WorldEconomyWorld): { title: string; detail: string }[] {
  const foodRoute = (world.tradeRoutes ?? []).find((route) => route.id === 'route-bv-bramble')
  const solarRoute = (world.tradeRoutes ?? []).find((route) => route.id === 'route-quarry-solar')
  const craftRoute = (world.tradeRoutes ?? []).find((route) => route.id === 'route-spindle-sea')
  return [
    { title: 'Brambleford Orchards → Restaurants & Markets', detail: foodRoute?.open && !foodRoute.embargo ? `Open highway trade, surplus ${foodRoute.surplus}.` : 'Route paused. Dining supply tightens until trade reopens.' },
    { title: 'High-Desert Solar → Towns, Schools & EV Shuttles', detail: solarRoute?.open && !solarRoute.embargo ? `Solar route open from Quarryfen, surplus ${solarRoute.surplus}.` : 'Quarryfen solar route is closed. Local arrays still feed a smaller share.' },
    { title: 'Timber & Crafts → Homes & Bridges', detail: craftRoute?.open && !craftRoute.embargo ? `Spindlebay craft route open, surplus ${craftRoute.surplus}.` : 'Craft imports are paused. Local workshops cover part of the housing demand.' },
    { title: 'VaneOrbit Launches → Satellite & Science Kits', detail: `${(world.launchHistory ?? []).length} fictional launches and ${(world.schools ?? []).length} schools share sample science kits.` },
  ]
}

export function activeCurrencyLabel(world: WorldEconomyWorld): string {
  const settlement = settlementsInScope(world)[0]
  const currency: FictionalCurrency | undefined = currencyForPlace(world, settlement?.id ?? world.activeSettlementId)
  return currency ? `${currency.symbol} ${currency.name} · stability ${currency.stability}` : 'Brightvane Sol'
}

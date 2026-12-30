import { findPii } from './pii'
import { ensureCareers, seedSettlementJobs } from './careers'
import { clampAlignment } from './drama'
import { createCustomSettlement, MAX_SETTLEMENTS, type RegionWorld, type SettlementBiome } from './settlements'
import { setMood } from './mood'
import { chargeWithTax, type TaxWorld } from './worldTax'
import type { MoodState } from './mood'
import type { CareerOpening } from './careers'
import type { FictionalState } from './states'
import type { Settlement } from './settlements'

export const STRATEGY_BANNER = 'Fictional Simulation — Virtual Credits Only. Not real money, crypto, banking, legal advice, or government authority. Non-violent civic strategy only.'
export const GOODS = ['Food & Orchards', 'Clean Water', 'Solar Energy', 'Timber & Building Kits', 'Crafts & Goods', 'Science & School Kits'] as const
export type GoodId = (typeof GOODS)[number]
export const TRADE_MODES = ['Highway & Bridge', 'Sea Port', 'Cargo Hopper Plane'] as const
export type TradeMode = (typeof TRADE_MODES)[number]
export const BYLAW_EXAMPLES = ['Solar Roof Standard', 'Crosswalk & 20 mph School Zone', 'Dog Park Leash Rule', 'Quiet Hours', 'Park Tree-Protection Rule', 'Clean-Water Reserve Rule', 'Fair Market Fee Cap', 'Festival Day Holiday'] as const
export const TAX_KEYS = ['Local Sales/Market Fee', 'Property/Land Care Levy', 'Transit/Airport Fee', 'Green-Energy Credit/Rebate'] as const
export type TaxKey = (typeof TAX_KEYS)[number]
export const BUDGET_KEYS = ['Schools', 'Parks & Dog Parks', 'Roads & Bridges', 'Clean Water & Solar', 'Community Safety', 'Developing-Nation Grants', 'Savings Reserve'] as const
export type BudgetKey = (typeof BUDGET_KEYS)[number]
export const DISPUTE_KINDS = ['Territorial Claim Dispute', 'Tariff / Trade Standoff', 'Temporary Trade Embargo', 'Civic Influence Contest'] as const
export type DisputeKind = (typeof DISPUTE_KINDS)[number]
export const RESOLUTIONS = ['Treaty Vote', 'Economic Offer (Virtual Credits)', 'Shared-Use Park Charter', 'Alliance Mediation', 'Civic Hearing'] as const
export type Resolution = (typeof RESOLUTIONS)[number]
export const STABILITY = ['Stable', 'Tight', 'Fast-Growing'] as const
export type Stability = (typeof STABILITY)[number]

export type FrontierParcel = {
  id: string
  name: string
  biome: SettlementBiome
  terrain: string
  lat: number
  lon: number
  stateId: string
  status: 'unclaimed' | 'claimed' | 'shared'
  claimedBy: string
  settlementId: string
}

export type LandTreaty = { id: string; parcelId: string; a: string; b: string; kind: 'Land Swap' | 'Shared Corridor' | 'Border Treaty'; note: string; at: number }
export type StrategyMeters = { safety: number; canopy: number; cleanliness: number }
export type CivicDispute = { id: string; kind: DisputeKind; parcelId: string; fromId: string; toId: string; tension: number; status: 'open' | 'resolved'; resolution: '' | Resolution; note: string; at: number }
export type TradeRoute = { id: string; fromId: string; toId: string; mode: TradeMode; good: GoodId; open: boolean; tariff: number; embargo: boolean; surplus: number }
export type Bylaw = { id: string; councilId: string; title: string; status: 'draft' | 'enacted' | 'repealed'; votesYes: number; votesNo: number; custom: boolean }
export type TaxBook = { councilId: string; rates: Record<TaxKey, number>; budget: Record<BudgetKey, number>; revenue: number }
export type FictionalCurrency = { id: string; placeId: string; name: string; symbol: string; rate: number; mint: number; reserve: number; stability: Stability }

export type StrategyWorld = {
  settlements: Settlement[]
  activeSettlementId: string
  regionRoutes: RegionWorld['regionRoutes']
  fictionalStates?: FictionalState[]
  careerOpenings?: CareerOpening[]
  alignments?: { id: string; kind: string; score: number; traits: string[]; rivalId: string }[]
  councilFocus?: string
  fictionalCountries?: { id: string; name: string }[]
  strategyMeters?: StrategyMeters
  economy: { regionalCredits?: number; townCredits?: number }
  stewardship: { water: number; food: number; harmony: number }
  communitySpirit?: number
  mood: MoodState
  dramaMode?: string
  dramaLog?: { at: number; text: string }[]
  strategyReady?: boolean
  frontierParcels?: FrontierParcel[]
  landTreaties?: LandTreaty[]
  civicDisputes?: CivicDispute[]
  tradeRoutes?: TradeRoute[]
  bylaws?: Bylaw[]
  taxBooks?: TaxBook[]
  currencies?: FictionalCurrency[]
  strategyFocus?: string
}

const BLOCKED = /\b(weapon|weapons|war|army|armies|invasion|invade|bomb|bombing|casualty|casualties|combat|military|missile|crypto|bitcoin|ethereum|robinhood|bank account|irs)\b/i
const MAX_PARCELS = 16
const MAX_ROUTES = 24
const MAX_BYLAWS = 40
const MAX_DISPUTES = 16
const MAX_CURRENCIES = 16

const PARCELS: Omit<FrontierParcel, 'status' | 'claimedBy' | 'settlementId'>[] = [
  { id: 'meadowvale-tract', name: 'Meadowvale Tract', biome: 'Valley', terrain: 'Valley meadow', lat: 18.55, lon: -33.85, stateId: 'sunbasin' },
  { id: 'suntract-flats', name: 'Suntract Flats', biome: 'High-Desert Solar', terrain: 'Desert solar tract', lat: 19.15, lon: -32.75, stateId: 'sunbasin' },
  { id: 'highpass-notch', name: 'Highpass Notch', biome: 'Mountain', terrain: 'Mountain pass', lat: 19.35, lon: -33.65, stateId: 'highvane-highlands' },
  { id: 'lantern-cove', name: 'Lantern Cove', biome: 'Coastal', terrain: 'Coastal cove', lat: 17.45, lon: -32.15, stateId: 'coastwind' },
  { id: 'reedisle-shallows', name: 'Reedisle Shallows', biome: 'River', terrain: 'Delta island', lat: 9.55, lon: -36.05, stateId: 'reedbridge-province' },
  { id: 'steppewell-bench', name: 'Steppewell Bench', biome: 'Desert Oasis', terrain: 'Desert solar tract', lat: 25.35, lon: -27.85, stateId: 'wellspring-province' },
]

function starterCurrency(placeId: string, name: string, symbol: string, rate: number): FictionalCurrency {
  return { id: `cur-${placeId}`, placeId, name, symbol, rate, mint: 40, reserve: 60, stability: 'Stable' }
}

function starterTax(councilId: string): TaxBook {
  return {
    councilId,
    rates: { 'Local Sales/Market Fee': 6, 'Property/Land Care Levy': 4, 'Transit/Airport Fee': 3, 'Green-Energy Credit/Rebate': 2 },
    budget: { Schools: 18, 'Parks & Dog Parks': 12, 'Roads & Bridges': 16, 'Clean Water & Solar': 18, 'Community Safety': 10, 'Developing-Nation Grants': 12, 'Savings Reserve': 14 },
    revenue: 42,
  }
}

function starterRoutes(): TradeRoute[] {
  return [
    { id: 'route-bv-bramble', fromId: 'brightvane', toId: 'brambleford', mode: 'Highway & Bridge', good: 'Food & Orchards', open: true, tariff: 4, embargo: false, surplus: 12 },
    { id: 'route-spindle-sea', fromId: 'spindlebay', toId: 'brightvane', mode: 'Sea Port', good: 'Crafts & Goods', open: true, tariff: 6, embargo: false, surplus: 8 },
    { id: 'route-quarry-solar', fromId: 'quarryfen', toId: 'brightvane', mode: 'Highway & Bridge', good: 'Solar Energy', open: false, tariff: 2, embargo: false, surplus: 15 },
    { id: 'route-reef-cargo', fromId: 'brightvane', toId: 'reefmarket', mode: 'Cargo Hopper Plane', good: 'Science & School Kits', open: false, tariff: 8, embargo: false, surplus: 5 },
  ]
}

export function strategyTextProblem(text: unknown, max = 60): string {
  if (typeof text !== 'string' || !text.trim() || text.trim().length > max) return 'Enter a short fictional name or rule.'
  const trimmed = text.trim()
  if (findPii(trimmed).length) return 'Keep fictional civic text free of personal data.'
  if (BLOCKED.test(trimmed)) return 'Use peaceful fictional civic language only. No weapons, war, real crypto, or real banking.'
  return ''
}

function revenueFor(book: TaxBook): number {
  const gross = book.rates['Local Sales/Market Fee'] + book.rates['Property/Land Care Levy'] + book.rates['Transit/Airport Fee']
  return Math.max(0, Math.min(100, Math.round(gross * 2.2 - book.rates['Green-Energy Credit/Rebate'] * 1.4)))
}

function stabilityFor(currency: Pick<FictionalCurrency, 'mint' | 'reserve' | 'rate'>): Stability {
  if (currency.mint > currency.reserve + 15 || currency.rate > 2.4) return 'Fast-Growing'
  if (currency.reserve > currency.mint + 20 || currency.rate < 0.6) return 'Tight'
  return 'Stable'
}

export function currencyForPlace(world: StrategyWorld, settlementId: string): FictionalCurrency | undefined {
  const settlement = world.settlements.find((item) => item.id === settlementId)
  const country = settlement?.country
  return (world.currencies ?? []).find((item) => item.placeId === settlementId)
    ?? (world.currencies ?? []).find((item) => item.name === 'Quarryfen Volt' && settlementId === 'quarryfen')
    ?? (world.currencies ?? []).find((item) => country && item.placeId === country)
    ?? (world.currencies ?? []).find((item) => item.placeId === 'brightvane-region')
}

export function convertCredits(world: StrategyWorld, amount: number, settlementId = world.activeSettlementId): string {
  const currency = currencyForPlace(world, settlementId)
  if (!currency) return `${amount} virtual credits`
  const local = amount * currency.rate
  return `${amount} virtual credits · ${local.toFixed(1)} ${currency.symbol} ${currency.name}`
}

export function ensureStrategy<T extends StrategyWorld>(world: T): T {
  const parcels = (Array.isArray(world.frontierParcels) ? world.frontierParcels.filter((item) => !parcelProblem(item)) : []).slice(0, MAX_PARCELS)
  if (world.strategyReady !== true) {
    for (const spec of PARCELS) {
      if (!parcels.some((item) => item.id === spec.id)) parcels.push({ ...spec, status: 'unclaimed', claimedBy: '', settlementId: '' })
    }
  }
  const repaired = parcels.map((parcel) => parcel.settlementId && !world.settlements.some((item) => item.id === parcel.settlementId) ? { ...parcel, status: 'unclaimed' as const, claimedBy: '', settlementId: '' } : parcel)
  const routes = (Array.isArray(world.tradeRoutes) ? world.tradeRoutes.filter((item) => !routeProblem(item)) : [])
  if (world.strategyReady !== true) {
    for (const route of starterRoutes()) if (!routes.some((item) => item.id === route.id)) routes.push(route)
  }
  const currencies = (Array.isArray(world.currencies) ? world.currencies.filter((item) => !currencyProblem(item)) : [])
  if (world.strategyReady !== true) {
    const seeds = [
      starterCurrency('brightvane-region', 'Brightvane Sol', 'BV$', 1),
      starterCurrency('quarryfen', 'Quarryfen Volt', 'QV⚡', 1.1),
      starterCurrency('Tamarind Republic', 'Tamarind Shell', 'TM¤', 1.4),
      starterCurrency('Kora Plateau', 'Kora Grain', 'KR◈', 1.6),
      starterCurrency('Mirella Delta', 'Mirella Reed', 'MR≈', 1.3),
      starterCurrency('Sunder Steppe', 'Sunder Mark', 'SU◇', 1.8),
    ]
    for (const seed of seeds) if (!currencies.some((item) => item.id === seed.id)) currencies.push(seed)
  }
  const bylaws = (Array.isArray(world.bylaws) ? world.bylaws.filter((item) => !bylawProblem(item)) : [])
  if (world.strategyReady !== true) {
    for (const title of BYLAW_EXAMPLES) {
      if (!bylaws.some((item) => item.councilId === 'brightvane' && item.title === title)) {
        bylaws.push({ id: `bylaw-brightvane-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, councilId: 'brightvane', title, status: 'draft', votesYes: 0, votesNo: 0, custom: false })
      }
    }
  }
  const taxBooks = (Array.isArray(world.taxBooks) ? world.taxBooks.filter((item) => !taxProblem(item)) : [])
  if (!taxBooks.some((item) => item.councilId === 'brightvane')) taxBooks.push(starterTax('brightvane'))
  const focusCouncil = typeof world.councilFocus === 'string' && world.councilFocus ? world.councilFocus : world.activeSettlementId || 'brightvane'
  if (!taxBooks.some((item) => item.councilId === focusCouncil) && taxBooks.length < 24) taxBooks.push(starterTax(focusCouncil))
  if (!bylaws.some((item) => item.councilId === focusCouncil) && bylaws.length + BYLAW_EXAMPLES.length <= MAX_BYLAWS) {
    for (const title of BYLAW_EXAMPLES) {
      bylaws.push({ id: `bylaw-${focusCouncil}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, councilId: focusCouncil, title, status: 'draft', votesYes: 0, votesNo: 0, custom: false })
    }
  }
  const meters = world.strategyMeters && typeof world.strategyMeters.safety === 'number' ? world.strategyMeters : { safety: 62, canopy: 48, cleanliness: 58 }
  return {
    ...world,
    strategyReady: true,
    frontierParcels: repaired,
    landTreaties: Array.isArray(world.landTreaties) ? world.landTreaties.filter((item) => item && typeof item.note === 'string' && (item.kind === 'Land Swap' || item.kind === 'Shared Corridor' || item.kind === 'Border Treaty')).slice(0, 16) : [],
    civicDisputes: Array.isArray(world.civicDisputes) ? world.civicDisputes.filter((item) => !disputeProblem(item)).slice(0, MAX_DISPUTES) : [],
    tradeRoutes: routes.slice(0, MAX_ROUTES),
    bylaws: bylaws.slice(0, MAX_BYLAWS),
    taxBooks: taxBooks.slice(0, 24),
    currencies: currencies.slice(0, MAX_CURRENCIES).map((item) => ({ ...item, stability: stabilityFor(item) })),
    strategyFocus: typeof world.strategyFocus === 'string' ? world.strategyFocus : 'meadowvale-tract',
    strategyMeters: {
      safety: clampMeter(meters.safety),
      canopy: clampMeter(meters.canopy),
      cleanliness: clampMeter(meters.cleanliness),
    },
  }
}

function clampMeter(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)))
}

function bumpCouncils<T extends StrategyWorld>(world: T, ids: string[], delta: number): T['alignments'] {
  return (world.alignments ?? []).map((item) => item.kind === 'council' && ids.includes(item.id) ? { ...item, score: clampAlignment(item.score + delta) } : item)
}

function unlockHamletJobs<T extends StrategyWorld>(world: T, settlementId: string): T {
  const settlement = world.settlements.find((item) => item.id === settlementId)
  if (!settlement) return world
  const openings = [...(world.careerOpenings ?? [])]
  if (openings.some((item) => item.settlementId === settlementId)) return world
  const seeded = seedSettlementJobs(settlement)
  if (openings.length + seeded.length <= 960) return { ...world, careerOpenings: [...openings, ...seeded] }
  const country = settlement.country && settlement.country !== 'Brightvane Region' ? settlement.country : 'Brightvane Region'
  const continent = settlement.continent === 'Fictional' ? 'Fictional' : settlement.country && settlement.country !== 'Brightvane Region' ? (settlement.continent || 'Global') : 'Home Region'
  let moved = 0
  const next = openings.map((job) => {
    if (moved >= seeded.length || job.status !== 'open' || job.assigneeId || job.settlementId === 'brightvane') return job
    const seed = seeded[moved]
    moved += 1
    return { ...job, id: `${seed.id}-${moved}`, title: seed.title, category: seed.category, settlementId, country, continent, wage: seed.wage, remote: seed.remote, custom: false, training: false }
  })
  return { ...world, careerOpenings: next }
}

export function parcelProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A frontier parcel is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || typeof item.name !== 'string' || strategyTextProblem(item.name, 40)) return 'A frontier parcel is not valid.'
  if (typeof item.lat !== 'number' || typeof item.lon !== 'number' || typeof item.stateId !== 'string') return 'A frontier parcel is not valid.'
  if (item.status !== 'unclaimed' && item.status !== 'claimed' && item.status !== 'shared') return 'A frontier parcel is not valid.'
  return ''
}

export function routeProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A trade route is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || typeof item.fromId !== 'string' || typeof item.toId !== 'string') return 'A trade route is not valid.'
  if (!TRADE_MODES.includes(item.mode as TradeMode) || !GOODS.includes(item.good as GoodId)) return 'A trade route is not valid.'
  if (typeof item.tariff !== 'number' || item.tariff < 0 || item.tariff > 50 || typeof item.open !== 'boolean' || typeof item.embargo !== 'boolean') return 'A trade route is not valid.'
  return ''
}

export function bylawProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A bylaw is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || typeof item.councilId !== 'string' || strategyTextProblem(item.title, 80)) return 'A bylaw is not valid.'
  if (item.status !== 'draft' && item.status !== 'enacted' && item.status !== 'repealed') return 'A bylaw is not valid.'
  return ''
}

export function taxProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A tax book is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.councilId !== 'string' || !item.rates || !item.budget || typeof item.revenue !== 'number') return 'A tax book is not valid.'
  const rates = item.rates as Record<string, unknown>
  const budget = item.budget as Record<string, unknown>
  if (TAX_KEYS.some((key) => typeof rates[key] !== 'number' || (rates[key] as number) < 0 || (rates[key] as number) > 25)) return 'A tax rate is not valid.'
  if (BUDGET_KEYS.some((key) => typeof budget[key] !== 'number' || (budget[key] as number) < 0 || (budget[key] as number) > 100)) return 'A budget line is not valid.'
  return ''
}

export function currencyProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A fictional currency is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || typeof item.placeId !== 'string' || strategyTextProblem(item.name, 32)) return 'A fictional currency is not valid.'
  if (typeof item.symbol !== 'string' || !item.symbol.trim() || item.symbol.length > 6 || BLOCKED.test(item.symbol)) return 'A fictional currency symbol is not valid.'
  if (typeof item.rate !== 'number' || item.rate < 0.2 || item.rate > 5) return 'A fictional exchange rate is not valid.'
  if (typeof item.mint !== 'number' || typeof item.reserve !== 'number' || item.mint < 0 || item.mint > 100 || item.reserve < 0 || item.reserve > 100) return 'A fictional mint setting is not valid.'
  return ''
}

export function disputeProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A civic dispute is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || !DISPUTE_KINDS.includes(item.kind as DisputeKind)) return 'A civic dispute is not valid.'
  if (item.status !== 'open' && item.status !== 'resolved') return 'A civic dispute is not valid.'
  if (typeof item.tension !== 'number' || item.tension < 0 || item.tension > 100) return 'A civic dispute is not valid.'
  return ''
}

export function claimLand<T extends StrategyWorld>(world: T, parcelId: string, councilId: string): { world?: T; error?: string; note?: string } {
  const parcel = (world.frontierParcels ?? []).find((item) => item.id === parcelId)
  if (!parcel || parcel.status !== 'unclaimed') return { error: 'Choose an unclaimed fictional frontier parcel.' }
  if (world.settlements.length >= MAX_SETTLEMENTS) return { error: 'The fictional world already has the maximum number of settlements.' }
  const created = createCustomSettlement(world as unknown as RegionWorld, { name: `${parcel.name} Hamlet`, kind: 'Village', biome: parcel.biome, theme: 'Balanced', connectTo: world.activeSettlementId })
  if (created.error || !created.world) return { error: created.error || 'Could not settle that fictional parcel.' }
  const settlement = created.world.settlements[created.world.settlements.length - 1]
  const settlements = created.world.settlements.map((item) => item.id === settlement.id ? { ...item, lat: parcel.lat, lon: parcel.lon, livability: Math.min(100, (item.livability ?? 58) + 4), description: `Fictional starter camp and hamlet on ${parcel.terrain}. Housing, resources, and local jobs unlocked. Local simulation only.` } : item)
  const states = (world.fictionalStates ?? []).map((state) => state.id === parcel.stateId && !state.settlementIds.includes(settlement.id) ? { ...state, settlementIds: [...state.settlementIds, settlement.id] } : state)
  const claimed = {
    ...world,
    settlements,
    regionRoutes: created.world.regionRoutes,
    fictionalStates: states,
    frontierParcels: (world.frontierParcels ?? []).map((item) => item.id === parcelId ? { ...item, status: 'claimed' as const, claimedBy: councilId, settlementId: settlement.id } : item),
    stewardship: { ...world.stewardship, food: Math.min(100, world.stewardship.food + 2), water: Math.min(100, world.stewardship.water + 2) },
    communitySpirit: Math.min(100, (world.communitySpirit ?? 64) + 2),
    strategyFocus: parcelId,
  }
  const next = unlockHamletJobs(ensureCareers(claimed as T & Parameters<typeof ensureCareers>[0]) as T, settlement.id)
  const taxed = chargeWithTax(next as T & TaxWorld, { kind: 'Land, Construction & Asset Purchase Fee', subtotal: 8, settlementId: world.activeSettlementId, label: `Land claim fee for ${parcel.name}`, payer: 'regional' })
  const jobs = (next.careerOpenings ?? []).filter((item) => item.settlementId === settlement.id).length
  const note = `Claimed fictional ${parcel.name} and settled ${settlement.name} in a fictional state or province. Housing, resources, and ${jobs} local jobs unlocked. ${taxed.note ?? ''} ${STRATEGY_BANNER}`
  return { note, world: (taxed.world ?? next) as T }
}

export function negotiateLand<T extends StrategyWorld>(world: T, parcelId: string, neighborId: string, kind: LandTreaty['kind']): { world?: T; error?: string; note?: string } {
  const parcel = (world.frontierParcels ?? []).find((item) => item.id === parcelId)
  const neighbor = world.settlements.find((item) => item.id === neighborId)
  if (!parcel || !neighbor) return { error: 'Choose a fictional parcel and a neighboring council.' }
  const treaty: LandTreaty = { id: `treaty-${parcelId}-${Date.now().toString(36)}`, parcelId, a: world.activeSettlementId, b: neighborId, kind, note: `${kind} for fictional ${parcel.name} with ${neighbor.name}. Shared civic use only.`, at: Date.now() }
  const note = `${treaty.note} ${STRATEGY_BANNER}`
  return {
    note,
    world: {
      ...world,
      frontierParcels: (world.frontierParcels ?? []).map((item) => item.id === parcelId ? { ...item, status: item.status === 'unclaimed' ? 'shared' : item.status } : item),
      landTreaties: [treaty, ...(world.landTreaties ?? [])].slice(0, 16),
      stewardship: { ...world.stewardship, harmony: Math.min(100, world.stewardship.harmony + 2) },
    },
  }
}

export function openTradeRoute<T extends StrategyWorld>(world: T, routeId: string, tariff: number, embargo: boolean): { world?: T; error?: string; note?: string } {
  const route = (world.tradeRoutes ?? []).find((item) => item.id === routeId)
  if (!route) return { error: 'Choose a fictional trade route.' }
  if (tariff < 0 || tariff > 50) return { error: 'Tariff must stay between 0 and 50 percent.' }
  const credits = world.economy.regionalCredits ?? 80
  const gain = embargo ? 0 : Math.max(1, Math.round(route.surplus * (1 - tariff / 100)))
  const note = `${embargo ? 'Paused' : 'Opened'} fictional ${route.mode} trade for ${route.good}. Tariff ${tariff}%. Virtual treasury ${embargo ? 'held' : `gained ${gain}`}. Local prices and council alignment updated. ${STRATEGY_BANNER}`
  const opened = {
    ...world,
    tradeRoutes: (world.tradeRoutes ?? []).map((item) => item.id === routeId ? { ...item, open: !embargo, tariff, embargo, surplus: embargo ? item.surplus : Math.max(1, item.surplus + (tariff > 25 ? -1 : 1)) } : item),
    economy: { ...world.economy, regionalCredits: Math.min(100000, credits + gain) },
    alignments: bumpCouncils(world, [route.fromId, route.toId], embargo || tariff >= 30 ? -4 : 2),
  }
  if (embargo || gain <= 0) return { note, world: opened }
  const taxed = chargeWithTax(opened as T & TaxWorld, { kind: 'Trade & Tariff Duty', subtotal: gain, settlementId: route.fromId, label: `Trade duty on ${route.good}`, payer: 'regional' })
  return { note: `${note} ${taxed.note ?? ''}`.trim(), world: (taxed.world ?? opened) as T }
}

export function createTradeRoute<T extends StrategyWorld>(world: T, input: { fromId: string; toId: string; mode: TradeMode; good: GoodId }): { world?: T; error?: string; note?: string } {
  if (!TRADE_MODES.includes(input.mode) || !GOODS.includes(input.good)) return { error: 'Choose a fictional trade mode and good.' }
  if (input.fromId === input.toId) return { error: 'Choose two different fictional towns or countries.' }
  if (!world.settlements.some((item) => item.id === input.fromId) || !world.settlements.some((item) => item.id === input.toId)) return { error: 'Choose fictional settlements already on the map.' }
  if ((world.tradeRoutes ?? []).length >= MAX_ROUTES) return { error: 'The fictional trade route list is full.' }
  const route: TradeRoute = { id: `route-${Date.now().toString(36)}`, fromId: input.fromId, toId: input.toId, mode: input.mode, good: input.good, open: true, tariff: 4, embargo: false, surplus: 6 }
  const note = `Created fictional ${route.mode} route for ${route.good}. ${STRATEGY_BANNER}`
  return { note, world: { ...world, tradeRoutes: [route, ...(world.tradeRoutes ?? [])] } }
}

export function draftBylaw<T extends StrategyWorld>(world: T, councilId: string, title: string): { world?: T; error?: string; note?: string } {
  const problem = strategyTextProblem(title, 80)
  if (problem) return { error: problem }
  if ((world.bylaws ?? []).length >= MAX_BYLAWS) return { error: 'The fictional bylaw list is full.' }
  const bylaw: Bylaw = { id: `bylaw-${Date.now().toString(36)}`, councilId, title: title.trim(), status: 'draft', votesYes: 0, votesNo: 0, custom: true }
  return { note: `Drafted fictional bylaw ${bylaw.title}. ${STRATEGY_BANNER}`, world: { ...world, bylaws: [bylaw, ...(world.bylaws ?? [])] } }
}

export function voteBylaw<T extends StrategyWorld>(world: T, bylawId: string, yes: boolean): { world?: T; error?: string; note?: string } {
  const bylaw = (world.bylaws ?? []).find((item) => item.id === bylawId)
  if (!bylaw || bylaw.status === 'repealed') return { error: 'Choose a fictional bylaw to vote on.' }
  const next = { ...bylaw, votesYes: bylaw.votesYes + (yes ? 1 : 0), votesNo: bylaw.votesNo + (yes ? 0 : 1) }
  return { note: `Recorded a fictional ${yes ? 'Yes' : 'No'} vote on ${bylaw.title}.`, world: { ...world, bylaws: (world.bylaws ?? []).map((item) => item.id === bylawId ? next : item) } }
}

export function enactBylaw<T extends StrategyWorld>(world: T, bylawId: string): { world?: T; error?: string; note?: string } {
  const bylaw = (world.bylaws ?? []).find((item) => item.id === bylawId)
  if (!bylaw) return { error: 'Choose a fictional bylaw to enact.' }
  const meters = world.strategyMeters ?? { safety: 62, canopy: 48, cleanliness: 58 }
  const title = bylaw.title
  const nextMeters = {
    safety: clampMeter(meters.safety + (/school|crosswalk|quiet|safety/i.test(title) ? 3 : 1)),
    canopy: clampMeter(meters.canopy + (/tree|park|solar|canopy/i.test(title) ? 3 : 0)),
    cleanliness: clampMeter(meters.cleanliness + (/water|clean|leash|park/i.test(title) ? 3 : 1)),
  }
  const books = (world.taxBooks ?? []).map((book) => book.councilId === bylaw.councilId ? { ...book, revenue: Math.min(100, book.revenue + (/fee|tax|market/i.test(title) ? 2 : 1)) } : book)
  const note = `Enacted fictional bylaw ${bylaw.title}. Safety ${nextMeters.safety}, canopy ${nextMeters.canopy}, cleanliness ${nextMeters.cleanliness}. ${STRATEGY_BANNER}`
  return {
    note,
    world: {
      ...world,
      bylaws: (world.bylaws ?? []).map((item) => item.id === bylawId ? { ...item, status: 'enacted' } : item),
      strategyMeters: nextMeters,
      taxBooks: books,
      alignments: bumpCouncils(world, [bylaw.councilId], 2),
      stewardship: { ...world.stewardship, harmony: Math.min(100, world.stewardship.harmony + 1), water: Math.min(100, world.stewardship.water + (title.includes('Water') ? 2 : 0)) },
      communitySpirit: Math.min(100, (world.communitySpirit ?? 64) + 1),
      settlements: world.settlements.map((item) => item.id === world.activeSettlementId ? { ...item, livability: Math.min(100, (item.livability ?? 60) + 1) } : item),
      mood: setMood(world.mood, 'Curious', note),
    },
  }
}

export function repealBylaw<T extends StrategyWorld>(world: T, bylawId: string): { world?: T; error?: string; note?: string } {
  const bylaw = (world.bylaws ?? []).find((item) => item.id === bylawId)
  if (!bylaw || bylaw.status !== 'enacted') return { error: 'Choose an enacted fictional bylaw to repeal.' }
  const meters = world.strategyMeters ?? { safety: 62, canopy: 48, cleanliness: 58 }
  const note = `Repealed fictional bylaw ${bylaw.title}. ${STRATEGY_BANNER}`
  return {
    note,
    world: {
      ...world,
      bylaws: (world.bylaws ?? []).map((item) => item.id === bylawId ? { ...item, status: 'repealed' } : item),
      strategyMeters: { safety: clampMeter(meters.safety - 1), canopy: clampMeter(meters.canopy - 1), cleanliness: clampMeter(meters.cleanliness - 1) },
    },
  }
}

export function saveTaxes<T extends StrategyWorld>(world: T, councilId: string, rates: Record<TaxKey, number>, budget: Record<BudgetKey, number>): { world?: T; error?: string; note?: string } {
  if (TAX_KEYS.some((key) => rates[key] < 0 || rates[key] > 25)) return { error: 'Virtual tax rates must stay between 0 and 25 percent.' }
  const book: TaxBook = { councilId, rates, budget, revenue: 0 }
  book.revenue = revenueFor(book)
  const high = TAX_KEYS.filter((key) => key !== 'Green-Energy Credit/Rebate').some((key) => rates[key] >= 18)
  const funded = BUDGET_KEYS.reduce((sum, key) => sum + budget[key], 0) >= 70
  const note = `Saved fictional treasury rates. Collected virtual revenue ${book.revenue}. ${high ? 'Higher fees lowered sample citizen mood.' : funded ? 'A well-funded budget raised sample livability.' : 'Budget saved.'} ${STRATEGY_BANNER}`
  const books = [...(world.taxBooks ?? []).filter((item) => item.councilId !== councilId), book]
  return {
    note,
    world: {
      ...world,
      taxBooks: books,
      mood: setMood(world.mood, high ? 'Concerned' : 'Curious', note),
      communitySpirit: Math.max(0, Math.min(100, (world.communitySpirit ?? 64) + (high ? -2 : funded ? 2 : 0))),
      stewardship: { ...world.stewardship, harmony: Math.min(100, world.stewardship.harmony + (funded ? 1 : 0)), water: Math.min(100, world.stewardship.water + (budget['Clean Water & Solar'] >= 16 ? 1 : 0)) },
      strategyMeters: {
        safety: clampMeter((world.strategyMeters?.safety ?? 62) + (budget['Community Safety'] >= 10 ? 2 : -1) + (high ? -2 : 0)),
        canopy: clampMeter((world.strategyMeters?.canopy ?? 48) + (budget['Parks & Dog Parks'] >= 12 ? 2 : 0)),
        cleanliness: clampMeter((world.strategyMeters?.cleanliness ?? 58) + (budget['Clean Water & Solar'] >= 16 ? 2 : 0)),
      },
      settlements: world.settlements.map((item) => item.id === world.activeSettlementId ? { ...item, livability: Math.max(0, Math.min(100, (item.livability ?? 60) + (high ? -2 : funded ? 2 : 0))) } : item),
      alignments: bumpCouncils(world, [councilId], high ? -2 : 1),
    },
  }
}

export function saveCurrency<T extends StrategyWorld>(world: T, input: { placeId: string; name: string; symbol: string; rate: number; mint: number; reserve: number }): { world?: T; error?: string; note?: string } {
  const nameProblem = strategyTextProblem(input.name, 32)
  if (nameProblem) return { error: nameProblem }
  if (!input.symbol.trim() || input.symbol.length > 6 || BLOCKED.test(input.symbol)) return { error: 'Choose a short fictional currency symbol.' }
  if (input.rate < 0.2 || input.rate > 5) return { error: 'Starting exchange rate must stay between 0.2 and 5.' }
  const currency: FictionalCurrency = {
    id: `cur-${input.placeId}-${Date.now().toString(36)}`,
    placeId: input.placeId,
    name: input.name.trim(),
    symbol: input.symbol.trim(),
    rate: input.rate,
    mint: Math.max(0, Math.min(100, input.mint)),
    reserve: Math.max(0, Math.min(100, input.reserve)),
    stability: 'Stable',
  }
  currency.stability = stabilityFor(currency)
  const existing = (world.currencies ?? []).filter((item) => item.placeId !== input.placeId)
  if (existing.length >= MAX_CURRENCIES) return { error: 'The fictional currency list is full.' }
  const note = `Saved fictional currency ${currency.name} ${currency.symbol}. Stability ${currency.stability}. Toy math only. ${STRATEGY_BANNER}`
  return { note, world: { ...world, currencies: [currency, ...existing] } }
}

export function launchDispute<T extends StrategyWorld>(world: T, kind: DisputeKind, parcelId: string, rivalId: string): { world?: T; error?: string; note?: string } {
  if (world.dramaMode !== 'Good & Rival Drama') return { error: 'Switch World Drama to Good & Rival Drama to open a non-violent claim dispute or trade standoff.' }
  if (!DISPUTE_KINDS.includes(kind)) return { error: 'Choose a non-violent fictional dispute.' }
  const rival = world.settlements.find((item) => item.id === rivalId)
  if (!rival) return { error: 'Choose a fictional rival council.' }
  const dispute: CivicDispute = { id: `dispute-${Date.now().toString(36)}`, kind, parcelId, fromId: world.activeSettlementId, toId: rivalId, tension: 36, status: 'open', resolution: '', note: `${kind} between fictional councils. Tension rose and joint bonuses paused. No weapons or harm.`, at: Date.now() }
  const note = `${dispute.note} ${STRATEGY_BANNER}`
  const embargo = kind === 'Temporary Trade Embargo' || kind === 'Tariff / Trade Standoff'
  return {
    note,
    world: {
      ...world,
      civicDisputes: [dispute, ...(world.civicDisputes ?? [])].slice(0, MAX_DISPUTES),
      tradeRoutes: (world.tradeRoutes ?? []).map((route) => route.fromId === rivalId || route.toId === rivalId ? { ...route, open: false, embargo: embargo ? true : route.embargo, tariff: kind === 'Tariff / Trade Standoff' ? Math.min(50, route.tariff + 8) : route.tariff } : route),
      alignments: bumpCouncils(world, [world.activeSettlementId, rivalId], -6),
      dramaLog: [{ at: Date.now(), text: note }, ...(world.dramaLog ?? [])].slice(0, 40),
    },
  }
}

export function resolveDispute<T extends StrategyWorld>(world: T, disputeId: string, resolution: Resolution): { world?: T; error?: string; note?: string } {
  const dispute = (world.civicDisputes ?? []).find((item) => item.id === disputeId)
  if (!dispute || dispute.status !== 'open') return { error: 'Choose an open fictional dispute.' }
  if (!RESOLUTIONS.includes(resolution)) return { error: 'Choose a peaceful resolution.' }
  const credits = world.economy.regionalCredits ?? 80
  if (resolution === 'Economic Offer (Virtual Credits)' && credits < 6) return { error: 'Not enough virtual credits for that fictional offer.' }
  const note = `Resolved fictional ${dispute.kind} by ${resolution}. Tension eased. ${STRATEGY_BANNER}`
  return {
    note,
    world: {
      ...world,
      civicDisputes: (world.civicDisputes ?? []).map((item) => item.id === disputeId ? { ...item, status: 'resolved', resolution, tension: Math.max(0, item.tension - 24), note } : item),
      tradeRoutes: (world.tradeRoutes ?? []).map((route) => route.fromId === dispute.toId || route.toId === dispute.toId || route.fromId === dispute.fromId || route.toId === dispute.fromId ? { ...route, open: true, embargo: false } : route),
      economy: { ...world.economy, regionalCredits: resolution === 'Economic Offer (Virtual Credits)' ? credits - 6 : credits },
      stewardship: { ...world.stewardship, harmony: Math.min(100, world.stewardship.harmony + 3) },
      alignments: bumpCouncils(world, [dispute.fromId, dispute.toId], resolution === 'Treaty Vote' || resolution === 'Alliance Mediation' ? 6 : 4),
      mood: setMood(world.mood, 'Inspired', note),
      dramaLog: [{ at: Date.now(), text: note }, ...(world.dramaLog ?? [])].slice(0, 40),
    },
  }
}

export function tradeBalance(world: StrategyWorld): { exports: number; imports: number } {
  const open = (world.tradeRoutes ?? []).filter((route) => route.open && !route.embargo)
  return {
    exports: open.filter((route) => route.fromId === world.activeSettlementId).reduce((sum, route) => sum + route.surplus, 0),
    imports: open.filter((route) => route.toId === world.activeSettlementId).reduce((sum, route) => sum + Math.max(0, route.surplus - route.tariff / 10), 0),
  }
}

export function supplyDemand(world: StrategyWorld): { good: GoodId; supply: number; demand: number; surplus: number }[] {
  return GOODS.map((good) => {
    const routes = (world.tradeRoutes ?? []).filter((route) => route.good === good)
    const supply = routes.filter((route) => route.open && !route.embargo).reduce((sum, route) => sum + route.surplus, 0)
    const demand = routes.reduce((sum, route) => sum + Math.max(2, Math.round(route.surplus * 0.6 + route.tariff / 10)), 0)
    return { good, supply, demand, surplus: supply - demand }
  })
}

export function priceIndex(world: StrategyWorld): number {
  const routes = (world.tradeRoutes ?? []).filter((route) => route.fromId === world.activeSettlementId || route.toId === world.activeSettlementId)
  if (!routes.length) return 0
  const open = routes.filter((route) => route.open && !route.embargo)
  const tariff = (open.length ? open : routes).reduce((sum, route) => sum + route.tariff, 0) / (open.length || routes.length)
  const paused = routes.some((route) => route.embargo || !route.open) ? 4 : 0
  return Math.round(tariff + paused)
}

export function localPrice(world: StrategyWorld, credits: number): number {
  return Math.round(credits * (1 + priceIndex(world) / 100) * 10) / 10
}

export function exchangeTable(world: StrategyWorld): { name: string; symbol: string; rate: number; vsSol: number; stability: Stability }[] {
  const currencies = world.currencies ?? []
  const sol = currencies.find((item) => item.name === 'Brightvane Sol') ?? currencies[0]
  const base = sol?.rate || 1
  return currencies.map((item) => ({ name: item.name, symbol: item.symbol, rate: item.rate, vsSol: Number((item.rate / base).toFixed(2)), stability: item.stability }))
}

export function enactedBylaws(world: StrategyWorld, councilId: string): Bylaw[] {
  return (world.bylaws ?? []).filter((item) => item.councilId === councilId && item.status === 'enacted')
}

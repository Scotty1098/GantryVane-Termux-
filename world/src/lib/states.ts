import { findPii } from './pii'
import { HOUSE_CAPACITY } from './houses'
import { HOME_SETTLEMENT_ID, createCustomSettlement, type RegionWorld, type Settlement, type SettlementBiome } from './settlements'
import { SPACEPORT_ID } from './spaceport'
import type { Airport } from './air'
import type { CareerOpening } from './careers'
import type { FictionalCountry } from './fictionalCountries'
import type { School } from './schools'
import type { AlignmentRecord } from './drama'

export const STATE_BANNER = 'Fictional State / Province — Simulated. Not a real government, seal, flag, or agency.'
export const HOME_COUNTRY_ID = 'brightvane-region'
export const STATE_INITIATIVES = ['State Highway & Bridge Corridor', 'State Park & Dog Run Network', 'State Clean-Water & Solar Grant', 'State Transit/Air Shuttle Pass'] as const
export type StateInitiative = (typeof STATE_INITIATIVES)[number]
export const MAP_LAYERS = ['Neighborhood', 'Town / City', 'State / Province', 'Country', 'Continent / Globe'] as const
export type MapLayer = (typeof MAP_LAYERS)[number]

export type StateLog = { id: string; title: StateInitiative; at: number; note: string }

export type FictionalState = {
  id: string
  name: string
  countryId: string
  specialty: string
  color: string
  hubId: string
  settlementIds: string[]
  budget: number
  custom: boolean
  starter: boolean
  initiatives: StateLog[]
}

export type StateWorld = {
  name: string
  townName: string
  greeting: string
  tiles: RegionWorld['tiles']
  residents: RegionWorld['residents']
  pets: RegionWorld['pets']
  households: RegionWorld['households']
  houses: RegionWorld['houses']
  neighborhoods: RegionWorld['neighborhoods']
  restaurants: RegionWorld['restaurants']
  parks: RegionWorld['parks']
  dogParks: RegionWorld['dogParks']
  roads: RegionWorld['roads']
  bridges: RegionWorld['bridges']
  jobs: RegionWorld['jobs']
  safetyLog: RegionWorld['safetyLog']
  rangeName: string
  settlements: Settlement[]
  activeSettlementId: string
  regionRoutes: RegionWorld['regionRoutes']
  settlementsReady: boolean
  pauseRegionTravel: boolean
  economy: { regionalCredits?: number }
  gps: RegionWorld['gps']
  fictionalCountries?: FictionalCountry[]
  schools?: School[]
  airports?: Airport[]
  careerOpenings?: CareerOpening[]
  alignments?: AlignmentRecord[]
  stewardship: { water: number; food: number; harmony: number }
  statesReady?: boolean
  fictionalStates?: FictionalState[]
  showStateBorders?: boolean
  stateFocus?: string
  stateTransitPass?: boolean
}

const US_STATES = ['alabama', 'alaska', 'arizona', 'arkansas', 'california', 'colorado', 'connecticut', 'delaware', 'florida', 'georgia', 'hawaii', 'idaho', 'illinois', 'indiana', 'iowa', 'kansas', 'kentucky', 'louisiana', 'maine', 'maryland', 'massachusetts', 'michigan', 'minnesota', 'mississippi', 'missouri', 'montana', 'nebraska', 'nevada', 'new hampshire', 'new jersey', 'new mexico', 'new york', 'north carolina', 'north dakota', 'ohio', 'oklahoma', 'oregon', 'pennsylvania', 'rhode island', 'south carolina', 'south dakota', 'tennessee', 'texas', 'utah', 'vermont', 'virginia', 'washington', 'west virginia', 'wisconsin', 'wyoming']
const BLOCKED = /\b(seal|flag|governor|president|senate|congress|irs|fbi|cia|nsa|dhs|police|army|navy|weapon|war)\b/i
const MAX_STATES = 80
const COLOR = /^#[0-9a-fA-F]{6}$/

export function stateNameProblem(name: unknown, existing: string[] = []): string {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 40) return 'State or province name is not valid.'
  const trimmed = name.trim()
  if (findPii(trimmed).length) return 'State names cannot include personal contact data.'
  if (BLOCKED.test(trimmed)) return 'Use a fictional civic name without real seals, agencies, or offices.'
  if (US_STATES.includes(trimmed.toLowerCase()) || US_STATES.includes(trimmed.toLowerCase().replace(/\s+state$/, ''))) return 'Use a fictional state or province name.'
  if (existing.some((item) => item.toLowerCase() === trimmed.toLowerCase())) return 'That fictional state or province name is already used.'
  return ''
}

function starterStates(): FictionalState[] {
  return [
    { id: 'sunbasin', name: 'Sunbasin State', countryId: HOME_COUNTRY_ID, specialty: 'Valley & Solar Heartland', color: '#f0b429', hubId: 'brightvane', settlementIds: ['brightvane', 'brambleford', 'quarryfen'], budget: 48, custom: false, starter: true, initiatives: [] },
    { id: 'highvane-highlands', name: 'Highvane Highlands', countryId: HOME_COUNTRY_ID, specialty: 'Mountain & Forest State', color: '#7ee0a3', hubId: 'cresthollow', settlementIds: ['cresthollow'], budget: 36, custom: false, starter: true, initiatives: [] },
    { id: 'coastwind', name: 'Coastwind State', countryId: HOME_COUNTRY_ID, specialty: 'Harbor & Spaceport State', color: '#7aa2ff', hubId: 'spindlebay', settlementIds: ['spindlebay', 'vaneorbit'], budget: 40, custom: false, starter: true, initiatives: [] },
    { id: 'reefshore-province', name: 'Reefshore Province', countryId: 'tamarind-republic', specialty: 'Coastal market province', color: '#3dd6c6', hubId: 'reefmarket', settlementIds: ['reefmarket'], budget: 22, custom: false, starter: true, initiatives: [] },
    { id: 'palmbend-province', name: 'Palmbend Province', countryId: 'tamarind-republic', specialty: 'River farming province', color: '#7ee0a3', hubId: 'palmbend', settlementIds: ['palmbend'], budget: 18, custom: false, starter: true, initiatives: [] },
    { id: 'redrock-province', name: 'Redrock Province', countryId: 'kora-plateau', specialty: 'Highland well province', color: '#e0a15a', hubId: 'redrock-wells', settlementIds: ['redrock-wells'], budget: 18, custom: false, starter: true, initiatives: [] },
    { id: 'sungrain-province', name: 'Sungrain Province', countryId: 'kora-plateau', specialty: 'Terrace farm province', color: '#f0b429', hubId: 'sungrain-terrace', settlementIds: ['sungrain-terrace'], budget: 16, custom: false, starter: true, initiatives: [] },
    { id: 'reedbridge-province', name: 'Reedbridge Province', countryId: 'mirella-delta', specialty: 'Delta crossing province', color: '#7aa2ff', hubId: 'reedbridge', settlementIds: ['reedbridge'], budget: 18, custom: false, starter: true, initiatives: [] },
    { id: 'clayshore-province', name: 'Clayshore Province', countryId: 'mirella-delta', specialty: 'Wetland shore province', color: '#d7a6ff', hubId: 'clayshore', settlementIds: ['clayshore'], budget: 16, custom: false, starter: true, initiatives: [] },
    { id: 'wellspring-province', name: 'Wellspring Province', countryId: 'sunder-steppe', specialty: 'Oasis crossing province', color: '#f0b429', hubId: 'wellspring-crossing', settlementIds: ['wellspring-crossing'], budget: 16, custom: false, starter: true, initiatives: [] },
    { id: 'mesa-lantern-province', name: 'Mesa Lantern Province', countryId: 'sunder-steppe', specialty: 'Steppe mesa province', color: '#e0a15a', hubId: 'mesa-lantern', settlementIds: ['mesa-lantern'], budget: 14, custom: false, starter: true, initiatives: [] },
    { id: 'marrowpine-province', name: 'Marrowpine Province', countryId: 'Canada', specialty: 'Timber river province', color: '#7ee0a3', hubId: 'marrowcreek', settlementIds: ['marrowcreek'], budget: 20, custom: false, starter: true, initiatives: [] },
    { id: 'opalina-courtyard-province', name: 'Opalina Courtyard Province', countryId: 'Mexico', specialty: 'Courtyard province', color: '#f0b429', hubId: 'opalina-verde', settlementIds: ['opalina-verde'], budget: 20, custom: false, starter: true, initiatives: [] },
    { id: 'cloudstep-terrace-province', name: 'Cloudstep Terrace Province', countryId: 'Peru', specialty: 'Highland terrace province', color: '#7aa2ff', hubId: 'cloudstep-valley', settlementIds: ['cloudstep-valley'], budget: 18, custom: false, starter: true, initiatives: [] },
    { id: 'riomare-cove-province', name: 'Riomare Cove Province', countryId: 'Brazil', specialty: 'Cove shore province', color: '#3dd6c6', hubId: 'riomare-cove', settlementIds: ['riomare-cove'], budget: 18, custom: false, starter: true, initiatives: [] },
    { id: 'lanternquay-canal-province', name: 'Lanternquay Canal Province', countryId: 'Netherlands', specialty: 'Canal province', color: '#7aa2ff', hubId: 'lanternquay', settlementIds: ['lanternquay'], budget: 20, custom: false, starter: true, initiatives: [] },
    { id: 'bellstone-ridge-province', name: 'Bellstone Ridge Province', countryId: 'Switzerland', specialty: 'Alpine ridge province', color: '#d7f5e8', hubId: 'bellstone-ridge', settlementIds: ['bellstone-ridge'], budget: 20, custom: false, starter: true, initiatives: [] },
    { id: 'hillolive-terrace-province', name: 'Hillolive Terrace Province', countryId: 'Greece', specialty: 'Hill terrace province', color: '#f0b429', hubId: 'hillolive', settlementIds: ['hillolive'], budget: 18, custom: false, starter: true, initiatives: [] },
    { id: 'savanna-loom-province', name: 'Savanna Loom Province', countryId: 'Kenya', specialty: 'Solar market province', color: '#e0a15a', hubId: 'savanna-loom', settlementIds: ['savanna-loom'], budget: 16, custom: false, starter: true, initiatives: [] },
    { id: 'harborreed-shore-province', name: 'Harborreed Shore Province', countryId: 'Ghana', specialty: 'Craft shore province', color: '#3dd6c6', hubId: 'harborreed', settlementIds: ['harborreed'], budget: 16, custom: false, starter: true, initiatives: [] },
    { id: 'cedarwind-oasis-province', name: 'Cedarwind Oasis Province', countryId: 'Morocco', specialty: 'Oasis province', color: '#f0b429', hubId: 'cedarwind-oasis', settlementIds: ['cedarwind-oasis'], budget: 16, custom: false, starter: true, initiatives: [] },
    { id: 'bamboo-terrace-province', name: 'Bamboo Terrace Province', countryId: 'Japan', specialty: 'Garden province', color: '#7ee0a3', hubId: 'bamboo-terrace', settlementIds: ['bamboo-terrace'], budget: 20, custom: false, starter: true, initiatives: [] },
    { id: 'kiteharbor-province', name: 'Kiteharbor Province', countryId: 'Vietnam', specialty: 'Harbor transit province', color: '#7aa2ff', hubId: 'kiteharbor', settlementIds: ['kiteharbor'], budget: 20, custom: false, starter: true, initiatives: [] },
    { id: 'saffron-steps-province', name: 'Saffron Steps Province', countryId: 'India', specialty: 'Market steps province', color: '#f0b429', hubId: 'saffron-steps', settlementIds: ['saffron-steps'], budget: 16, custom: false, starter: true, initiatives: [] },
    { id: 'reefglass-bend-province', name: 'Reefglass Bend Province', countryId: 'Australia', specialty: 'Coastal park province', color: '#3dd6c6', hubId: 'reefglass-bend', settlementIds: ['reefglass-bend'], budget: 18, custom: false, starter: true, initiatives: [] },
    { id: 'mossfjord-province', name: 'Mossfjord Province', countryId: 'New Zealand', specialty: 'Fjord trail province', color: '#7ee0a3', hubId: 'mossfjord', settlementIds: ['mossfjord'], budget: 18, custom: false, starter: true, initiatives: [] },
    { id: 'southglass-province', name: 'Southglass Province', countryId: 'Antarctica', specialty: 'Research outpost province', color: '#d7f5e8', hubId: 'southglass-outpost', settlementIds: ['southglass-outpost'], budget: 14, custom: false, starter: true, initiatives: [] },
  ]
}

export function countryKeyForSettlement(world: StateWorld, settlement: Settlement): string {
  const fictional = (world.fictionalCountries ?? []).find((country) => country.settlementIds.includes(settlement.id) || country.name === settlement.country)
  if (fictional) return fictional.id
  if (settlement.country && settlement.scope === 'global') return settlement.country
  return HOME_COUNTRY_ID
}

export function countryLabel(world: StateWorld, countryId: string): string {
  if (countryId === HOME_COUNTRY_ID) return 'Brightvane Region'
  return (world.fictionalCountries ?? []).find((country) => country.id === countryId)?.name ?? countryId
}

function attachLooseSettlements(world: StateWorld, states: FictionalState[]): FictionalState[] {
  const next = states.map((state) => ({ ...state, settlementIds: state.settlementIds.filter((id) => world.settlements.some((item) => item.id === id)) }))
  const assigned = new Set(next.flatMap((state) => state.settlementIds))
  for (const settlement of world.settlements) {
    if (assigned.has(settlement.id)) continue
    const key = countryKeyForSettlement(world, settlement)
    const host = next.find((state) => state.countryId === key) ?? next.find((state) => state.id === 'sunbasin')
    if (!host) continue
    host.settlementIds = [...host.settlementIds, settlement.id]
    assigned.add(settlement.id)
  }
  const sunbasin = next.find((state) => state.id === 'sunbasin')
  if (sunbasin && !sunbasin.settlementIds.includes(HOME_SETTLEMENT_ID) && world.settlements.some((item) => item.id === HOME_SETTLEMENT_ID)) {
    for (const state of next) state.settlementIds = state.settlementIds.filter((id) => id !== HOME_SETTLEMENT_ID)
    sunbasin.settlementIds = [HOME_SETTLEMENT_ID, ...sunbasin.settlementIds]
    sunbasin.hubId = HOME_SETTLEMENT_ID
  }
  const coastwind = next.find((state) => state.id === 'coastwind')
  if (coastwind && sunbasin?.settlementIds.includes(SPACEPORT_ID)) {
    sunbasin.settlementIds = sunbasin.settlementIds.filter((id) => id !== SPACEPORT_ID)
    if (!coastwind.settlementIds.includes(SPACEPORT_ID)) coastwind.settlementIds = [...coastwind.settlementIds, SPACEPORT_ID]
  }
  return next
}

export function ensureStates<T extends StateWorld>(world: T): T {
  const existing = Array.isArray(world.fictionalStates) ? world.fictionalStates.filter((item) => !stateProblem(item)) : []
  let states = existing
  if (world.statesReady !== true) {
    for (const starter of starterStates()) {
      if (!states.some((item) => item.id === starter.id)) states = [...states, starter]
    }
  }
  states = attachLooseSettlements(world, states).slice(0, MAX_STATES)
  const focus = states.some((item) => item.id === world.stateFocus) ? world.stateFocus! : (states.find((item) => item.settlementIds.includes(world.activeSettlementId))?.id ?? states[0]?.id ?? 'sunbasin')
  return {
    ...world,
    statesReady: true,
    fictionalStates: states,
    showStateBorders: world.showStateBorders !== false,
    stateFocus: focus,
    stateTransitPass: world.stateTransitPass === true,
  }
}

export function stateProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A fictional state is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || !item.id || item.id.length > 48) return 'A state id is not valid.'
  if (typeof item.name !== 'string' || !item.name.trim() || item.name.length > 40) return 'A state name is not valid.'
  if (typeof item.countryId !== 'string' || !item.countryId || item.countryId.length > 48) return 'A state country is not valid.'
  if (typeof item.specialty !== 'string' || item.specialty.length > 60) return 'A state specialty is not valid.'
  if (typeof item.color !== 'string' || !COLOR.test(item.color)) return 'A state color is not valid.'
  if (typeof item.hubId !== 'string' || !item.hubId) return 'A state hub is not valid.'
  if (!Array.isArray(item.settlementIds) || item.settlementIds.length > 48 || !item.settlementIds.every((id) => typeof id === 'string')) return 'A state town list is not valid.'
  if (typeof item.budget !== 'number' || item.budget < 0 || item.budget > 999) return 'A state budget is not valid.'
  if (typeof item.custom !== 'boolean' || typeof item.starter !== 'boolean') return 'A state flag is not valid.'
  if (!Array.isArray(item.initiatives) || item.initiatives.length > 16) return 'A state initiative list is not valid.'
  if (findPii(item.name).length || findPii(item.specialty).length) return 'State names cannot include personal contact data.'
  return ''
}

export function stateForSettlement(world: StateWorld, settlementId: string): FictionalState | undefined {
  return (world.fictionalStates ?? []).find((state) => state.settlementIds.includes(settlementId))
}

export function stateSummary(world: StateWorld, stateId: string) {
  const state = (world.fictionalStates ?? []).find((item) => item.id === stateId)
  const members = world.settlements.filter((item) => state?.settlementIds.includes(item.id))
  const population = members.reduce((sum, item) => sum + item.residents.length, 0)
  const housing = members.reduce((sum, item) => sum + item.houses.reduce((inner, house) => inner + (HOUSE_CAPACITY[house.style] ?? 2), 0), 0)
  const jobs = world.careerOpenings ?? []
  const open = members.reduce((sum, item) => sum + jobs.filter((job) => job.settlementId === item.id && job.status === 'open').length, 0)
  const filled = members.reduce((sum, item) => sum + jobs.filter((job) => job.settlementId === item.id && job.status === 'filled').length, 0)
  const schools = (world.schools ?? []).filter((school) => members.some((item) => item.id === school.settlementId)).length
  const airports = (world.airports ?? []).filter((airport) => members.some((item) => item.id === airport.settlementId)).length
  const parks = members.reduce((sum, item) => sum + item.parks.length + item.dogParks.length, 0)
  const citizenIds = members.flatMap((item) => item.residents.map((resident) => resident.id))
  const scores = (world.alignments ?? []).filter((item) => (item.kind === 'citizen' && citizenIds.includes(item.id)) || (item.kind === 'state' && item.id === stateId)).map((item) => item.score)
  const alignment = scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : 0
  return { state, members, population, housing, open, filled, schools, airports, parks, alignment }
}

function biomeForSpecialty(specialty: string): SettlementBiome {
  const text = specialty.toLowerCase()
  if (text.includes('harbor') || text.includes('coast') || text.includes('shore')) return 'Coastal'
  if (text.includes('mountain') || text.includes('alpine') || text.includes('highland')) return 'Mountain'
  if (text.includes('desert') || text.includes('solar') || text.includes('oasis') || text.includes('steppe')) return 'High-Desert Solar'
  if (text.includes('river') || text.includes('delta') || text.includes('canal')) return 'River'
  return 'Valley'
}

export function createState<T extends StateWorld>(world: T, input: { name: string; color: string; specialty: string; countryId: string; hubId: string; settlementIds: string[]; spawnTown: boolean }): { world?: T; error?: string; note?: string } {
  const states = world.fictionalStates ?? []
  if (states.length >= MAX_STATES) return { error: 'The fictional world already has the maximum number of states and provinces.' }
  const nameProblem = stateNameProblem(input.name, states.map((item) => item.name))
  if (nameProblem) return { error: nameProblem }
  if (!COLOR.test(input.color)) return { error: 'Choose a color accent.' }
  const specialty = input.specialty.trim().slice(0, 60) || 'Fictional civic province'
  if (findPii(specialty).length || BLOCKED.test(specialty)) return { error: 'Use a fictional specialty without real agencies.' }
  let nextWorld: T = world
  let hubId = input.hubId
  let settlementIds = input.settlementIds.filter((id) => world.settlements.some((item) => item.id === id && countryKeyForSettlement(world, item) === input.countryId))
  if (input.spawnTown || !settlementIds.length) {
    const townName = `${input.name.trim().replace(/\s+(State|Province)$/i, '')} Hub`.slice(0, 40)
    const created = createCustomSettlement(nextWorld, { name: townName, kind: 'Town', biome: biomeForSpecialty(specialty), theme: 'Balanced', connectTo: world.settlements.find((item) => countryKeyForSettlement(world, item) === input.countryId)?.id ?? HOME_SETTLEMENT_ID })
    if (created.error || !created.world) return { error: created.error || 'Could not spawn a fictional starter town.' }
    const spawned = created.world.settlements[created.world.settlements.length - 1]
    const anchor = world.settlements.find((item) => countryKeyForSettlement(world, item) === input.countryId)
    const fictional = (world.fictionalCountries ?? []).find((country) => country.id === input.countryId)
    const patched = {
      ...spawned,
      lat: anchor ? anchor.lat + 0.35 : spawned.lat,
      lon: anchor ? anchor.lon + 0.28 : spawned.lon,
      scope: input.countryId === HOME_COUNTRY_ID ? 'region' as const : 'global' as const,
      country: input.countryId === HOME_COUNTRY_ID ? undefined : (fictional?.name ?? input.countryId),
      developing: Boolean(fictional),
    }
    nextWorld = { ...nextWorld, ...created.world, settlements: created.world.settlements.map((item) => item.id === spawned.id ? patched : item) }
    hubId = spawned.id
    settlementIds = [spawned.id]
  }
  if (!hubId || !nextWorld.settlements.some((item) => item.id === hubId)) hubId = settlementIds[0] ?? ''
  if (!hubId) return { error: 'Choose a capital or hub town.' }
  if (!settlementIds.includes(hubId)) settlementIds = [hubId, ...settlementIds]
  const id = `state-${states.length + 1}-${Date.now().toString(36)}`
  const state: FictionalState = { id, name: input.name.trim(), countryId: input.countryId, specialty, color: input.color, hubId, settlementIds, budget: 24, custom: true, starter: false, initiatives: [] }
  const cleaned = (nextWorld.fictionalStates ?? states).map((item) => ({ ...item, settlementIds: item.settlementIds.filter((townId) => townId === HOME_SETTLEMENT_ID || !settlementIds.includes(townId)) }))
  const note = `Created fictional ${state.name}. ${STATE_BANNER}`
  return { note, world: { ...nextWorld, fictionalStates: [...cleaned, state], stateFocus: id } }
}

export function updateState<T extends StateWorld>(world: T, stateId: string, patch: { name?: string; color?: string; specialty?: string; hubId?: string }): { world?: T; error?: string } {
  const state = (world.fictionalStates ?? []).find((item) => item.id === stateId)
  if (!state) return { error: 'That fictional state is not available.' }
  const name = patch.name ?? state.name
  if (patch.name !== undefined) {
    const problem = stateNameProblem(name, (world.fictionalStates ?? []).filter((item) => item.id !== stateId).map((item) => item.name))
    if (problem) return { error: problem }
  }
  const color = patch.color ?? state.color
  if (!COLOR.test(color)) return { error: 'Choose a color accent.' }
  const specialty = (patch.specialty ?? state.specialty).slice(0, 60)
  const hubId = patch.hubId ?? state.hubId
  if (!state.settlementIds.includes(hubId) && hubId !== HOME_SETTLEMENT_ID) return { error: 'The hub town must belong to this fictional state.' }
  return { world: { ...world, fictionalStates: (world.fictionalStates ?? []).map((item) => item.id === stateId ? { ...item, name: name.trim(), color, specialty, hubId } : item) } }
}

export function assignTown<T extends StateWorld>(world: T, stateId: string, settlementId: string): { world?: T; error?: string; note?: string } {
  const state = (world.fictionalStates ?? []).find((item) => item.id === stateId)
  const settlement = world.settlements.find((item) => item.id === settlementId)
  if (!state || !settlement) return { error: 'Choose a fictional state and town.' }
  if (settlementId === HOME_SETTLEMENT_ID && stateId !== 'sunbasin') return { error: 'Brightvane stays in starter Sunbasin State.' }
  if (countryKeyForSettlement(world, settlement) !== state.countryId) return { error: 'That town belongs to a different fictional country or region.' }
  const states = (world.fictionalStates ?? []).map((item) => {
    if (item.id === stateId) return { ...item, settlementIds: item.settlementIds.includes(settlementId) ? item.settlementIds : [...item.settlementIds, settlementId] }
    if (settlementId === HOME_SETTLEMENT_ID) return item
    return { ...item, settlementIds: item.settlementIds.filter((id) => id !== settlementId), hubId: item.hubId === settlementId ? (item.settlementIds.find((id) => id !== settlementId) ?? item.hubId) : item.hubId }
  })
  return { note: `Assigned fictional ${settlement.name} to ${state.name}.`, world: { ...world, fictionalStates: states } }
}

export function deleteState<T extends StateWorld>(world: T, stateId: string): { world?: T; error?: string; note?: string } {
  const state = (world.fictionalStates ?? []).find((item) => item.id === stateId)
  if (!state) return { error: 'That fictional state is not available.' }
  if (state.starter || !state.custom) return { error: 'Starter fictional states stay in the world.' }
  if (state.settlementIds.includes(HOME_SETTLEMENT_ID)) return { error: 'Brightvane stays protected in Sunbasin State.' }
  if (state.settlementIds.length) return { error: 'Reassign every town before deleting an empty custom state.' }
  const next = (world.fictionalStates ?? []).filter((item) => item.id !== stateId)
  return { note: `Deleted empty fictional state ${state.name}.`, world: { ...world, fictionalStates: next, stateFocus: next[0]?.id ?? 'sunbasin' } }
}

export function runStateInitiative<T extends StateWorld>(world: T, stateId: string, title: StateInitiative): { world?: T; error?: string; note?: string } {
  const state = (world.fictionalStates ?? []).find((item) => item.id === stateId)
  if (!state || !STATE_INITIATIVES.includes(title)) return { error: 'Choose a fictional state initiative.' }
  const cost = title === 'State Clean-Water & Solar Grant' ? 8 : 6
  if (state.budget < cost) return { error: 'That fictional state budget is too small for this initiative.' }
  const members = new Set(state.settlementIds)
  const settlements = world.settlements.map((item) => members.has(item.id) ? { ...item, livability: Math.min(100, (item.livability ?? 60) + 2) } : item)
  const countries = (world.fictionalCountries ?? []).map((country) => {
    if (!country.settlementIds.some((id) => members.has(id))) return country
    const meters = {
      ...country.meters,
      water: title === 'State Clean-Water & Solar Grant' ? Math.min(100, country.meters.water + 3) : country.meters.water,
      power: title === 'State Clean-Water & Solar Grant' ? Math.min(100, country.meters.power + 3) : country.meters.power,
      roads: title === 'State Highway & Bridge Corridor' ? Math.min(100, country.meters.roads + 3) : country.meters.roads,
    }
    const developmentIndex = Math.round((meters.water + meters.power + meters.clinic + meters.school + meters.roads + meters.food + meters.jobs) / 7)
    return { ...country, meters, developmentIndex }
  })
  const note = `${title} started in fictional ${state.name}. Simulated civic project only.`
  const log: StateLog = { id: `init-${state.id}-${Date.now().toString(36)}`, title, at: Date.now(), note }
  return {
    note,
    world: {
      ...world,
      settlements,
      fictionalCountries: countries,
      fictionalStates: (world.fictionalStates ?? []).map((item) => item.id === stateId ? { ...item, budget: item.budget - cost, initiatives: [log, ...item.initiatives].slice(0, 16) } : item),
      stewardship: { ...world.stewardship, water: Math.min(100, world.stewardship.water + (title === 'State Clean-Water & Solar Grant' ? 2 : 0)), harmony: Math.min(100, world.stewardship.harmony + 1) },
      stateTransitPass: title === 'State Transit/Air Shuttle Pass' ? true : world.stateTransitPass,
    },
  }
}

export function convexHull(points: { x: number; y: number }[]): { x: number; y: number }[] {
  const unique = [...new Map(points.map((point) => [`${point.x.toFixed(1)}:${point.y.toFixed(1)}`, point])).values()]
  if (unique.length <= 2) return unique
  const sorted = [...unique].sort((a, b) => a.x - b.x || a.y - b.y)
  const cross = (o: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
  const lower: { x: number; y: number }[] = []
  for (const point of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) lower.pop()
    lower.push(point)
  }
  const upper: { x: number; y: number }[] = []
  for (const point of [...sorted].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) upper.pop()
    upper.push(point)
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1))
}

export function expandHull(points: { x: number; y: number }[], pad: number): { x: number; y: number }[] {
  if (!points.length) return []
  const cx = points.reduce((sum, point) => sum + point.x, 0) / points.length
  const cy = points.reduce((sum, point) => sum + point.y, 0) / points.length
  if (points.length === 1) {
    return Array.from({ length: 10 }, (_, index) => {
      const angle = (Math.PI * 2 * index) / 10
      return { x: cx + Math.cos(angle) * pad, y: cy + Math.sin(angle) * pad }
    })
  }
  return points.map((point) => {
    const dx = point.x - cx
    const dy = point.y - cy
    const length = Math.hypot(dx, dy) || 1
    return { x: point.x + (dx / length) * pad, y: point.y + (dy / length) * pad }
  })
}

export function pointInHull(x: number, y: number, hull: { x: number; y: number }[]): boolean {
  if (hull.length < 3) return hull.some((point) => Math.hypot(point.x - x, point.y - y) < 28)
  let inside = false
  for (let i = 0, j = hull.length - 1; i < hull.length; j = i, i += 1) {
    const intersect = ((hull[i].y > y) !== (hull[j].y > y)) && (x < ((hull[j].x - hull[i].x) * (y - hull[i].y)) / ((hull[j].y - hull[i].y) || 1) + hull[i].x)
    if (intersect) inside = !inside
  }
  return inside
}

export function stateLabelPoint(points: { x: number; y: number }[]): { x: number; y: number } | null {
  if (!points.length) return null
  return { x: points.reduce((sum, point) => sum + point.x, 0) / points.length, y: points.reduce((sum, point) => sum + point.y, 0) / points.length }
}

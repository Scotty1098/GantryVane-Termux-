import { findPii } from './pii'
import { developmentIndex, type FictionalCountry } from './fictionalCountries'
import { HOME_REGION, isGlobalSettlement, shareAidKit, type AidKit } from './globalSettlements'
import { HOME_SETTLEMENT_ID, type Settlement } from './settlements'
import { FOUNDER_ID } from './founder'
import type { School } from './schools'
import type { CareerOpening } from './careers'
import type { Celebration, SeasonId } from './seasons'

export const COUNCIL_BANNER = 'Fictional Simulated Governance. Peaceful civic learning only. Not a real government, election, seal, or authority.'
export const COUNCIL_STYLES = ['Town Council', 'Neighborhood Assembly', 'Port Authority Board (Fictional)', 'Village Cooperative', 'Science Station Board', 'Civic Council'] as const
export type CouncilStyle = (typeof COUNCIL_STYLES)[number]
export const COUNCIL_SEATS = ['Chair', 'Parks & Transit Lead', 'Schools & Library Lead', 'Clean-Water & Energy Lead', 'Community Safety Liaison'] as const
export const PRIORITY_KEYS = ['Clean Water', 'Solar/Energy', 'Roads & Bridges', 'Schools & Libraries', 'Parks & Dog Runs', 'Housing', 'Community Safety', 'Green Canopy'] as const
export type PriorityKey = (typeof PRIORITY_KEYS)[number]

export type CouncilMember = { seat: string; citizenId: string; citizenName: string }
export type CouncilProposal = { id: string; title: string; status: 'open' | 'approved'; effect: string }
export type CivicCouncil = {
  id: string
  scope: 'region' | 'settlement' | 'country'
  placeName: string
  name: string
  style: CouncilStyle
  members: CouncilMember[]
  budget: Record<PriorityKey, number>
  proposals: CouncilProposal[]
}

export type SisterTown = { id: string; a: string; b: string; note: string; at: number }

export type CouncilWorld = {
  settlements: Settlement[]
  activeSettlementId: string
  fictionalCountries?: FictionalCountry[]
  schools?: School[]
  careerOpenings?: CareerOpening[]
  celebrations?: Celebration[]
  seasonId?: SeasonId
  economy: { regionalCredits?: number }
  airports: { settlementId: string }[]
  fleet: { id: string }[]
  flights: { id: string }[]
  councilsReady?: boolean
  civicCouncils?: CivicCouncil[]
  sisterTowns?: SisterTown[]
  councilFocus?: string
}

const PROPOSAL_SPECS: { title: string; effect: string }[] = [
  { title: 'Pave Creek Road', effect: 'roads' },
  { title: 'Expand Clean-Water Filtration', effect: 'water' },
  { title: 'Open Trade School Lab', effect: 'school' },
  { title: 'Host Lantern Festival', effect: 'festival' },
  { title: 'Build Footbridge', effect: 'bridge' },
  { title: 'Add Airstrip Upgrade', effect: 'air' },
  { title: 'Open New Jobs', effect: 'jobs' },
]

function defaultBudget(): Record<PriorityKey, number> {
  return { 'Clean Water': 16, 'Solar/Energy': 14, 'Roads & Bridges': 12, 'Schools & Libraries': 14, 'Parks & Dog Runs': 12, Housing: 12, 'Community Safety': 10, 'Green Canopy': 10 }
}

function styleFor(settlement: Settlement | undefined, country: boolean): CouncilStyle {
  if (country) return 'Civic Council'
  if (settlement?.id === 'southglass-outpost') return 'Science Station Board'
  if (settlement?.biome === 'Coastal') return 'Port Authority Board (Fictional)'
  if (settlement?.kind === 'Village') return 'Village Cooperative'
  if (settlement?.kind === 'City') return 'Neighborhood Assembly'
  return 'Town Council'
}

function citizensFor(world: CouncilWorld, council: Pick<CivicCouncil, 'id' | 'scope'>): { id: string; name: string }[] {
  const settlements = council.scope === 'country'
    ? world.settlements.filter((item) => (world.fictionalCountries ?? []).find((country) => country.id === council.id)?.settlementIds.includes(item.id) || item.country === council.id)
    : council.scope === 'region'
      ? world.settlements.filter((item) => !isGlobalSettlement(item))
      : world.settlements.filter((item) => item.id === council.id)
  return settlements.flatMap((item) => item.residents).filter((item) => item.id !== FOUNDER_ID).map((item) => ({ id: item.id, name: item.name }))
}

function membersFor(world: CouncilWorld, council: Pick<CivicCouncil, 'id' | 'scope'>, existing?: CouncilMember[]): CouncilMember[] {
  const people = citizensFor(world, council)
  return COUNCIL_SEATS.map((seat, index) => {
    const kept = existing?.find((item) => item.seat === seat && people.some((person) => person.id === item.citizenId))
    if (kept) return kept
    const person = people[index % Math.max(1, people.length)]
    return { seat, citizenId: person?.id ?? '', citizenName: person?.name ?? 'Open seat' }
  })
}

function makeCouncil(world: CouncilWorld, id: string, scope: CivicCouncil['scope'], placeName: string, settlement?: Settlement): CivicCouncil {
  return {
    id,
    scope,
    placeName,
    name: scope === 'country' ? `${placeName} Civic Council` : scope === 'region' ? 'Brightvane Region Council' : `${placeName} Local Council`,
    style: styleFor(settlement, scope === 'country'),
    members: membersFor(world, { id, scope }),
    budget: defaultBudget(),
    proposals: PROPOSAL_SPECS.map((item, index) => ({ id: `${id}-prop-${index}`, title: item.title, status: 'open', effect: item.effect })),
  }
}

export function councilHeader(council: CivicCouncil | undefined, fallback: string): string {
  if (!council) return fallback
  if (council.scope === 'country') return `Civic Council — ${council.placeName}`
  if (council.id === HOME_SETTLEMENT_ID || council.scope === 'region') return `Town Council — ${council.placeName}`
  return `Local Gov — ${council.placeName}`
}

export function ensureCouncils<T extends CouncilWorld>(world: T): T {
  const existing = Array.isArray(world.civicCouncils) ? world.civicCouncils : []
  const councils = [...existing]
  const want: { id: string; scope: CivicCouncil['scope']; placeName: string; settlement?: Settlement }[] = [
    { id: 'brightvane-region', scope: 'region', placeName: 'Brightvane' },
  ]
  for (const settlement of world.settlements) {
    want.push({ id: settlement.id, scope: 'settlement', placeName: settlement.name, settlement })
  }
  for (const country of world.fictionalCountries ?? []) want.push({ id: country.id, scope: 'country', placeName: country.name })
  for (const item of want) {
    const found = councils.find((council) => council.id === item.id)
    if (!found) councils.push(makeCouncil(world, item.id, item.scope, item.placeName, item.settlement))
    else {
      found.placeName = item.placeName
      found.members = membersFor(world, found, found.members)
    }
  }
  return {
    ...world,
    councilsReady: true,
    civicCouncils: councils.slice(0, 80),
    sisterTowns: Array.isArray(world.sisterTowns) ? world.sisterTowns.slice(0, 40) : [],
    councilFocus: typeof world.councilFocus === 'string' && world.councilFocus ? world.councilFocus : 'brightvane',
  }
}

export function councilProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A civic council is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || !item.id || item.id.length > 48) return 'A civic council id is not valid.'
  if (typeof item.name !== 'string' || !item.name.trim() || item.name.length > 60) return 'A civic council name is not valid.'
  if (!COUNCIL_STYLES.includes(item.style as CouncilStyle)) return 'A civic council style is not valid.'
  if (!Array.isArray(item.members) || item.members.length > 8) return 'A civic council member list is not valid.'
  if (!Array.isArray(item.proposals) || item.proposals.length > 16) return 'A civic council proposal list is not valid.'
  if (findPii(item.name).length) return 'Civic council names cannot include personal contact data.'
  return ''
}

export function sisterTownProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A sister-town agreement is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.a !== 'string' || typeof item.b !== 'string' || typeof item.note !== 'string' || item.note.length > 180) return 'A sister-town agreement is not valid.'
  return ''
}

function bumpCountry(world: CouncilWorld, countryId: string, meter: keyof FictionalCountry['meters'], amount: number): FictionalCountry[] {
  return (world.fictionalCountries ?? []).map((country) => {
    if (country.id !== countryId && !country.settlementIds.includes(countryId)) return country
    const meters = { ...country.meters, [meter]: Math.max(0, Math.min(100, country.meters[meter] + amount)) }
    return { ...country, meters, developmentIndex: developmentIndex(meters) }
  })
}

export function approveCouncilProposal<T extends CouncilWorld>(world: T, councilId: string, proposalId: string): { world?: T; error?: string; note?: string } {
  const ready = ensureCouncils(world)
  const council = (ready.civicCouncils ?? []).find((item) => item.id === councilId)
  const proposal = council?.proposals.find((item) => item.id === proposalId)
  if (!council || !proposal) return { error: 'Choose a fictional council proposal.' }
  if (proposal.status === 'approved') return { error: 'That fictional proposal is already approved.' }
  let next: T = {
    ...ready,
    civicCouncils: (ready.civicCouncils ?? []).map((item) => item.id === councilId ? {
      ...item,
      proposals: item.proposals.map((entry) => entry.id === proposalId ? { ...entry, status: 'approved' as const } : entry),
    } : item),
  }
  const settlementId = council.scope === 'country'
    ? (ready.fictionalCountries ?? []).find((item) => item.id === council.id)?.settlementIds[0] ?? council.id
    : council.scope === 'region' ? HOME_SETTLEMENT_ID : council.id
  if (proposal.effect === 'water') next = { ...next, fictionalCountries: bumpCountry(next, council.id, 'water', 8) }
  if (proposal.effect === 'roads' || proposal.effect === 'bridge') next = { ...next, fictionalCountries: bumpCountry(next, council.id, 'roads', 6) }
  if (proposal.effect === 'school') {
    next = { ...next, fictionalCountries: bumpCountry(next, council.id, 'school', 6) }
    next = { ...next, schools: (next.schools ?? []).map((school) => school.settlementId === settlementId ? { ...school, libraryCount: school.libraryCount + 20, stage: school.stage < 3 ? ((school.stage + 1) as 1 | 2 | 3) : school.stage } : school) }
  }
  if (proposal.effect === 'jobs') {
    next = { ...next, fictionalCountries: bumpCountry(next, council.id, 'jobs', 6) }
    const openings = [...(next.careerOpenings ?? [])]
    if (openings.length < 960) {
      openings.push({
        id: `job-${council.id}-${Date.now().toString(36)}`,
        settlementId,
        title: 'Community Works Helper',
        category: 'Homes & Construction',
        remote: false,
        wage: 12,
        skill: 'Apprentice',
        status: 'open',
        shifts: 0,
        assigneeId: '',
        assigneeName: '',
        commute: '',
        custom: true,
        training: false,
        country: council.placeName,
        continent: 'Fictional',
      })
    }
    next = { ...next, careerOpenings: openings }
  }
  if (proposal.effect === 'festival') {
    const celebration: Celebration = {
      id: `council-${proposal.id}`,
      traditionId: 'starlight-market',
      name: 'Host Lantern Festival',
      season: next.seasonId ?? 'Summer',
      settlementId,
      decoration: 'Lanterns',
      meal: 'Lantern market supper',
      at: Date.now(),
    }
    next = { ...next, celebrations: [celebration, ...(next.celebrations ?? [])].slice(0, 20) }
  }
  next = {
    ...next,
    settlements: next.settlements.map((item) => item.id === settlementId || (council.scope === 'country' && (ready.fictionalCountries ?? []).find((country) => country.id === council.id)?.settlementIds.includes(item.id))
      ? { ...item, livability: Math.min(100, (item.livability ?? 60) + 3) }
      : item),
  }
  return { world: next, note: `Approved fictional proposal ${proposal.title} for ${council.placeName}. Simulated civic note only.` }
}

export function updateCouncil<T extends CouncilWorld>(world: T, councilId: string, patch: Partial<Pick<CivicCouncil, 'name' | 'style' | 'budget' | 'members'>>): { world?: T; error?: string } {
  const ready = ensureCouncils(world)
  if (patch.name !== undefined && (!patch.name.trim() || patch.name.length > 60 || findPii(patch.name).length)) return { error: 'Enter a short fictional council name.' }
  if (patch.style && !COUNCIL_STYLES.includes(patch.style)) return { error: 'Choose a fictional governance style.' }
  return {
    world: {
      ...ready,
      civicCouncils: (ready.civicCouncils ?? []).map((item) => item.id === councilId ? { ...item, ...patch, name: patch.name?.trim() ?? item.name } : item),
    },
  }
}

export function signSisterTown<T extends CouncilWorld>(world: T, a: string, b: string): { world?: T; error?: string; note?: string } {
  const ready = ensureCouncils(world)
  const left = ready.settlements.find((item) => item.id === a)
  const right = ready.settlements.find((item) => item.id === b)
  if (!left || !right || left.id === right.id) return { error: 'Choose two different fictional towns.' }
  if ((ready.sisterTowns ?? []).some((item) => (item.a === a && item.b === b) || (item.a === b && item.b === a))) return { error: 'Those fictional towns already share a sister-town friendship.' }
  const note = `${left.name} and ${right.name} signed a fictional sister-town friendship for cultural visits. Peaceful civic simulation only.`
  return { world: { ...ready, sisterTowns: [...(ready.sisterTowns ?? []), { id: `sis-${Date.now().toString(36)}`, a, b, note, at: Date.now() }].slice(-40) }, note }
}

export function shareCouncilKit<T extends CouncilWorld>(world: T, settlementId: string, kit: AidKit): { world?: T; error?: string; note?: string } {
  return shareAidKit(world as T & Parameters<typeof shareAidKit>[0], settlementId, kit) as { world?: T; error?: string; note?: string }
}

export function cohostTradition<T extends CouncilWorld>(world: T, settlementId: string, traditionName: string): { world?: T; error?: string; note?: string } {
  const ready = ensureCouncils(world)
  const settlement = ready.settlements.find((item) => item.id === settlementId)
  if (!settlement) return { error: 'Choose a fictional town for the shared tradition.' }
  const celebration: Celebration = {
    id: `cohost-${Date.now().toString(36)}`,
    traditionId: 'cohost',
    name: traditionName.slice(0, 60) || 'Shared seasonal tradition',
    season: ready.seasonId ?? 'Summer',
    settlementId,
    decoration: 'Lanterns',
    meal: 'Shared festival plate',
    at: Date.now(),
  }
  return { world: { ...ready, celebrations: [celebration, ...(ready.celebrations ?? [])].slice(0, 20) }, note: `${settlement.name} co-hosted fictional ${celebration.name}.` }
}

export function councilForCountry(world: CouncilWorld, countryName: string): CivicCouncil | undefined {
  const country = (world.fictionalCountries ?? []).find((item) => item.name === countryName)
  if (country) return (world.civicCouncils ?? []).find((item) => item.id === country.id)
  const settlement = world.settlements.find((item) => item.country === countryName || item.atlasName === countryName)
  return settlement ? (world.civicCouncils ?? []).find((item) => item.id === settlement.id) : undefined
}

export function homeRegionLabel(): string {
  return HOME_REGION
}

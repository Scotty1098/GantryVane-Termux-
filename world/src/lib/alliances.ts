import { findPii } from './pii'
import { developmentIndex, type FictionalCountry } from './fictionalCountries'
import type { CivicCouncil } from './civicCouncils'
import type { Settlement } from './settlements'
import type { School } from './schools'
import type { Celebration, SeasonId } from './seasons'
import type { DeployedSat } from './spaceport'

export const ALLIANCE_BANNER = 'Fictional Civic Alliance — Simulated. Peaceful civic, cultural, trade, transit, science, and development cooperation only.'
export const ALLIANCE_FOCUSES = ['Clean Water & Aid', 'Solar & Clean Energy', 'Food & Farming Trade', 'Schools & Exchanges', 'Air Travel & Transit Pass', 'Science & Space Exploration', 'Parks & Wildlife Care', 'Seasonal Festivals'] as const
export type AllianceFocus = (typeof ALLIANCE_FOCUSES)[number]
export const ALLIANCE_PROJECTS = ['Joint Clean-Water & Solar Grant', 'Shared School Exchange & Library Network', 'Discounted Regional/Global Flight Pass', 'Joint Seasonal Festival', 'Civilian Orbital Science Satellite'] as const
export type AllianceProject = (typeof ALLIANCE_PROJECTS)[number]

export type AllianceLog = { at: number; text: string }
export type AllianceRecord = { id: string; title: AllianceProject; at: number; note: string }

export type CivicAlliance = {
  id: string
  name: string
  color: string
  focuses: AllianceFocus[]
  memberIds: string[]
  budget: number
  charter: string
  projects: AllianceRecord[]
  log: AllianceLog[]
}

export type AllianceWorld = {
  settlements: Settlement[]
  fictionalCountries?: FictionalCountry[]
  civicCouncils?: CivicCouncil[]
  schools?: School[]
  celebrations?: Celebration[]
  seasonId?: SeasonId
  deployedSats?: DeployedSat[]
  economy: { regionalCredits?: number }
  alliancesReady?: boolean
  civicAlliances?: CivicAlliance[]
  showAllianceArcs?: boolean
  allianceFlightPass?: boolean
}

const BLOCKED = /\b(un|nato|eu|united nations|military|weapon|weapons|sanction|sanctions|war|espionage|defense pact|defence pact|treaty|treaties)\b/i

export function peacefulAllianceText(text: string): boolean {
  return !findPii(text).length && !BLOCKED.test(text)
}

function starterAlliances(): CivicAlliance[] {
  return [
    {
      id: 'energy-transit-compact',
      name: 'Brightvane Clean-Energy & Transit Compact',
      color: '#3dd6c6',
      focuses: ['Solar & Clean Energy', 'Air Travel & Transit Pass'],
      memberIds: ['brightvane', 'quarryfen', 'spindlebay'],
      budget: 24,
      charter: 'Share fictional solar notes and calm transit visits among member councils.',
      projects: [],
      log: [{ at: Date.now(), text: 'Starter compact opened for fictional councils to edit or dissolve.' }],
    },
    {
      id: 'water-harvest-circle',
      name: 'Global Water & Harvest Circle',
      color: '#7ee0a3',
      focuses: ['Clean Water & Aid', 'Food & Farming Trade', 'Seasonal Festivals'],
      memberIds: ['brambleford', 'tamarind-republic', 'sunder-steppe'],
      budget: 24,
      charter: 'Share fictional clean-water and harvest help with member towns and developing countries.',
      projects: [],
      log: [{ at: Date.now(), text: 'Starter water and harvest circle opened for fictional councils to edit or dissolve.' }],
    },
  ]
}

export function allianceNameProblem(name: string): string {
  const trimmed = name.trim()
  if (!trimmed || trimmed.length > 60) return 'Enter a short fictional alliance name.'
  if (!peacefulAllianceText(trimmed)) return 'Alliance names must stay fictional and peaceful.'
  return ''
}

export function allianceProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A civic alliance is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || !item.id || item.id.length > 48) return 'A civic alliance id is not valid.'
  if (typeof item.name !== 'string' || allianceNameProblem(item.name)) return 'A civic alliance name is not valid.'
  if (typeof item.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(item.color)) return 'A civic alliance color is not valid.'
  if (!Array.isArray(item.focuses) || item.focuses.length > 8 || !item.focuses.every((focus) => ALLIANCE_FOCUSES.includes(focus as AllianceFocus))) return 'A civic alliance focus list is not valid.'
  if (!Array.isArray(item.memberIds) || item.memberIds.length > 48 || !item.memberIds.every((id) => typeof id === 'string' && id.length <= 48)) return 'A civic alliance member list is not valid.'
  if (typeof item.budget !== 'number' || item.budget < 0 || item.budget > 10000) return 'A civic alliance budget is not valid.'
  if (typeof item.charter !== 'string' || item.charter.length > 240 || !peacefulAllianceText(item.charter)) return 'A civic alliance charter is not valid.'
  if (!Array.isArray(item.projects) || item.projects.length > 30) return 'A civic alliance project list is not valid.'
  for (const project of item.projects) {
    if (!project || typeof project !== 'object') return 'A civic alliance project is not valid.'
    const record = project as Record<string, unknown>
    if (typeof record.id !== 'string' || record.id.length > 48) return 'A civic alliance project is not valid.'
    if (!ALLIANCE_PROJECTS.includes(record.title as AllianceProject)) return 'A civic alliance project is not valid.'
    if (typeof record.at !== 'number') return 'A civic alliance project is not valid.'
    if (typeof record.note !== 'string' || record.note.length > 180 || !peacefulAllianceText(record.note)) return 'A civic alliance project is not valid.'
  }
  if (!Array.isArray(item.log) || item.log.length > 40) return 'A civic alliance log is not valid.'
  for (const entry of item.log) {
    if (!entry || typeof entry !== 'object') return 'A civic alliance log is not valid.'
    const row = entry as Record<string, unknown>
    if (typeof row.at !== 'number' || typeof row.text !== 'string' || row.text.length > 180 || !peacefulAllianceText(row.text)) return 'A civic alliance log is not valid.'
  }
  return ''
}

export function ensureAlliances<T extends AllianceWorld>(world: T): T {
  const councils = world.civicCouncils ?? []
  const known = new Set(councils.map((item) => item.id))
  let alliances = Array.isArray(world.civicAlliances) ? world.civicAlliances.filter((item) => !allianceProblem(item)) : []
  if (world.alliancesReady !== true) {
    for (const starter of starterAlliances()) {
      if (!alliances.some((item) => item.id === starter.id)) alliances.push(starter)
    }
  }
  alliances = alliances.slice(0, 24).map((alliance) => ({
    ...alliance,
    memberIds: alliance.memberIds.filter((id) => known.size === 0 || known.has(id)).slice(0, 48),
    focuses: alliance.focuses.filter((focus) => ALLIANCE_FOCUSES.includes(focus)),
    projects: alliance.projects.slice(0, 30),
    log: alliance.log.slice(0, 40),
  }))
  return {
    ...world,
    alliancesReady: true,
    civicAlliances: alliances,
    showAllianceArcs: world.showAllianceArcs !== false,
    allianceFlightPass: world.allianceFlightPass === true,
  }
}

function touch(alliance: CivicAlliance, text: string): CivicAlliance {
  return { ...alliance, log: [{ at: Date.now(), text: text.slice(0, 180) }, ...alliance.log].slice(0, 40) }
}

export function createAlliance<T extends AllianceWorld>(world: T, input: { name: string; color: string; focuses: AllianceFocus[]; memberIds: string[] }): { world?: T; error?: string; note?: string } {
  const ready = ensureAlliances(world)
  const problem = allianceNameProblem(input.name)
  if (problem) return { error: problem }
  if ((ready.civicAlliances ?? []).length >= 24) return { error: 'The fictional alliance list is full.' }
  const color = /^#[0-9a-fA-F]{6}$/.test(input.color) ? input.color : '#7aa2ff'
  const focuses = input.focuses.filter((focus) => ALLIANCE_FOCUSES.includes(focus))
  const known = new Set((ready.civicCouncils ?? []).map((item) => item.id))
  const memberIds = [...new Set(input.memberIds.filter((id) => known.has(id)))]
  if (memberIds.length < 2) return { error: 'Choose at least two fictional councils.' }
  const alliance: CivicAlliance = {
    id: `ally-${Date.now().toString(36)}`,
    name: input.name.trim(),
    color,
    focuses: focuses.length ? focuses : ['Parks & Wildlife Care'],
    memberIds,
    budget: 12,
    charter: `${input.name.trim()} shares peaceful fictional projects among member councils.`.slice(0, 240),
    projects: [],
    log: [{ at: Date.now(), text: `Created fictional alliance ${input.name.trim()}.` }],
  }
  return { world: { ...ready, civicAlliances: [...(ready.civicAlliances ?? []), alliance] }, note: `Created ${ALLIANCE_BANNER}: ${alliance.name}.` }
}

export function updateAlliance<T extends AllianceWorld>(world: T, id: string, patch: Partial<Pick<CivicAlliance, 'name' | 'color' | 'focuses' | 'charter'>>): { world?: T; error?: string } {
  const ready = ensureAlliances(world)
  if (patch.name !== undefined) {
    const problem = allianceNameProblem(patch.name)
    if (problem) return { error: problem }
  }
  if (patch.color !== undefined && !/^#[0-9a-fA-F]{6}$/.test(patch.color)) return { error: 'Choose a color accent.' }
  if (patch.charter !== undefined && (patch.charter.length > 240 || !peacefulAllianceText(patch.charter))) return { error: 'Alliance charters must stay fictional and peaceful.' }
  if (patch.focuses && (!patch.focuses.length || patch.focuses.some((focus) => !ALLIANCE_FOCUSES.includes(focus)))) return { error: 'Choose at least one peaceful focus area.' }
  return {
    world: {
      ...ready,
      civicAlliances: (ready.civicAlliances ?? []).map((item) => item.id === id ? touch({
        ...item,
        name: patch.name?.trim() ?? item.name,
        color: patch.color ?? item.color,
        focuses: patch.focuses ?? item.focuses,
        charter: patch.charter?.slice(0, 240) ?? item.charter,
      }, `Updated fictional alliance ${patch.name?.trim() || item.name}.`) : item),
    },
  }
}

export function setAllianceMember<T extends AllianceWorld>(world: T, id: string, memberId: string, join: boolean): { world?: T; error?: string; note?: string } {
  const ready = ensureAlliances(world)
  const alliance = (ready.civicAlliances ?? []).find((item) => item.id === id)
  const council = (ready.civicCouncils ?? []).find((item) => item.id === memberId)
  if (!alliance || !council) return { error: 'Choose a fictional alliance and council.' }
  const memberIds = join ? [...new Set([...alliance.memberIds, memberId])] : alliance.memberIds.filter((item) => item !== memberId)
  const note = join ? `${council.placeName} joined ${alliance.name}.` : `${council.placeName} left ${alliance.name}.`
  return {
    world: { ...ready, civicAlliances: (ready.civicAlliances ?? []).map((item) => item.id === id ? touch({ ...item, memberIds }, note) : item) },
    note,
  }
}

export function dissolveAlliance<T extends AllianceWorld>(world: T, id: string): { world?: T; error?: string; note?: string } {
  const ready = ensureAlliances(world)
  const alliance = (ready.civicAlliances ?? []).find((item) => item.id === id)
  if (!alliance) return { error: 'Choose a fictional alliance to dissolve.' }
  return { world: { ...ready, civicAlliances: (ready.civicAlliances ?? []).filter((item) => item.id !== id) }, note: `Dissolved fictional alliance ${alliance.name}.` }
}

export function poolAllianceCredits<T extends AllianceWorld>(world: T, id: string, amount = 4): { world?: T; error?: string; note?: string } {
  const ready = ensureAlliances(world)
  const alliance = (ready.civicAlliances ?? []).find((item) => item.id === id)
  if (!alliance) return { error: 'Choose a fictional alliance.' }
  const credits = ready.economy.regionalCredits ?? 80
  if (credits < amount) return { error: 'Not enough virtual regional credits to pool.' }
  return {
    world: {
      ...ready,
      economy: { ...ready.economy, regionalCredits: credits - amount },
      civicAlliances: (ready.civicAlliances ?? []).map((item) => item.id === id ? touch({ ...item, budget: item.budget + amount }, `Pooled ${amount} virtual credits.`) : item),
    },
    note: `Pooled ${amount} virtual credits into ${alliance.name}.`,
  }
}

export function memberSettlements(world: AllianceWorld, alliance: CivicAlliance): Settlement[] {
  const ids = new Set<string>()
  for (const memberId of alliance.memberIds) {
    const country = (world.fictionalCountries ?? []).find((item) => item.id === memberId)
    if (country) country.settlementIds.forEach((id) => ids.add(id))
    else if (memberId === 'brightvane-region') world.settlements.filter((item) => item.scope !== 'global').forEach((item) => ids.add(item.id))
    else ids.add(memberId)
  }
  return world.settlements.filter((item) => ids.has(item.id))
}

export function alliancePins(world: AllianceWorld, alliance: CivicAlliance): { lat: number; lon: number; name: string }[] {
  return memberSettlements(world, alliance).map((item) => ({ lat: item.lat, lon: item.lon, name: item.name }))
}

export function allianceArcPairs(world: AllianceWorld): { allianceId: string; name: string; color: string; from: { lat: number; lon: number }; to: { lat: number; lon: number } }[] {
  const pairs: { allianceId: string; name: string; color: string; from: { lat: number; lon: number }; to: { lat: number; lon: number } }[] = []
  for (const alliance of world.civicAlliances ?? []) {
    const pins = alliancePins(world, alliance)
    for (let index = 1; index < pins.length; index += 1) {
      pairs.push({
        allianceId: alliance.id,
        name: alliance.name,
        color: alliance.color,
        from: { lat: pins[index - 1].lat, lon: pins[index - 1].lon },
        to: { lat: pins[index].lat, lon: pins[index].lon },
      })
    }
  }
  return pairs
}

export function runAllianceProject<T extends AllianceWorld>(world: T, id: string, project: AllianceProject): { world?: T; error?: string; note?: string } {
  const ready = ensureAlliances(world)
  const alliance = (ready.civicAlliances ?? []).find((item) => item.id === id)
  if (!alliance) return { error: 'Choose a fictional alliance.' }
  if (!ALLIANCE_PROJECTS.includes(project)) return { error: 'Choose a peaceful fictional project.' }
  if (alliance.budget < 6) return { error: 'Pool more virtual credits before funding that project.' }
  const members = memberSettlements(ready, alliance)
  let next: T = { ...ready }
  let note = `${project} funded by ${alliance.name}. Virtual credits only.`
  if (project === 'Joint Clean-Water & Solar Grant') {
    const countryIds = new Set(alliance.memberIds)
    for (const settlement of members) {
      const country = (ready.fictionalCountries ?? []).find((item) => item.settlementIds.includes(settlement.id))
      if (country) countryIds.add(country.id)
    }
    next = {
      ...next,
      fictionalCountries: (next.fictionalCountries ?? []).map((country) => {
        if (!countryIds.has(country.id)) return country
        const meters = { ...country.meters, water: Math.min(100, country.meters.water + 8), power: Math.min(100, country.meters.power + 8) }
        return { ...country, meters, developmentIndex: developmentIndex(meters) }
      }),
      settlements: next.settlements.map((item) => members.some((member) => member.id === item.id) ? { ...item, livability: Math.min(100, (item.livability ?? 60) + 2) } : item),
    }
    note = `Joint Clean-Water & Solar Grant raised fictional water and solar meters for ${alliance.name} members.`
  }
  if (project === 'Shared School Exchange & Library Network') {
    next = { ...next, schools: (next.schools ?? []).map((school) => members.some((member) => member.id === school.settlementId) ? { ...school, libraryCount: Math.min(4000, school.libraryCount + 16) } : school) }
    note = `Shared School Exchange & Library Network added fictional library books for ${alliance.name} members.`
  }
  if (project === 'Discounted Regional/Global Flight Pass') {
    next = { ...next, allianceFlightPass: true }
    note = `Discounted fictional flight pass is active for ${alliance.name}. Virtual credits only.`
  }
  if (project === 'Joint Seasonal Festival') {
    const season = next.seasonId ?? 'Summer'
    const celebrations: Celebration[] = members.slice(0, 12).map((member, index) => ({
      id: `allyfest-${alliance.id.slice(0, 10)}-${index}-${member.id}`.slice(0, 48),
      traditionId: 'alliance-festival',
      name: `${alliance.name} festival`.slice(0, 60),
      season,
      settlementId: member.id,
      decoration: 'Lanterns',
      meal: 'Shared festival plate',
      at: Date.now(),
    }))
    next = { ...next, celebrations: [...celebrations, ...(next.celebrations ?? [])].slice(0, 20) }
    note = `Joint Seasonal Festival banners are active across ${alliance.name} members.`
  }
  if (project === 'Civilian Orbital Science Satellite') {
    const sats = [...(next.deployedSats ?? [])]
    if (sats.length >= 24) return { error: 'The fictional satellite list is full.' }
    sats.unshift({ id: `sat-${Date.now().toString(36)}`, name: `${alliance.name} Science`.slice(0, 48), mission: 'Science Probe', at: Date.now(), altitudeKm: 420 })
    next = { ...next, deployedSats: sats.slice(0, 24) }
    note = `Civilian Orbital Science Satellite recorded for ${alliance.name}. Open Satellites or VaneOrbit Spaceport to review it.`
  }
  const record: AllianceRecord = { id: `proj-${Date.now().toString(36)}`, title: project, at: Date.now(), note: note.slice(0, 180) }
  next = {
    ...next,
    civicAlliances: (next.civicAlliances ?? []).map((item) => item.id === id ? touch({ ...item, budget: item.budget - 6, projects: [record, ...item.projects].slice(0, 30) }, note) : item),
  }
  return { world: next, note }
}

export function alliancesForMember(world: AllianceWorld, memberId: string): CivicAlliance[] {
  const country = (world.fictionalCountries ?? []).find((item) => item.id === memberId || item.settlementIds.includes(memberId))
  const settlement = world.settlements.find((item) => item.id === memberId)
  return (world.civicAlliances ?? []).filter((alliance) => alliance.memberIds.some((id) => {
    if (id === memberId || id === country?.id) return true
    if (id === 'brightvane-region' && settlement && settlement.scope !== 'global') return true
    return Boolean(country && world.settlements.some((item) => item.id === id && country.settlementIds.includes(item.id)))
  }))
}

export function alliancesForPlace(world: AllianceWorld, place: string): CivicAlliance[] {
  const country = (world.fictionalCountries ?? []).find((item) => item.name === place || item.id === place)
  if (country) return alliancesForMember(world, country.id)
  const settlementIds = world.settlements.filter((item) => item.country === place || item.atlasName === place || item.name === place).map((item) => item.id)
  const found = new Map<string, CivicAlliance>()
  for (const id of settlementIds) for (const alliance of alliancesForMember(world, id)) found.set(alliance.id, alliance)
  return [...found.values()]
}

export function councilLabel(council: CivicCouncil): string {
  if (council.scope === 'country') return `Civic Council — ${council.placeName}`
  if (council.scope === 'region') return `Town Council — ${council.placeName} Region`
  return `${council.placeName}`
}

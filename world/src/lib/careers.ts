import { findPii } from './pii'
import { depositWithTax, type TaxWorld } from './worldTax'
import { HOUSE_CAPACITY } from './houses'
import { HOME_SETTLEMENT_ID, type Settlement } from './settlements'
import { countryForSettlement, housingRoom, type FictionalCountry } from './fictionalCountries'
import type { Airport, Flight } from './air'
import type { TileId } from './world'
import { SPACEPORT_ID } from './spaceport'

export const JOBS_BANNER = 'Fictional simulated jobs and virtual credits only. Not real listings, salaries, applications, recruiting, licenses, or employers.'
export const MAX_CAREER_OPENINGS = 960
export const CAREER_CATEGORIES = [
  'Dining & Hospitality',
  'Parks, Trails & Pets',
  'Transit, Streets & Bridges',
  'Community Safety',
  'Homes & Construction',
  'Food, Farming & Clean Water',
  'Air Travel',
  'Spaceport & Clean Energy',
  'Education, Health & Science',
  'Banking & Savings',
] as const
export type CareerCategory = (typeof CAREER_CATEGORIES)[number]
export const SKILL_LEVELS = ['Apprentice', 'Experienced', 'Lead'] as const
export type SkillLevel = (typeof SKILL_LEVELS)[number]
export const COMMUTE_MODES = ['remote', 'shuttle', 'flight', 'relocate'] as const
export type CommuteMode = (typeof COMMUTE_MODES)[number]

export type CareerOpening = {
  id: string
  title: string
  category: CareerCategory
  settlementId: string
  country: string
  continent: string
  status: 'open' | 'filled'
  remote: boolean
  wage: number
  assigneeId: string
  assigneeName: string
  commute: CommuteMode | ''
  skill: SkillLevel
  shifts: number
  custom: boolean
  training: boolean
}

export type CareerWorld = {
  settlements: Settlement[]
  activeSettlementId: string
  residents: Settlement['residents']
  houses: Settlement['houses']
  tiles: TileId[][]
  airports: Airport[]
  flights: Flight[]
  economy: { regionalCredits?: number }
  travelStamps?: { id: string; citizenId: string; citizenName: string; settlementId: string; settlementName: string; country: string; at: number; note: string }[]
  fictionalCountries?: FictionalCountry[]
  jobsReady?: boolean
  careerOpenings?: CareerOpening[]
  showJobsHeatmap?: boolean
}

const CATALOG: { title: string; category: CareerCategory; tiles: TileId[]; wage: number; remote: boolean; spaceport?: boolean; air?: boolean; energy?: boolean }[] = [
  { title: 'Chef', category: 'Dining & Hospitality', tiles: ['restaurant'], wage: 6, remote: false },
  { title: 'Baker', category: 'Dining & Hospitality', tiles: ['restaurant', 'market'], wage: 5, remote: false },
  { title: 'Barista', category: 'Dining & Hospitality', tiles: ['restaurant'], wage: 4, remote: false },
  { title: 'Server', category: 'Dining & Hospitality', tiles: ['restaurant'], wage: 4, remote: false },
  { title: 'Market Vendor', category: 'Dining & Hospitality', tiles: ['market'], wage: 4, remote: false },
  { title: 'Park Grounds Crew', category: 'Parks, Trails & Pets', tiles: ['park'], wage: 4, remote: false },
  { title: 'Botanical Gardener', category: 'Parks, Trails & Pets', tiles: ['park', 'garden'], wage: 5, remote: false },
  { title: 'Trail Guide', category: 'Parks, Trails & Pets', tiles: ['trail', 'mountain'], wage: 5, remote: false },
  { title: 'Dog Park Attendant', category: 'Parks, Trails & Pets', tiles: ['dogpark'], wage: 4, remote: false },
  { title: 'Pet Care Helper', category: 'Parks, Trails & Pets', tiles: ['dogpark', 'park'], wage: 4, remote: true },
  { title: 'EV Shuttle Driver', category: 'Transit, Streets & Bridges', tiles: ['ev', 'street', 'lane'], wage: 5, remote: false },
  { title: 'Road Crew', category: 'Transit, Streets & Bridges', tiles: ['lane', 'street', 'road', 'highway'], wage: 5, remote: false },
  { title: 'Bridge Inspector', category: 'Transit, Streets & Bridges', tiles: ['bridge', 'footbridge', 'span'], wage: 6, remote: false },
  { title: 'Traffic Planner', category: 'Transit, Streets & Bridges', tiles: ['street', 'avenue'], wage: 6, remote: true },
  { title: 'Community Safety Officer', category: 'Community Safety', tiles: ['station'], wage: 6, remote: false },
  { title: 'Lost-Pet & Mediation Coordinator', category: 'Community Safety', tiles: ['station', 'hall'], wage: 5, remote: true },
  { title: 'Crosswalk Safety Guide', category: 'Community Safety', tiles: ['lane', 'street'], wage: 4, remote: false },
  { title: 'Carpenter', category: 'Homes & Construction', tiles: ['cottage', 'workshop', 'duplex'], wage: 6, remote: false },
  { title: 'Solar Roofer', category: 'Homes & Construction', tiles: ['solar', 'ecohome'], wage: 6, remote: false },
  { title: 'Green Architect', category: 'Homes & Construction', tiles: ['hall', 'courtyard'], wage: 7, remote: true },
  { title: 'Electrician', category: 'Homes & Construction', tiles: ['solar', 'workshop'], wage: 6, remote: false },
  { title: 'Orchard Grower', category: 'Food, Farming & Clean Water', tiles: ['orchard', 'garden'], wage: 5, remote: false },
  { title: 'Greenhouse Tech', category: 'Food, Farming & Clean Water', tiles: ['greenhouse', 'garden'], wage: 5, remote: false },
  { title: 'Clean-Water Technician', category: 'Food, Farming & Clean Water', tiles: ['pump', 'water', 'creek'], wage: 6, remote: false },
  { title: 'Irrigation Planner', category: 'Food, Farming & Clean Water', tiles: ['pump', 'garden'], wage: 5, remote: true },
  { title: 'Regional Pilot', category: 'Air Travel', tiles: ['runway', 'terminal'], wage: 8, remote: false, air: true },
  { title: 'Flight Attendant', category: 'Air Travel', tiles: ['terminal'], wage: 6, remote: false, air: true },
  { title: 'Ground Crew', category: 'Air Travel', tiles: ['runway', 'hangar'], wage: 5, remote: false, air: true },
  { title: 'Hangar Mechanic', category: 'Air Travel', tiles: ['hangar'], wage: 6, remote: false, air: true },
  { title: 'Astronaut', category: 'Spaceport & Clean Energy', tiles: ['mission', 'launchpad'], wage: 9, remote: false, spaceport: true },
  { title: 'Flight Director', category: 'Spaceport & Clean Energy', tiles: ['mission'], wage: 9, remote: false, spaceport: true },
  { title: 'Launch Engineer', category: 'Spaceport & Clean Energy', tiles: ['highbay', 'tower', 'launchpad'], wage: 8, remote: false, spaceport: true },
  { title: 'Payload Technician', category: 'Spaceport & Clean Energy', tiles: ['satdeck', 'hangar'], wage: 7, remote: false, spaceport: true },
  { title: 'EV / Robotics Engineer', category: 'Spaceport & Clean Energy', tiles: ['robot', 'ev', 'solar'], wage: 8, remote: true, energy: true },
  { title: 'Battery / Solar Tech', category: 'Spaceport & Clean Energy', tiles: ['solar'], wage: 7, remote: false, energy: true },
  { title: 'School Teacher', category: 'Education, Health & Science', tiles: ['school'], wage: 6, remote: false },
  { title: 'Librarian', category: 'Education, Health & Science', tiles: ['library', 'school'], wage: 5, remote: true },
  { title: 'Community Clinic Nurse', category: 'Education, Health & Science', tiles: ['clinic'], wage: 7, remote: false },
  { title: 'Climate / Astrobiology Researcher', category: 'Education, Health & Science', tiles: ['library', 'beacon', 'greenhouse'], wage: 7, remote: true },
]

const BLOCKED = /\b(weapon|gun|rifle|missile|military|army|police badge|recruit|salary|hiring bonus)\b/i
const WORKER_NAMES = ['Ari', 'Bea', 'Cal', 'Dee', 'Eli', 'Fay', 'Gus', 'Hal', 'Ira', 'Jun', 'Kit', 'Lou']

function hasTile(settlement: Settlement, tiles: TileId[]): boolean {
  return settlement.tiles.some((row) => row.some((tile) => tiles.includes(tile)))
}

function placeOf(settlement: Settlement): { country: string; continent: string } {
  if (settlement.continent === 'Fictional') return { country: settlement.country || 'Fictional', continent: 'Fictional' }
  if (settlement.country && settlement.country !== 'Brightvane Region') return { country: settlement.country, continent: settlement.continent || 'Global' }
  return { country: 'Brightvane Region', continent: 'Home Region' }
}

function openingFor(settlement: Settlement, entry: (typeof CATALOG)[number], training = false): CareerOpening {
  const place = placeOf(settlement)
  return {
    id: `job-${settlement.id}-${entry.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}${training ? '-train' : ''}`,
    title: entry.title,
    category: entry.category,
    settlementId: settlement.id,
    country: place.country,
    continent: place.continent,
    status: 'open',
    remote: entry.remote,
    wage: entry.wage,
    assigneeId: '',
    assigneeName: '',
    commute: '',
    skill: 'Apprentice',
    shifts: 0,
    custom: false,
    training,
  }
}

export function seedSettlementJobs(settlement: Settlement): CareerOpening[] {
  const spaceport = settlement.id === SPACEPORT_ID
  const energy = settlement.id === 'quarryfen' || spaceport
  const picked = CATALOG.filter((entry) => {
    if (entry.spaceport) return spaceport
    if (entry.air) return hasTile(settlement, ['runway', 'terminal', 'hangar'])
    if (entry.energy) return energy || hasTile(settlement, entry.tiles)
    return hasTile(settlement, entry.tiles)
  })
  const fallback = CATALOG.filter((entry) => ['Market Vendor', 'Clean-Water Technician', 'Community Safety Officer', 'School Teacher', 'Road Crew'].includes(entry.title))
  const pool = picked.length ? picked : fallback
  const chosen: typeof CATALOG = []
  for (const category of CAREER_CATEGORIES) {
    const match = pool.find((entry) => entry.category === category && !chosen.includes(entry))
    if (match) chosen.push(match)
  }
  for (const entry of pool) {
    if (chosen.length >= 12) break
    if (!chosen.includes(entry)) chosen.push(entry)
  }
  return chosen.slice(0, 12).map((entry) => openingFor(settlement, entry))
}

export function ensureCareers<T extends CareerWorld>(world: T): T {
  const openings = Array.isArray(world.careerOpenings) ? world.careerOpenings.filter((item) => item && typeof item.id === 'string') : []
  const next = [...openings]
  for (const settlement of world.settlements) {
    if (next.some((item) => item.settlementId === settlement.id)) continue
    if (next.length >= MAX_CAREER_OPENINGS) break
    next.push(...seedSettlementJobs(settlement))
  }
  return {
    ...world,
    careerOpenings: next.slice(0, MAX_CAREER_OPENINGS).map((item) => ({
      ...item,
      status: item.status === 'filled' ? 'filled' : 'open',
      skill: SKILL_LEVELS.includes(item.skill) ? item.skill : 'Apprentice',
      shifts: typeof item.shifts === 'number' ? item.shifts : 0,
      assigneeId: item.assigneeId || '',
      assigneeName: item.assigneeName || '',
      commute: item.commute || '',
    })),
    jobsReady: true,
    showJobsHeatmap: world.showJobsHeatmap === true,
  }
}

export function careerProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A career opening is not valid.'
  const job = value as Record<string, unknown>
  if (typeof job.id !== 'string' || !job.id || job.id.length > 80) return 'A career opening id is not valid.'
  if (typeof job.title !== 'string' || !job.title.trim() || job.title.length > 48) return 'A career title is not valid.'
  if (!CAREER_CATEGORIES.includes(job.category as CareerCategory)) return 'A career category is not valid.'
  if (typeof job.settlementId !== 'string' || !job.settlementId || job.settlementId.length > 48) return 'A career settlement is not valid.'
  if (job.status !== 'open' && job.status !== 'filled') return 'A career status is not valid.'
  if (typeof job.wage !== 'number' || job.wage < 1 || job.wage > 20) return 'A career wage is not valid.'
  if (job.remote !== undefined && typeof job.remote !== 'boolean') return 'A career remote flag is not valid.'
  return ''
}

export function jobTitleProblem(title: string): string {
  const trimmed = title.trim()
  if (!trimmed || trimmed.length > 48) return 'Enter a short fictional job title.'
  if (findPii(trimmed).length || BLOCKED.test(trimmed)) return 'That job title must stay fictional, peaceful, and free of personal data.'
  return ''
}

export function postCareerJob<T extends CareerWorld>(world: T, input: { title: string; category: CareerCategory; settlementId: string; remote: boolean; wage: number }): { world?: T; error?: string; note?: string } {
  const problem = jobTitleProblem(input.title)
  if (problem) return { error: problem }
  if (!CAREER_CATEGORIES.includes(input.category)) return { error: 'Choose a fictional job category.' }
  const settlement = world.settlements.find((item) => item.id === input.settlementId)
  if (!settlement) return { error: 'Choose a fictional settlement for the new job.' }
  const openings = world.careerOpenings ?? []
  if (openings.length >= MAX_CAREER_OPENINGS) return { error: 'The fictional jobs board is full.' }
  const place = placeOf(settlement)
  const wage = Math.max(1, Math.min(20, Math.round(input.wage) || 5))
  const opening: CareerOpening = {
    id: `job-custom-${Date.now().toString(36)}`,
    title: input.title.trim(),
    category: input.category,
    settlementId: settlement.id,
    country: place.country,
    continent: place.continent,
    status: 'open',
    remote: input.remote,
    wage,
    assigneeId: '',
    assigneeName: '',
    commute: '',
    skill: 'Apprentice',
    shifts: 0,
    custom: true,
    training: false,
  }
  return { world: { ...world, careerOpenings: [...openings, opening] }, note: `Posted fictional job ${opening.title} in ${settlement.name}. ${JOBS_BANNER}` }
}

function findCitizen(world: CareerWorld, citizenId: string) {
  for (const settlement of world.settlements) {
    const resident = settlement.residents.find((item) => item.id === citizenId)
    if (resident) return { resident, settlement }
  }
  const resident = world.residents.find((item) => item.id === citizenId)
  return resident ? { resident, settlement: world.settlements.find((item) => item.id === world.activeSettlementId) } : null
}

export function assignCareer<T extends CareerWorld>(world: T, jobId: string, citizenId: string, mode: CommuteMode): { world?: T; error?: string; note?: string } {
  const job = world.careerOpenings?.find((item) => item.id === jobId)
  if (!job || job.status !== 'open') return { error: 'Choose an open fictional job.' }
  const dest = world.settlements.find((item) => item.id === job.settlementId)
  if (!dest) return { error: 'That fictional workplace is missing.' }
  if (mode === 'remote' && !job.remote) return { error: 'That fictional job is not remote-friendly.' }
  const found = findCitizen(world, citizenId)
  if (!found) return { error: 'Choose a fictional citizen.' }
  if (mode === 'relocate' && found.settlement?.id !== dest.id) {
    if (dest.residents.length >= 24) return { error: 'That fictional settlement already has the maximum sample residents.' }
    if (housingRoom(dest) < 1) return { error: 'That fictional settlement has no open housing for a relocation.' }
  }
  if (mode === 'flight') {
    const from = world.airports.find((item) => item.settlementId === (found.settlement?.id ?? world.activeSettlementId))
    const to = world.airports.find((item) => item.settlementId === dest.id)
    if (!from || !to) return { error: 'A fictional flight commute needs airports at both settlements.' }
  }
  let settlements = world.settlements.map((settlement) => ({ ...settlement, residents: settlement.residents.map((resident) => ({ ...resident })) }))
  let stamps = [...(world.travelStamps ?? [])]
  if (mode === 'relocate' && found.settlement && found.settlement.id !== dest.id) {
    settlements = settlements.map((settlement) => {
      if (settlement.id === found.settlement?.id) return { ...settlement, residents: settlement.residents.filter((resident) => resident.id !== citizenId) }
      if (settlement.id === dest.id) {
        const moved = { ...found.resident, role: job.title, activity: `Working in ${dest.name}`, why: `Why: A fictional relocation started the ${job.title} role.` }
        const houses = settlement.houses.map((house, index) => index === 0 && house.residentIds.length < (HOUSE_CAPACITY[house.style] ?? 2) ? { ...house, residentIds: [...house.residentIds, citizenId] } : house)
        return { ...settlement, residents: [...settlement.residents, moved], houses }
      }
      return settlement
    })
    stamps = [...stamps, { id: `stamp-${Date.now().toString(36)}`, citizenId, citizenName: found.resident.name, settlementId: dest.id, settlementName: dest.name, country: dest.country || 'Brightvane Region', at: Date.now(), note: 'Virtual travel stamp for a fictional job relocation. Not a passport.' }].slice(-80)
  } else {
    settlements = settlements.map((settlement) => ({
      ...settlement,
      residents: settlement.residents.map((resident) => resident.id === citizenId ? { ...resident, role: job.title, activity: mode === 'remote' ? `Remote ${job.title}` : `Commuting to ${job.title} in ${dest.name}`, why: `Why: A fictional ${mode} assignment started.` } : resident),
    }))
  }
  const openings = (world.careerOpenings ?? []).map((item) => item.id === jobId ? { ...item, status: 'filled' as const, assigneeId: citizenId, assigneeName: found.resident.name, commute: mode } : item)
  const active = settlements.find((item) => item.id === world.activeSettlementId)
  const next = syncJobsMeter({ ...world, settlements, careerOpenings: openings, travelStamps: stamps, residents: active?.residents ?? world.residents })
  return { world: next, note: `Assigned fictional citizen ${found.resident.name} as ${job.title} in ${dest.name} (${mode}). Virtual credits only.` }
}

export function spawnCareerWorker<T extends CareerWorld>(world: T, jobId: string): { world?: T; error?: string; note?: string } {
  const job = world.careerOpenings?.find((item) => item.id === jobId)
  const dest = world.settlements.find((item) => item.id === job?.settlementId)
  if (!job || !dest) return { error: 'Choose an open fictional job.' }
  if (dest.residents.length >= 24) return { error: 'That fictional settlement already has the maximum sample residents.' }
  const name = WORKER_NAMES.find((item) => !dest.residents.some((resident) => resident.name === item)) ?? `Worker ${dest.residents.length + 1}`
  const resident = { id: `${dest.id}-worker-${Date.now().toString(36)}`, name, role: job.title, favorite: 'hall' as TileId, greeting: 'A fictional worker joined the sample jobs board.', color: '#7ee0a3', activity: `Starting ${job.title}`, why: 'Why: A fictional resident worker filled a sample opening.' }
  const settlements = world.settlements.map((settlement) => settlement.id === dest.id ? { ...settlement, residents: [...settlement.residents, resident] } : settlement)
  const openings = (world.careerOpenings ?? []).map((item) => item.id === jobId ? { ...item, status: 'filled' as const, assigneeId: resident.id, assigneeName: resident.name, commute: 'relocate' as const } : item)
  const active = settlements.find((item) => item.id === world.activeSettlementId)
  return { world: syncJobsMeter({ ...world, settlements, careerOpenings: openings, residents: active?.residents ?? world.residents }), note: `Spawned fictional resident worker ${name} for ${job.title} in ${dest.name}.` }
}

export function runCareerShift<T extends CareerWorld>(world: T, jobId: string): { world?: T; error?: string; note?: string } {
  const job = world.careerOpenings?.find((item) => item.id === jobId)
  if (!job || job.status !== 'filled') return { error: 'Choose a filled fictional job for the simulated shift.' }
  const shifts = job.shifts + 1
  const skill: SkillLevel = shifts >= 6 ? 'Lead' : shifts >= 3 ? 'Experienced' : 'Apprentice'
  const settlements = world.settlements.map((settlement) => settlement.id === job.settlementId ? { ...settlement, livability: Math.min(100, (settlement.livability ?? 60) + 1) } : settlement)
  const openings = (world.careerOpenings ?? []).map((item) => item.id === jobId ? { ...item, shifts, skill } : item)
  const shifted = syncJobsMeter({ ...world, settlements, careerOpenings: openings })
  const taxWorld = shifted as T & TaxWorld
  const household = taxWorld.settlements.find((item) => item.id === job.settlementId)?.households.find((item) => item.memberIds.includes(job.assigneeId))
  const account = (taxWorld.bankAccounts ?? []).find((item) => item.kind === 'checking' && household && item.ownerId === household.id)
    ?? (taxWorld.bankAccounts ?? []).find((item) => item.kind === 'checking' && item.settlementId === job.settlementId)
  if (account && job.assigneeId && job.assigneeId !== 'owen-vane') {
    const deposited = depositWithTax(taxWorld, { gross: job.wage, settlementId: job.settlementId, citizenId: job.assigneeId, citizenName: job.assigneeName || 'A fictional worker', accountId: account.id })
    if (deposited.world) return { world: deposited.world as T, note: `${job.assigneeName || 'A fictional worker'} finished a simulated ${job.title} shift. Skill ${skill}. ${deposited.note}` }
  }
  const taxed = depositWithTax(taxWorld, { gross: job.wage, settlementId: job.settlementId, citizenId: job.assigneeId || 'worker', citizenName: job.assigneeName || 'A fictional worker', accountId: '' })
  if (taxed.world) {
    const credits = Math.min(100000, (taxed.world.economy.regionalCredits ?? 80) + taxed.net)
    return { world: { ...taxed.world, economy: { ...taxed.world.economy, regionalCredits: credits } } as T, note: `${job.assigneeName || 'A fictional worker'} finished a simulated ${job.title} shift. Skill ${skill}. ${taxed.note}` }
  }
  const credits = Math.min(100000, (world.economy.regionalCredits ?? 80) + job.wage)
  return { world: { ...shifted, economy: { ...shifted.economy, regionalCredits: credits } }, note: `${job.assigneeName || 'A fictional worker'} finished a simulated ${job.title} shift. Skill ${skill}. Virtual wage ${job.wage}.` }
}

export function openTrainingJobs<T extends CareerWorld>(world: T, settlementId: string): T {
  const settlement = world.settlements.find((item) => item.id === settlementId)
  if (!settlement) return world
  const openings = [...(world.careerOpenings ?? [])]
  for (const title of ['Clean-Water Technician', 'Battery / Solar Tech', 'School Teacher', 'Community Clinic Nurse']) {
    const entry = CATALOG.find((item) => item.title === title)
    if (!entry || openings.some((item) => item.settlementId === settlementId && item.title === title && item.training)) continue
    if (openings.length >= MAX_CAREER_OPENINGS) break
    openings.push(openingFor(settlement, entry, true))
  }
  return { ...world, careerOpenings: openings }
}

function syncJobsMeter<T extends CareerWorld>(world: T): T {
  const countries = (world.fictionalCountries ?? []).map((country) => {
    const jobs = (world.careerOpenings ?? []).filter((job) => country.settlementIds.includes(job.settlementId))
    const filled = jobs.filter((job) => job.status === 'filled').length
    const jobsMeter = jobs.length ? Math.round((filled / jobs.length) * 100) : country.meters.jobs
    const meters = { ...country.meters, jobs: Math.max(country.meters.jobs, jobsMeter) }
    const developmentIndex = Math.round((meters.water + meters.power + meters.clinic + meters.school + meters.roads + meters.food + meters.jobs) / 7)
    return { ...country, meters, developmentIndex }
  })
  return { ...world, fictionalCountries: countries }
}

export function openJobCount(world: CareerWorld, settlementId: string): number {
  return (world.careerOpenings ?? []).filter((job) => job.settlementId === settlementId && job.status === 'open').length
}

export function careerCitizens(world: CareerWorld): { id: string; name: string; town: string }[] {
  return world.settlements.flatMap((settlement) => settlement.residents.map((resident) => ({ id: resident.id, name: resident.name, town: settlement.name })))
}

export function homeRegionJob(job: CareerOpening): boolean {
  return job.continent === 'Home Region' || job.settlementId === HOME_SETTLEMENT_ID
}

export function developingJob(world: CareerWorld, job: CareerOpening): boolean {
  return job.continent === 'Fictional' || Boolean(countryForSettlement(world, job.settlementId)) || world.settlements.find((item) => item.id === job.settlementId)?.developing === true
}

import { findPii } from './pii'
import { HOME_SETTLEMENT_ID, syncActiveSettlement, type Settlement } from './settlements'
import { countryForSettlement, type FictionalCountry } from './fictionalCountries'
import type { CareerOpening, SkillLevel } from './careers'
import type { Airport, Flight } from './air'
import type { TileId } from './world'
import { WORLD_COLS, WORLD_ROWS } from './world'
import { chargeWithTax, type TaxWorld } from './worldTax'

export const SCHOOL_BANNER = 'Fictional schools, libraries, and trade academies. Educational simulation only. Not a real school district, gradebook, diploma, or accreditation, and not a place for real student contact.'
export const SCHOOL_KINDS = ['Elementary', 'Middle/High', 'Community Library', 'Trade/Tech Academy', 'Schoolhouse'] as const
export type SchoolKind = (typeof SCHOOL_KINDS)[number]
export const SCHOOL_SUBJECTS = ['Math', 'Coding', 'Science', 'Robotics', 'Reading', 'Languages', 'Music/Art', 'Sports', 'Clean Energy'] as const
export const STAFF_ROLES = ['School Teacher', 'Principal', 'Librarian', 'Coach', 'Bus Driver', 'Science Lab Mentor', 'Cafeteria Cook'] as const
export type StaffRole = (typeof STAFF_ROLES)[number]
export const SCHOOL_ACTIONS = ['Host Science Fair', 'Run Coding Workshop', 'Library Reading Day', 'Plant School Garden', 'Graduate Class', 'Send School Supplies Flight'] as const
export type SchoolAction = (typeof SCHOOL_ACTIONS)[number]

export type SchoolStaff = { role: StaffRole; citizenId: string; citizenName: string }

export type School = {
  id: string
  name: string
  kind: SchoolKind
  settlementId: string
  row: number
  col: number
  seats: number
  enrolled: number
  subjects: string[]
  libraryCount: number
  lunch: string
  lunchCost: number
  busRoute: string
  crosswalk: boolean
  stage: 1 | 2 | 3
  learnerIds: string[]
  staff: SchoolStaff[]
}

export type SchoolWorld = {
  settlements: Settlement[]
  activeSettlementId: string
  tiles: TileId[][]
  residents: Settlement['residents']
  houses: Settlement['houses']
  restaurants: Settlement['restaurants']
  parks: Settlement['parks']
  dogParks: Settlement['dogParks']
  roads: Settlement['roads']
  bridges: Settlement['bridges']
  safetyLog: { id: string; at: number; kind: string; text: string }[]
  stewardship: { water: number; food: number; harmony: number }
  economy: { regionalCredits?: number; townCredits?: number }
  airports: Airport[]
  flights: Flight[]
  fleet: { id: string }[]
  careerOpenings?: CareerOpening[]
  fictionalCountries?: FictionalCountry[]
  schoolsReady?: boolean
  schools?: School[]
}

const ADDRESS = /\b\d{1,5}\s+\w+\s+(street|st|avenue|ave|road|rd)\b/i
const LEARNER_NAMES = ['Nia', 'Omar', 'Pia', 'Quin', 'Rae', 'Sol', 'Tess', 'Uma', 'Vic', 'Wynn']

const STARTER_SCHOOLS: { settlementId: string; name: string; kind: SchoolKind; subjects: string[] }[] = [
  { settlementId: 'brightvane', name: 'Brightvane Elementary', kind: 'Elementary', subjects: ['Reading', 'Math', 'Music/Art', 'Sports'] },
  { settlementId: 'brightvane', name: 'Brightvane Creek Middle & High School', kind: 'Middle/High', subjects: ['Science', 'Math', 'Music/Art', 'Sports', 'Coding'] },
  { settlementId: 'brightvane', name: 'Brightvane Trade & Tech Academy', kind: 'Trade/Tech Academy', subjects: ['Robotics', 'Clean Energy', 'Coding', 'Math'] },
  { settlementId: 'spindlebay', name: 'Spindlebay Harbor Marine & Science School', kind: 'Middle/High', subjects: ['Science', 'Reading', 'Sports'] },
  { settlementId: 'cresthollow', name: 'Highvane Trail & Ecology School', kind: 'Middle/High', subjects: ['Science', 'Sports', 'Reading'] },
  { settlementId: 'brambleford', name: 'Brambleford Orchard Farm & Food School', kind: 'Elementary', subjects: ['Science', 'Reading', 'Math'] },
  { settlementId: 'quarryfen', name: 'Quarryfen Engineering & Space Prep Institute', kind: 'Trade/Tech Academy', subjects: ['Robotics', 'Clean Energy', 'Coding', 'Science'] },
]

function schoolNameProblem(name: string, taken: string[]): string {
  const trimmed = name.trim()
  if (!trimmed || trimmed.length > 60) return 'Enter a short fictional school name.'
  if (findPii(trimmed).length || ADDRESS.test(trimmed)) return 'A fictional school name cannot include personal data or a street address.'
  if (taken.some((item) => item.toLowerCase() === trimmed.toLowerCase())) return 'That fictional school name is already in use.'
  return ''
}

function findSpot(tiles: TileId[][], tile: TileId): [number, number] | null {
  for (let row = 0; row < WORLD_ROWS; row += 1) {
    for (let col = 0; col < WORLD_COLS; col += 1) {
      if (tiles[row]?.[col] === tile) return [row, col]
    }
  }
  for (let row = 0; row < WORLD_ROWS; row += 1) {
    for (let col = 0; col < WORLD_COLS; col += 1) {
      if (tiles[row]?.[col] === 'empty') return [row, col]
    }
  }
  return null
}

function stamp(tiles: TileId[][], row: number, col: number, tile: TileId): TileId[][] {
  return tiles.map((line, rowIndex) => line.map((cell, colIndex) => rowIndex === row && colIndex === col ? tile : cell))
}

function biomeSchool(settlement: Settlement): { name: string; kind: SchoolKind; subjects: string[] } {
  const named = STARTER_SCHOOLS.find((item) => item.settlementId === settlement.id)
  if (named) return named
  if (settlement.continent === 'Fictional') return { name: `${settlement.name} Courtyard Schoolhouse`, kind: 'Schoolhouse', subjects: ['Reading', 'Math'] }
  if (settlement.biome === 'Coastal') return { name: `${settlement.name} Harbor Learning School`, kind: 'Middle/High', subjects: ['Science', 'Reading'] }
  if (settlement.biome === 'Mountain') return { name: `${settlement.name} Trail & Ecology School`, kind: 'Elementary', subjects: ['Science', 'Sports'] }
  if (settlement.biome === 'River') return { name: `${settlement.name} Farm & Food School`, kind: 'Elementary', subjects: ['Science', 'Reading'] }
  if (settlement.biome === 'High-Desert Solar') return { name: `${settlement.name} Solar Trade School`, kind: 'Trade/Tech Academy', subjects: ['Clean Energy', 'Coding'] }
  return { name: `${settlement.name} Community School`, kind: settlement.kind === 'City' ? 'Middle/High' : 'Elementary', subjects: ['Reading', 'Math', 'Science'] }
}

function makeSchool(settlement: Settlement, spec: { name: string; kind: SchoolKind; subjects: string[] }, row: number, col: number): School {
  const library = spec.kind === 'Community Library' || spec.kind === 'Trade/Tech Academy' ? 240 : spec.kind === 'Schoolhouse' ? 40 : 120
  return {
    id: `school-${settlement.id}-${spec.kind.toLowerCase().replace(/[^a-z]+/g, '-')}-${row}-${col}`,
    name: spec.name,
    kind: spec.kind,
    settlementId: settlement.id,
    row,
    col,
    seats: spec.kind === 'Schoolhouse' ? 24 : spec.kind === 'Elementary' ? 48 : 72,
    enrolled: spec.kind === 'Schoolhouse' ? 12 : 18,
    subjects: spec.subjects,
    libraryCount: library,
    lunch: spec.kind === 'Community Library' ? 'Reading-room tea and fruit' : 'Garden soup, rice, and orchard fruit',
    lunchCost: 2,
    busRoute: `${settlement.name} EV school loop`,
    crosswalk: true,
    stage: spec.kind === 'Schoolhouse' ? 1 : 2,
    learnerIds: [],
    staff: [],
  }
}

function placeSchool<T extends SchoolWorld>(world: T, settlementId: string, spec: { name: string; kind: SchoolKind; subjects: string[] }, reuseTile: boolean): T {
  const settlement = world.settlements.find((item) => item.id === settlementId)
  if (!settlement) return world
  const tile: TileId = spec.kind === 'Community Library' ? 'library' : 'school'
  const source = settlementId === world.activeSettlementId ? world.tiles : settlement.tiles
  const existing = reuseTile ? findSpot(source, tile) : null
  const spot = existing ?? findSpot(source, 'empty')
  if (!spot) return world
  const tiles = stamp(source, spot[0], spot[1], tile)
  const schools = [...(world.schools ?? []), makeSchool(settlement, spec, spot[0], spot[1])]
  const settlements = world.settlements.map((item) => item.id === settlementId ? { ...item, tiles } : item)
  return {
    ...world,
    schools,
    settlements,
    tiles: settlementId === world.activeSettlementId ? tiles : world.tiles,
  }
}

function placeOf(settlement: Settlement): { country: string; continent: string } {
  if (settlement.continent === 'Fictional') return { country: settlement.country || 'Fictional', continent: 'Fictional' }
  if (settlement.country && settlement.country !== 'Brightvane Region') return { country: settlement.country, continent: settlement.continent || 'Global' }
  return { country: 'Brightvane Region', continent: 'Home Region' }
}

function staffJobs(world: SchoolWorld): CareerOpening[] {
  const openings = [...(world.careerOpenings ?? [])]
  for (const school of world.schools ?? []) {
    const settlement = world.settlements.find((item) => item.id === school.settlementId)
    if (!settlement) continue
    const place = placeOf(settlement)
    for (const role of STAFF_ROLES) {
      if (openings.some((job) => job.settlementId === school.settlementId && job.title === role)) continue
      if (openings.length >= 960) return openings
      openings.push({
        id: `job-${school.settlementId}-${role.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        title: role,
        category: role === 'Bus Driver' ? 'Transit, Streets & Bridges' : role === 'Cafeteria Cook' ? 'Dining & Hospitality' : 'Education, Health & Science',
        settlementId: school.settlementId,
        country: place.country,
        continent: place.continent,
        status: 'open',
        remote: role === 'Librarian',
        wage: role === 'Principal' ? 8 : 6,
        assigneeId: '',
        assigneeName: '',
        commute: '',
        skill: 'Apprentice',
        shifts: 0,
        custom: false,
        training: false,
      })
    }
  }
  return openings
}

export function educationAccess(world: SchoolWorld, settlementId: string): number {
  const schools = (world.schools ?? []).filter((school) => school.settlementId === settlementId)
  if (!schools.length) return 0
  const filled = schools.reduce((sum, school) => sum + school.staff.length, 0)
  const stage = schools.reduce((sum, school) => sum + school.stage, 0)
  return Math.min(100, Math.round((schools.length * 18) + (filled * 6) + (stage * 8)))
}

export function syncSchoolMetrics<T extends SchoolWorld>(world: T): T {
  if (!world.fictionalCountries?.length) return world
  return {
    ...world,
    fictionalCountries: world.fictionalCountries.map((country) => {
      const access = Math.max(country.meters.school, ...country.settlementIds.map((id) => educationAccess(world, id)))
      return { ...country, meters: { ...country.meters, school: Math.min(100, access) } }
    }),
  }
}

export function ensureSchools<T extends SchoolWorld>(world: T): T {
  let next: T = { ...world, schools: Array.isArray(world.schools) ? world.schools : [] }
  if (world.schoolsReady !== true) {
    for (const spec of STARTER_SCHOOLS) {
      if ((next.schools ?? []).some((school) => school.name === spec.name)) continue
      next = placeSchool(next, spec.settlementId, spec, spec.settlementId === 'brightvane' && spec.kind === 'Elementary')
    }
    for (const settlement of next.settlements) {
      if ((next.schools ?? []).some((school) => school.settlementId === settlement.id)) continue
      next = placeSchool(next, settlement.id, biomeSchool(settlement), true)
    }
  } else {
    for (const settlement of next.settlements) {
      if ((next.schools ?? []).some((school) => school.settlementId === settlement.id)) continue
      next = placeSchool(next, settlement.id, biomeSchool(settlement), true)
    }
  }
  return syncSchoolMetrics({ ...next, schools: (next.schools ?? []).slice(0, 120), schoolsReady: true, careerOpenings: staffJobs(next) })
}

export function schoolProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A school is not valid.'
  const school = value as Record<string, unknown>
  if (typeof school.id !== 'string' || !school.id || school.id.length > 80) return 'A school id is not valid.'
  if (typeof school.name !== 'string' || !school.name.trim() || school.name.length > 60) return 'A school name is not valid.'
  if (findPii(school.name).length || ADDRESS.test(school.name)) return 'A school name cannot include personal data or a street address.'
  if (!SCHOOL_KINDS.includes(school.kind as SchoolKind)) return 'A school type is not valid.'
  if (typeof school.settlementId !== 'string' || school.settlementId.length > 48) return 'A school settlement is not valid.'
  if (typeof school.row !== 'number' || school.row < 0 || school.row >= WORLD_ROWS) return 'A school map row is not valid.'
  if (typeof school.col !== 'number' || school.col < 0 || school.col >= WORLD_COLS) return 'A school map column is not valid.'
  if (typeof school.seats !== 'number' || school.seats < 1 || school.seats > 200) return 'A school capacity is not valid.'
  if (typeof school.enrolled !== 'number' || school.enrolled < 0 || school.enrolled > 200) return 'A school enrollment is not valid.'
  if (!Array.isArray(school.subjects) || school.subjects.length < 1 || school.subjects.length > 9) return 'A school subject list is not valid.'
  if (school.subjects.some((item) => typeof item !== 'string' || !item.trim() || item.length > 24)) return 'A school subject is not valid.'
  if (typeof school.libraryCount !== 'number' || school.libraryCount < 0 || school.libraryCount > 4000) return 'A school library count is not valid.'
  if (typeof school.lunch !== 'string' || !school.lunch.trim() || school.lunch.length > 80) return 'A school lunch note is not valid.'
  if (typeof school.lunchCost !== 'number' || school.lunchCost < 0 || school.lunchCost > 20) return 'A school lunch cost is not valid.'
  if (typeof school.busRoute !== 'string' || !school.busRoute.trim() || school.busRoute.length > 80) return 'A school bus route is not valid.'
  if (typeof school.crosswalk !== 'boolean') return 'A school crosswalk flag is not valid.'
  if (school.stage !== 1 && school.stage !== 2 && school.stage !== 3) return 'A school stage is not valid.'
  if (!Array.isArray(school.staff) || school.staff.length > 12) return 'A school staff list is not valid.'
  if (!Array.isArray(school.learnerIds) || school.learnerIds.length > 40) return 'A school learner list is not valid.'
  return ''
}

export function schoolFlavor(school: School): string {
  if (school.name === 'Brightvane Elementary') return 'Sunny courtyard, playground, reading room, bike rack, and crosswalk safety zone.'
  if (school.name.includes('Middle & High')) return 'Science lab, makerspace, art room, track and soccer field, and a cafeteria synced with Food & Water.'
  if (school.kind === 'Trade/Tech Academy') return 'Hands-on robotics, solar and EV maintenance, carpentry, clean-water tech, and coding labs.'
  if (school.kind === 'Community Library') return 'Open reading room, story circle, and a quiet study shelf.'
  if (school.kind === 'Schoolhouse' || school.stage < 3 && school.name.includes('Schoolhouse')) return school.stage >= 3 ? 'Full solar-powered school and library.' : 'One-room courtyard schoolhouse that can grow into a solar school and library.'
  if (school.name.includes('Solar School')) return 'Full solar-powered school and library.'
  return 'Fictional classrooms, clubs, and a sample library shelf.'
}

function noteProblem(value: string, max: number, label: string): string {
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > max) return `Enter a short fictional ${label}.`
  if (findPii(trimmed).length || ADDRESS.test(trimmed)) return `A fictional ${label} cannot include personal data or a street address.`
  return ''
}

function patchSchool<T extends SchoolWorld>(world: T, schoolId: string, patch: Partial<School>): T {
  return { ...world, schools: (world.schools ?? []).map((school) => school.id === schoolId ? { ...school, ...patch } : school) }
}

export function renameSchool<T extends SchoolWorld>(world: T, schoolId: string, name: string): { world?: T; error?: string } {
  const problem = schoolNameProblem(name, (world.schools ?? []).filter((school) => school.id !== schoolId).map((school) => school.name))
  if (problem) return { error: problem }
  if (!(world.schools ?? []).some((school) => school.id === schoolId)) return { error: 'Choose a fictional school.' }
  return { world: patchSchool(world, schoolId, { name: name.trim() }) }
}

export function updateSchool<T extends SchoolWorld>(world: T, schoolId: string, patch: { kind?: SchoolKind; seats?: number; subjects?: string[]; libraryCount?: number; lunch?: string; lunchCost?: number; busRoute?: string }): { world?: T; error?: string; note?: string } {
  const school = world.schools?.find((item) => item.id === schoolId)
  if (!school) return { error: 'Choose a fictional school.' }
  const next: Partial<School> = {}
  if (patch.kind !== undefined) {
    if (!SCHOOL_KINDS.includes(patch.kind)) return { error: 'Choose a fictional school type.' }
    next.kind = patch.kind
  }
  if (patch.seats !== undefined) {
    if (!Number.isFinite(patch.seats) || patch.seats < 1 || patch.seats > 200) return { error: 'School capacity must stay between 1 and 200 sample seats.' }
    next.seats = Math.round(patch.seats)
    if (school.enrolled > next.seats) next.enrolled = next.seats
  }
  if (patch.subjects !== undefined) {
    const subjects = [...new Set(patch.subjects.filter((item) => SCHOOL_SUBJECTS.includes(item as (typeof SCHOOL_SUBJECTS)[number])))]
    if (!subjects.length) return { error: 'Keep at least one fictional subject or club.' }
    next.subjects = subjects
  }
  if (patch.libraryCount !== undefined) {
    if (!Number.isFinite(patch.libraryCount) || patch.libraryCount < 0 || patch.libraryCount > 4000) return { error: 'Library count must stay between 0 and 4000 sample books.' }
    next.libraryCount = Math.round(patch.libraryCount)
  }
  if (patch.lunch !== undefined) {
    const problem = noteProblem(patch.lunch, 80, 'lunch menu')
    if (problem) return { error: problem }
    next.lunch = patch.lunch.trim()
  }
  if (patch.lunchCost !== undefined) {
    if (!Number.isFinite(patch.lunchCost) || patch.lunchCost < 0 || patch.lunchCost > 20) return { error: 'Lunch uses 0 to 20 virtual credits.' }
    next.lunchCost = Math.round(patch.lunchCost)
  }
  if (patch.busRoute !== undefined) {
    const problem = noteProblem(patch.busRoute, 80, 'EV school bus route')
    if (problem) return { error: problem }
    next.busRoute = patch.busRoute.trim()
  }
  return { world: syncSchoolMetrics(patchSchool(world, schoolId, next)), note: `Updated fictional school ${school.name}. Educational simulation only.` }
}

export function buildSchool<T extends SchoolWorld>(world: T, input: { settlementId: string; name: string; kind: SchoolKind }): { world?: T; error?: string; note?: string } {
  if (!SCHOOL_KINDS.includes(input.kind) || input.kind === 'Schoolhouse') return { error: 'Choose Elementary, Middle/High, Community Library, or Trade/Tech Academy.' }
  const problem = schoolNameProblem(input.name, (world.schools ?? []).map((school) => school.name))
  if (problem) return { error: problem }
  if ((world.schools ?? []).length >= 120) return { error: 'The fictional world already has the maximum number of schools.' }
  if (!world.settlements.some((item) => item.id === input.settlementId)) return { error: 'Choose a fictional settlement.' }
  const next = placeSchool(world, input.settlementId, { name: input.name.trim(), kind: input.kind, subjects: ['Reading', 'Math', 'Science'] }, false)
  if ((next.schools ?? []).length === (world.schools ?? []).length) return { error: 'That fictional settlement has no open tile for a school.' }
  return { world: syncSchoolMetrics({ ...next, careerOpenings: staffJobs(next) }), note: `Built fictional ${input.kind} ${input.name.trim()}. ${SCHOOL_BANNER}` }
}

export function assignSchoolStaff<T extends SchoolWorld>(world: T, schoolId: string, role: StaffRole, citizenId: string): { world?: T; error?: string; note?: string } {
  const school = world.schools?.find((item) => item.id === schoolId)
  const citizen = world.settlements.flatMap((item) => item.residents).find((item) => item.id === citizenId) ?? world.residents.find((item) => item.id === citizenId)
  if (!school || !citizen) return { error: 'Choose a fictional school and a fictional citizen.' }
  if (!STAFF_ROLES.includes(role)) return { error: 'Choose a fictional school staff role.' }
  const staff = [...school.staff.filter((item) => item.role !== role), { role, citizenId, citizenName: citizen.name }]
  const openings = (world.careerOpenings ?? []).map((job) => job.settlementId === school.settlementId && job.title === role ? { ...job, status: 'filled' as const, assigneeId: citizen.id, assigneeName: citizen.name, commute: 'shuttle' as const } : job)
  const settlements = world.settlements.map((settlement) => ({
    ...settlement,
    residents: settlement.residents.map((resident) => resident.id === citizenId ? { ...resident, role, activity: `Staff at ${school.name}`, why: `Why: A fictional ${role} assignment started.` } : resident),
  }))
  const active = settlements.find((item) => item.id === world.activeSettlementId)
  return { world: { ...patchSchool(world, schoolId, { staff }), settlements, residents: active?.residents ?? world.residents, careerOpenings: openings }, note: `Assigned fictional ${citizen.name} as ${role} at ${school.name}. Synced with the Global Jobs Board.` }
}

export function enrollLearner<T extends SchoolWorld>(world: T, schoolId: string): { world?: T; error?: string; note?: string } {
  const school = world.schools?.find((item) => item.id === schoolId)
  const settlement = world.settlements.find((item) => item.id === school?.settlementId)
  if (!school || !settlement) return { error: 'Choose a fictional school.' }
  if (school.enrolled >= school.seats) return { error: 'That fictional school is at capacity.' }
  if (settlement.residents.length >= 24) return { error: 'That fictional settlement already has the maximum sample residents.' }
  const adult = school.kind === 'Trade/Tech Academy'
  const name = LEARNER_NAMES.find((item) => !settlement.residents.some((resident) => resident.name === item)) ?? `Learner ${school.enrolled + 1}`
  const learner = { id: `${school.id}-learner-${Date.now().toString(36)}`, name, role: adult ? 'Adult Learner' : 'Fictional Learner', favorite: 'school' as TileId, greeting: 'A fictional learner joined a sample class. No real student data is stored.', color: '#d7a6ff', activity: `Learning at ${school.name}`, why: 'Why: A fictional learner joined the sample school.' }
  const settlements = world.settlements.map((item) => item.id === settlement.id ? { ...item, residents: [...item.residents, learner] } : item)
  const active = settlements.find((item) => item.id === world.activeSettlementId)
  return { world: { ...patchSchool(world, schoolId, { enrolled: school.enrolled + 1, learnerIds: [...school.learnerIds, learner.id].slice(0, 40) }), settlements, residents: active?.residents ?? world.residents }, note: `Enrolled fictional ${adult ? 'adult learner' : 'learner'} ${name} at ${school.name}. No real student records were created.` }
}

function bumpSkill(skill: SkillLevel): SkillLevel {
  return skill === 'Apprentice' ? 'Experienced' : 'Lead'
}

export function runSchoolAction<T extends SchoolWorld>(world: T, schoolId: string, action: SchoolAction): { world?: T; error?: string; note?: string } {
  const school = world.schools?.find((item) => item.id === schoolId)
  const settlement = world.settlements.find((item) => item.id === school?.settlementId)
  if (!school || !settlement) return { error: 'Choose a fictional school.' }
  if (action === 'Send School Supplies Flight' && settlement.continent !== 'Fictional' && settlement.developing !== true) return { error: 'Supply flights are for fictional developing settlements.' }
  const credits = world.economy.regionalCredits ?? 80
  const cost = action === 'Send School Supplies Flight' ? 6 : action === 'Graduate Class' ? 4 : 2
  if (credits < cost) return { error: 'Not enough virtual regional credits for that school action.' }
  const taxed = chargeWithTax(world as T & TaxWorld, { kind: action === 'Send School Supplies Flight' ? 'Transit, Fuel/Charge & Air Travel Fee' : 'Land, Construction & Asset Purchase Fee', subtotal: cost, settlementId: school.settlementId, label: `${action} at ${school.name}`, payer: 'regional', exempt: action === 'Send School Supplies Flight' ? 'aid' : undefined })
  if (taxed.error || !taxed.world) return { error: taxed.error || 'Not enough virtual regional credits for that school action.' }
  let next: T = taxed.world as T
  let note = `${action} at fictional ${school.name}. Virtual credits only.`
  if (action === 'Plant School Garden') {
    next = { ...next, stewardship: { ...next.stewardship, food: Math.min(100, next.stewardship.food + 2) } }
    note = `Planted a fictional school garden at ${school.name}. Food and lunch notes updated.`
  }
  if (action === 'Library Reading Day') next = patchSchool(next, schoolId, { libraryCount: school.libraryCount + 12 })
  if (action === 'Host Science Fair' || action === 'Run Coding Workshop') {
    next = { ...next, settlements: next.settlements.map((item) => item.id === settlement.id ? { ...item, livability: Math.min(100, (item.livability ?? 60) + 2) } : item) }
  }
  if (action === 'Graduate Class') {
    const openings = (next.careerOpenings ?? []).map((job) => job.settlementId === settlement.id && (job.category === 'Education, Health & Science' || school.staff.some((staff) => staff.citizenId === job.assigneeId)) ? { ...job, skill: bumpSkill(job.skill) } : job)
    const higher = openings.some((job) => job.settlementId === settlement.id && job.title === 'Science Lab Mentor' && job.training)
      ? openings
      : [...openings, {
        id: `job-${settlement.id}-graduate-${Date.now().toString(36)}`,
        title: 'Science Lab Mentor',
        category: 'Education, Health & Science' as const,
        settlementId: settlement.id,
        country: settlement.country || 'Brightvane Region',
        continent: settlement.continent === 'Fictional' ? 'Fictional' : 'Home Region',
        status: 'open' as const,
        remote: false,
        wage: 7,
        assigneeId: '',
        assigneeName: '',
        commute: '' as const,
        skill: 'Experienced' as const,
        shifts: 0,
        custom: false,
        training: true,
      }].slice(0, 960)
    const learnerIds = new Set([...school.learnerIds, ...school.staff.map((item) => item.citizenId)])
    next = {
      ...next,
      careerOpenings: higher,
      settlements: next.settlements.map((item) => item.id === settlement.id ? {
        ...item,
        livability: Math.min(100, (item.livability ?? 60) + 3),
        residents: item.residents.map((resident) => learnerIds.has(resident.id) ? { ...resident, activity: `Skill boost at ${school.name}`.slice(0, 80), why: 'Why: A fictional class graduation raised a sample skill level.' } : resident),
      } : item),
    }
    const active = next.settlements.find((item) => item.id === next.activeSettlementId)
    next = { ...next, residents: active?.residents ?? next.residents }
    note = `Graduated a fictional class at ${school.name}. Citizen skills moved toward Experienced or Lead, and a higher-tier job opened.`
  }
  if (action === 'Send School Supplies Flight') {
    const dest = next.airports.find((item) => item.settlementId === settlement.id)
    const origin = next.airports.find((item) => item.settlementId === HOME_SETTLEMENT_ID) ?? next.airports.find((item) => item.settlementId === 'brambleford')
    let flights = next.flights
    if (dest && origin) {
      flights = flights.map((flight) => (flight.from === origin.code && flight.to === dest.code) || (flight.from === dest.code && flight.to === origin.code) ? { ...flight, status: 'In Flight' as const } : flight)
    }
    const country = countryForSettlement(next, settlement.id)
    next = {
      ...next,
      flights,
      fictionalCountries: (next.fictionalCountries ?? []).map((item) => item.id === country?.id ? { ...item, meters: { ...item.meters, school: Math.min(100, item.meters.school + 8) }, developmentIndex: Math.min(100, item.developmentIndex + 1) } : item),
    }
    note = `Sent a fictional school-supplies flight to ${settlement.name}. Virtual credits only. No real donations.`
  }
  const safetyLog = action === 'Host Science Fair' || school.crosswalk
    ? [{ id: `school-${Date.now().toString(36)}`, at: Date.now(), kind: 'Crosswalk Safety', text: `Fictional crosswalk check at ${school.name}. Simulated only. For real emergencies, call 911 or contact your local law enforcement.` }, ...next.safetyLog].slice(0, 40)
    : next.safetyLog
  return { world: syncSchoolMetrics({ ...next, safetyLog }), note }
}

export function upgradeSchoolhouse<T extends SchoolWorld>(world: T, settlementId: string): T {
  const school = (world.schools ?? []).find((item) => item.settlementId === settlementId && item.kind === 'Schoolhouse')
  if (!school || school.stage >= 3) return world
  const settlement = world.settlements.find((item) => item.id === settlementId)
  if (!settlement) return world
  const stage = (school.stage + 1) as 2 | 3
  let tiles = settlement.id === world.activeSettlementId ? world.tiles : settlement.tiles
  const librarySpot = findSpot(tiles, 'library') ?? findSpot(tiles, 'empty')
  if (librarySpot && stage >= 2) tiles = stamp(tiles, librarySpot[0], librarySpot[1], 'library')
  const solarSpot = findSpot(tiles, 'empty')
  if (solarSpot && stage >= 3) tiles = stamp(tiles, solarSpot[0], solarSpot[1], 'solar')
  const settlements = world.settlements.map((item) => item.id === settlementId ? { ...item, tiles, livability: Math.min(100, (item.livability ?? 50) + 4) } : item)
  return syncSchoolMetrics({
    ...patchSchool(world, school.id, { stage, seats: stage === 3 ? 64 : 40, libraryCount: school.libraryCount + 80, kind: stage === 3 ? 'Elementary' : 'Schoolhouse', name: stage === 3 ? `${settlement.name} Solar School & Library` : school.name }),
    settlements,
    tiles: settlementId === world.activeSettlementId ? tiles : world.tiles,
  })
}

export function schoolsFor(world: SchoolWorld, settlementId: string): School[] {
  return (world.schools ?? []).filter((school) => school.settlementId === settlementId)
}

export function syncSchoolTiles<T extends SchoolWorld>(world: T): T {
  return syncActiveSettlement(world as T & Parameters<typeof syncActiveSettlement>[0]) as T
}

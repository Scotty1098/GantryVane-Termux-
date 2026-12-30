import { findPii } from './pii'
import { redeemAlignment } from './drama'
import { countryForSettlement, type FictionalCountry } from './fictionalCountries'
import type { Settlement } from './settlements'
import type { CareerOpening } from './careers'
import type { AlignmentRecord, DramaLog, RedemptionArc } from './drama'
import type { MoodState } from './mood'
import type { SeasonId } from './seasons'
import type { TileId } from './world'
import { WORLD_COLS, WORLD_ROWS } from './world'
import { chargeWithTax, type TaxWorld } from './worldTax'

export const CHURCH_BANNER = 'Fictional churches, chapels, fellowship halls, and reflection gardens. Community simulation only. No real congregation, address, donation, tithe, or affiliation. GantryVane does not hold personal faith, preach, or ask anyone to believe.'
export const PLACE_TYPES = ['Community Church', 'Quiet Chapel', 'Fellowship Hall', 'Reflection Garden'] as const
export type PlaceType = (typeof PLACE_TYPES)[number]
export const CHURCH_ROLES = ['Community Pastor / Leader', 'Choir & Music Lead', 'Caretaker', 'Volunteer Coordinator'] as const
export type ChurchRole = (typeof CHURCH_ROLES)[number]
export const CHURCH_ACTIONS = ['Open Fellowship Gathering', 'Host Food & Water Pantry Drive', 'Choir & Music Evening', 'Community Cleanup & Garden Care', 'Mediation & Peacemaking Circle'] as const
export type ChurchAction = (typeof CHURCH_ACTIONS)[number]
export const WEEK_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

export type ChurchEvent = { day: (typeof WEEK_DAYS)[number]; title: string }
export type ChurchStaff = { role: ChurchRole; citizenId: string; citizenName: string }

export type CommunityChurch = {
  id: string
  name: string
  placeType: PlaceType
  architecture: string
  settlementId: string
  row: number
  col: number
  seats: number
  bellEnabled: boolean
  gardenBeds: number
  calendar: ChurchEvent[]
  staff: ChurchStaff[]
  starter: boolean
}

export type ChurchDrive = { id: string; churchId: string; settlementId: string; at: number; note: string }

export type ChurchWorld = {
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
  safetyLog: Settlement['safetyLog']
  stewardship: { water: number; food: number; harmony: number }
  economy: { regionalCredits?: number; townCredits?: number }
  fictionalCountries?: FictionalCountry[]
  careerOpenings?: CareerOpening[]
  seasonId?: SeasonId
  alignments?: AlignmentRecord[]
  redemptions?: RedemptionArc[]
  dramaLog?: DramaLog[]
  dramaFlags?: { id: string; settlementId: string; kind: 'litter' | 'maintenance'; text: string; at: number }[]
  mood: MoodState
  communitySpirit?: number
  churchesReady?: boolean
  churches?: CommunityChurch[]
  churchDrives?: ChurchDrive[]
  churchFocus?: string
}

const ADDRESS = /\b\d{1,5}\s+\w+\s+(street|st|avenue|ave|road|rd)\b/i
const BLOCKED = /\b(catholic|baptist|methodist|lutheran|episcopal|presbyterian|mormon|vatican|mosque of|synagogue of|tithe|tithing|donation|donate|offering plate)\b/i
const MAX_CHURCHES = 80
const MAX_DRIVES = 40

const STARTERS: { settlementId: string; name: string; placeType: PlaceType; architecture: string; seats: number }[] = [
  { settlementId: 'brightvane', name: 'Brightvane Community Church', placeType: 'Community Church', architecture: 'Warm timber and stone with a bell tower, sunlit stained-glass accent, flower courtyard, benches, bike rack, and EV shuttle stop', seats: 96 },
  { settlementId: 'brightvane', name: 'Cedar Creek Chapel', placeType: 'Quiet Chapel', architecture: 'Quiet garden chapel beside the park and footbridge', seats: 36 },
  { settlementId: 'spindlebay', name: 'Harborlight Chapel', placeType: 'Quiet Chapel', architecture: 'Harbor chapel with a small bell and shore garden', seats: 48 },
  { settlementId: 'cresthollow', name: 'Highvane Timber Church', placeType: 'Community Church', architecture: 'Timber mountain church with a stone step and trail bench', seats: 64 },
  { settlementId: 'brambleford', name: 'Orchard Fellowship Church', placeType: 'Fellowship Hall', architecture: 'Orchard fellowship hall with harvest tables and a flower bed', seats: 72 },
  { settlementId: 'quarryfen', name: 'Sunbasin Community Chapel', placeType: 'Quiet Chapel', architecture: 'Sunlit desert chapel with shade cloth and a water court', seats: 52 },
]

export function churchNameProblem(name: unknown, existing: string[] = []): string {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 60) return 'Enter a short fictional church or chapel name.'
  const trimmed = name.trim()
  if (findPii(trimmed).length || ADDRESS.test(trimmed)) return 'Church names cannot include personal data or a street address.'
  if (BLOCKED.test(trimmed)) return 'Use a fictional place name without a real denomination, donation, or affiliation.'
  if (existing.some((item) => item.toLowerCase() === trimmed.toLowerCase())) return 'That fictional church or chapel name is already in use.'
  return ''
}

function starterFor(settlement: Settlement): { name: string; placeType: PlaceType; architecture: string; seats: number } {
  const named = STARTERS.find((item) => item.settlementId === settlement.id && item.name !== 'Cedar Creek Chapel')
  if (named) return named
  if (settlement.country === 'Tamarind Republic') return { name: `${settlement.name} Welcome Chapel`, placeType: 'Fellowship Hall', architecture: 'Modest welcoming shore chapel and community hall with a shared bench and water jar', seats: 40 }
  if (settlement.country === 'Kora Plateau') return { name: `${settlement.name} Welcome Chapel`, placeType: 'Fellowship Hall', architecture: 'Modest highland chapel and community hall with a stone bench', seats: 40 }
  if (settlement.country === 'Mirella Delta') return { name: `${settlement.name} Welcome Hall`, placeType: 'Fellowship Hall', architecture: 'Modest delta community hall with a shaded porch and water jar', seats: 40 }
  if (settlement.country === 'Sunder Steppe') return { name: `${settlement.name} Welcome Chapel`, placeType: 'Quiet Chapel', architecture: 'Modest shade chapel and community hall beside a sample water jar', seats: 36 }
  if (settlement.developing || settlement.continent === 'Fictional') {
    return { name: `${settlement.name} Welcome Chapel`, placeType: 'Fellowship Hall', architecture: 'Modest welcoming chapel and community hall with a shared bench and water jar', seats: 40 }
  }
  if (settlement.biome === 'Mountain') return { name: `${settlement.name} Stone Hillside Chapel`, placeType: 'Quiet Chapel', architecture: 'Stone hillside chapel with a quiet garden path', seats: 42 }
  if (settlement.biome === 'Coastal') return { name: `${settlement.name} Shore Chapel`, placeType: 'Quiet Chapel', architecture: 'Shore chapel with a small courtyard and bench', seats: 44 }
  if (settlement.architecture?.toLowerCase().includes('courtyard') || settlement.biome === 'Valley') {
    return { name: `${settlement.name} Courtyard Garden Church`, placeType: 'Community Church', architecture: 'Courtyard garden church with flower beds and a shaded bench', seats: 56 }
  }
  if (settlement.biome === 'High-Desert Solar' || settlement.biome === 'Desert Oasis') {
    return { name: `${settlement.name} Shade Chapel`, placeType: 'Quiet Chapel', architecture: 'Shade chapel beside a sample water court', seats: 40 }
  }
  return { name: `${settlement.name} Community Chapel`, placeType: 'Quiet Chapel', architecture: 'Simple community chapel with a garden bed and bench', seats: 48 }
}

function calendarFor(placeType: PlaceType): ChurchEvent[] {
  return [
    { day: 'Sunday', title: placeType === 'Reflection Garden' ? 'Quiet garden hour' : 'Optional fellowship gathering' },
    { day: 'Wednesday', title: 'Community study circle' },
    { day: 'Saturday', title: 'Garden care and neighbor visit' },
  ]
}

function neighbors(tiles: TileId[][], row: number, col: number): TileId[] {
  return [[row - 1, col], [row + 1, col], [row, col - 1], [row, col + 1]].map(([nextRow, nextCol]) => tiles[nextRow]?.[nextCol]).filter((tile): tile is TileId => Boolean(tile))
}

function findSpot(tiles: TileId[][], preferNear: TileId[] = []): [number, number] | null {
  if (preferNear.length) {
    for (let row = 0; row < WORLD_ROWS; row += 1) {
      for (let col = 0; col < WORLD_COLS; col += 1) {
        if (tiles[row]?.[col] === 'empty' && neighbors(tiles, row, col).some((tile) => preferNear.includes(tile))) return [row, col]
      }
    }
  }
  for (let row = 0; row < WORLD_ROWS; row += 1) {
    for (let col = 0; col < WORLD_COLS; col += 1) {
      if (tiles[row]?.[col] === 'empty') return [row, col]
    }
  }
  for (let row = 0; row < WORLD_ROWS; row += 1) {
    for (let col = 0; col < WORLD_COLS; col += 1) {
      if (tiles[row]?.[col] === 'garden' || tiles[row]?.[col] === 'pavilion') return [row, col]
    }
  }
  return null
}

function stamp(tiles: TileId[][], row: number, col: number): TileId[][] {
  return tiles.map((line, rowIndex) => line.map((cell, colIndex) => rowIndex === row && colIndex === col ? 'chapel' : cell))
}

function makeChurch(settlement: Settlement, spec: { name: string; placeType: PlaceType; architecture: string; seats: number }, row: number, col: number, starter: boolean): CommunityChurch {
  return {
    id: `church-${settlement.id}-${row}-${col}-${starter ? 'starter' : 'custom'}`,
    name: spec.name,
    placeType: spec.placeType,
    architecture: spec.architecture.slice(0, 160),
    settlementId: settlement.id,
    row,
    col,
    seats: spec.seats,
    bellEnabled: false,
    gardenBeds: spec.placeType === 'Reflection Garden' ? 4 : 2,
    calendar: calendarFor(spec.placeType),
    staff: [],
    starter,
  }
}

function placeChurch<T extends ChurchWorld>(world: T, settlementId: string, spec: { name: string; placeType: PlaceType; architecture: string; seats: number }, starter: boolean): T {
  const settlement = world.settlements.find((item) => item.id === settlementId)
  if (!settlement) return world
  const source = settlementId === world.activeSettlementId ? world.tiles : settlement.tiles
  const spot = findSpot(source, spec.name === 'Cedar Creek Chapel' || spec.placeType === 'Quiet Chapel' || spec.placeType === 'Reflection Garden' ? ['park', 'footbridge', 'creek', 'garden'] : ['park', 'courtyard'])
  if (!spot) return world
  const tiles = stamp(source, spot[0], spot[1])
  const church = makeChurch(settlement, spec, spot[0], spot[1], starter)
  return {
    ...world,
    churches: [...(world.churches ?? []), church],
    settlements: world.settlements.map((item) => item.id === settlementId ? { ...item, tiles } : item),
    tiles: settlementId === world.activeSettlementId ? tiles : world.tiles,
  }
}

function placeOf(settlement: Settlement): { country: string; continent: string } {
  if (settlement.continent === 'Fictional') return { country: settlement.country || 'Fictional', continent: 'Fictional' }
  if (settlement.country && settlement.country !== 'Brightvane Region') return { country: settlement.country, continent: settlement.continent || 'Global' }
  return { country: 'Brightvane Region', continent: 'Home Region' }
}

function churchJobs(world: ChurchWorld): CareerOpening[] {
  const openings = [...(world.careerOpenings ?? [])]
  const towns = [...new Set((world.churches ?? []).map((church) => church.settlementId))]
  const addRole = (settlementId: string, role: ChurchRole) => {
    const settlement = world.settlements.find((item) => item.id === settlementId)
    if (!settlement) return
    if (openings.some((job) => job.settlementId === settlementId && job.title === role)) return
    if (openings.length >= 960) return
    const place = placeOf(settlement)
    openings.push({
      id: `job-${settlementId}-${role.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      title: role,
      category: 'Education, Health & Science',
      settlementId,
      country: place.country,
      continent: place.continent,
      status: 'open',
      remote: role === 'Volunteer Coordinator',
      wage: role === 'Community Pastor / Leader' ? 6 : 4,
      assigneeId: '',
      assigneeName: '',
      commute: '',
      skill: 'Apprentice',
      shifts: 0,
      custom: false,
      training: false,
    })
  }
  for (const settlementId of towns) addRole(settlementId, 'Community Pastor / Leader')
  for (const settlementId of towns) {
    for (const role of CHURCH_ROLES) addRole(settlementId, role)
  }
  return openings
}

export function seasonChurchDecoration(season: SeasonId | undefined): string {
  if (season === 'Spring') return 'Spring blossoms'
  if (season === 'Autumn') return 'Autumn harvest garlands'
  if (season === 'Winter') return 'Winter warm string lights'
  return 'Summer flower beds'
}

export function churchesFor(world: ChurchWorld, settlementId: string): CommunityChurch[] {
  return (world.churches ?? []).filter((church) => church.settlementId === settlementId)
}

export function ensureChurches<T extends ChurchWorld>(world: T): T {
  let next: T = {
    ...world,
    churches: Array.isArray(world.churches) ? world.churches.filter((item) => !churchProblem(item)) : [],
    churchDrives: Array.isArray(world.churchDrives) ? world.churchDrives.filter((item) => item && typeof item.note === 'string').slice(0, MAX_DRIVES) : [],
  }
  if (world.churchesReady !== true) {
    for (const spec of STARTERS) {
      if ((next.churches ?? []).some((church) => church.name === spec.name)) continue
      next = placeChurch(next, spec.settlementId, spec, true)
    }
  }
  for (const settlement of next.settlements) {
    if ((next.churches ?? []).some((church) => church.settlementId === settlement.id)) continue
    next = placeChurch(next, settlement.id, starterFor(settlement), true)
  }
  next = restampChurches(next)
  const focus = (next.churches ?? []).some((church) => church.id === world.churchFocus) ? world.churchFocus! : ((next.churches ?? []).find((church) => church.settlementId === next.activeSettlementId)?.id ?? next.churches?.[0]?.id ?? '')
  return { ...next, churches: (next.churches ?? []).slice(0, MAX_CHURCHES), churchesReady: true, churchFocus: focus, careerOpenings: churchJobs(next) }
}

function restampChurches<T extends ChurchWorld>(world: T): T {
  let next = world
  for (const church of next.churches ?? []) {
    const settlement = next.settlements.find((item) => item.id === church.settlementId)
    if (!settlement) continue
    const source = church.settlementId === next.activeSettlementId ? next.tiles : settlement.tiles
    if (source[church.row]?.[church.col] === 'chapel') continue
    if (source[church.row]?.[church.col] === 'empty' || source[church.row]?.[church.col] === 'garden' || source[church.row]?.[church.col] === 'pavilion') {
      const tiles = stamp(source, church.row, church.col)
      next = {
        ...next,
        settlements: next.settlements.map((item) => item.id === church.settlementId ? { ...item, tiles } : item),
        tiles: church.settlementId === next.activeSettlementId ? tiles : next.tiles,
      }
      continue
    }
    const spot = findSpot(source)
    if (!spot) continue
    const tiles = stamp(source, spot[0], spot[1])
    next = {
      ...next,
      churches: (next.churches ?? []).map((item) => item.id === church.id ? { ...item, row: spot[0], col: spot[1] } : item),
      settlements: next.settlements.map((item) => item.id === church.settlementId ? { ...item, tiles } : item),
      tiles: church.settlementId === next.activeSettlementId ? tiles : next.tiles,
    }
  }
  return next
}

export function churchProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A church or chapel is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || !item.id || item.id.length > 80) return 'A church id is not valid.'
  if (typeof item.name !== 'string' || churchNameProblem(item.name)) return churchNameProblem(item.name) || 'A church name is not valid.'
  if (!PLACE_TYPES.includes(item.placeType as PlaceType)) return 'A church place type is not valid.'
  if (typeof item.architecture !== 'string' || item.architecture.length > 160) return 'A church architecture note is not valid.'
  if (typeof item.settlementId !== 'string' || item.settlementId.length > 48) return 'A church settlement is not valid.'
  if (typeof item.row !== 'number' || item.row < 0 || item.row >= WORLD_ROWS) return 'A church map row is not valid.'
  if (typeof item.col !== 'number' || item.col < 0 || item.col >= WORLD_COLS) return 'A church map column is not valid.'
  if (typeof item.seats !== 'number' || item.seats < 1 || item.seats > 240) return 'A church seating capacity is not valid.'
  if (typeof item.bellEnabled !== 'boolean') return 'A church bell toggle is not valid.'
  if (typeof item.gardenBeds !== 'number' || item.gardenBeds < 0 || item.gardenBeds > 12) return 'A church garden count is not valid.'
  if (!Array.isArray(item.calendar) || item.calendar.length > 14) return 'A church calendar is not valid.'
  for (const entry of item.calendar) {
    if (!entry || typeof entry !== 'object') return 'A church calendar is not valid.'
    const event = entry as Record<string, unknown>
    if (!WEEK_DAYS.includes(event.day as (typeof WEEK_DAYS)[number]) || typeof event.title !== 'string' || !event.title.trim() || event.title.length > 80) return 'A church calendar is not valid.'
    if (findPii(event.title).length || BLOCKED.test(event.title) || ADDRESS.test(event.title)) return 'A church calendar is not valid.'
  }
  if (!Array.isArray(item.staff) || item.staff.length > 8) return 'A church role list is not valid.'
  for (const entry of item.staff) {
    if (!entry || typeof entry !== 'object') return 'A church role list is not valid.'
    const staff = entry as Record<string, unknown>
    if (!CHURCH_ROLES.includes(staff.role as ChurchRole) || typeof staff.citizenId !== 'string' || typeof staff.citizenName !== 'string' || staff.citizenName.length > 48) return 'A church role list is not valid.'
  }
  if (typeof item.starter !== 'boolean') return 'A church starter flag is not valid.'
  return ''
}

export function buildChurch<T extends ChurchWorld>(world: T, input: { settlementId: string; name: string; placeType: PlaceType }): { world?: T; error?: string; note?: string } {
  if ((world.churches ?? []).length >= MAX_CHURCHES) return { error: 'The fictional world already has the maximum number of churches and chapels.' }
  if (!PLACE_TYPES.includes(input.placeType)) return { error: 'Choose a fictional place type.' }
  const problem = churchNameProblem(input.name, (world.churches ?? []).map((church) => church.name))
  if (problem) return { error: problem }
  const settlement = world.settlements.find((item) => item.id === input.settlementId)
  if (!settlement) return { error: 'Choose a fictional town, city, or country settlement.' }
  const architecture = input.placeType === 'Reflection Garden' ? 'Quiet reflection garden with benches and flower beds' : input.placeType === 'Fellowship Hall' ? 'Welcoming fellowship hall with shared tables' : input.placeType === 'Quiet Chapel' ? 'Quiet chapel with a small garden' : 'Community church with a courtyard and benches'
  const next = placeChurch(world, settlement.id, { name: input.name.trim(), placeType: input.placeType, architecture, seats: input.placeType === 'Reflection Garden' ? 24 : 48 }, false)
  if ((next.churches ?? []).length === (world.churches ?? []).length) return { error: 'No open map cell was available for that fictional place.' }
  const church = next.churches?.[next.churches.length - 1]
  const note = `Placed fictional ${church?.name ?? input.name} in ${settlement.name}. ${CHURCH_BANNER}`
  return { note, world: { ...next, churchFocus: church?.id ?? next.churchFocus, careerOpenings: churchJobs(next) } }
}

export function updateChurch<T extends ChurchWorld>(world: T, churchId: string, patch: Partial<Pick<CommunityChurch, 'name' | 'placeType' | 'architecture' | 'seats' | 'bellEnabled' | 'gardenBeds' | 'calendar'>>): { world?: T; error?: string } {
  const church = (world.churches ?? []).find((item) => item.id === churchId)
  if (!church) return { error: 'That fictional church or chapel is not available.' }
  const name = patch.name ?? church.name
  if (patch.name !== undefined) {
    const problem = churchNameProblem(name, (world.churches ?? []).filter((item) => item.id !== churchId).map((item) => item.name))
    if (problem) return { error: problem }
  }
  const placeType = patch.placeType ?? church.placeType
  if (!PLACE_TYPES.includes(placeType)) return { error: 'Choose a fictional place type.' }
  const seats = patch.seats ?? church.seats
  if (seats < 1 || seats > 240) return { error: 'Seating capacity must stay between 1 and 240.' }
  const gardenBeds = patch.gardenBeds ?? church.gardenBeds
  if (gardenBeds < 0 || gardenBeds > 12) return { error: 'Garden beds must stay between 0 and 12.' }
  const architecture = (patch.architecture ?? church.architecture).slice(0, 160)
  if (findPii(architecture).length || ADDRESS.test(architecture) || BLOCKED.test(architecture)) return { error: 'Keep the architecture note fictional and free of real addresses or affiliations.' }
  const calendar = patch.calendar ?? church.calendar
  if (calendar.length > 14 || calendar.some((item) => !WEEK_DAYS.includes(item.day) || !item.title.trim() || item.title.length > 80 || findPii(item.title).length || BLOCKED.test(item.title) || ADDRESS.test(item.title))) return { error: 'Keep the simulated calendar short, fictional, and free of real addresses or affiliations.' }
  return {
    world: {
      ...world,
      churches: (world.churches ?? []).map((item) => item.id === churchId ? { ...item, name: name.trim(), placeType, architecture, seats, gardenBeds, bellEnabled: patch.bellEnabled ?? item.bellEnabled, calendar } : item),
    },
  }
}

export function assignChurchRole<T extends ChurchWorld>(world: T, churchId: string, role: ChurchRole, citizenId: string): { world?: T; error?: string; note?: string } {
  const church = (world.churches ?? []).find((item) => item.id === churchId)
  if (!church || !CHURCH_ROLES.includes(role)) return { error: 'Choose a fictional church role.' }
  const settlement = world.settlements.find((item) => item.id === church.settlementId)
  const citizen = settlement?.residents.find((item) => item.id === citizenId) ?? world.residents.find((item) => item.id === citizenId)
  if (!citizen || citizen.id === 'owen-vane') return { error: 'Choose a fictional citizen from this settlement.' }
  const staff = [...church.staff.filter((item) => item.role !== role), { role, citizenId: citizen.id, citizenName: citizen.name }]
  const openings = (world.careerOpenings ?? []).map((job) => job.settlementId === church.settlementId && job.title === role ? { ...job, status: 'filled' as const, assigneeId: citizen.id, assigneeName: citizen.name } : job)
  const note = `${citizen.name} took the simulated role ${role} at fictional ${church.name}.`
  return { note, world: { ...world, churches: (world.churches ?? []).map((item) => item.id === churchId ? { ...item, staff } : item), careerOpenings: openings } }
}

export function runChurchAction<T extends ChurchWorld>(world: T, churchId: string, action: ChurchAction): { world?: T; error?: string; note?: string } {
  const church = (world.churches ?? []).find((item) => item.id === churchId)
  if (!church || !CHURCH_ACTIONS.includes(action)) return { error: 'Choose a fictional community action.' }
  const settlement = world.settlements.find((item) => item.id === church.settlementId)
  const credits = world.economy.regionalCredits ?? 80
  if (action === 'Host Food & Water Pantry Drive' && credits < 4) return { error: 'Not enough virtual credits for that simulated pantry drive.' }
  let next: T = world
  let note = `${action} at fictional ${church.name}. Simulated community gathering only. GantryVane does not hold personal faith.`
  if (action === 'Host Food & Water Pantry Drive') {
    const country = countryForSettlement(world, church.settlementId)
    const countries = (world.fictionalCountries ?? []).map((item) => {
      if (!country || item.id !== country.id) return item
      const meters = { ...item.meters, food: Math.min(100, item.meters.food + 4), water: Math.min(100, item.meters.water + 2) }
      const developmentIndex = Math.round((meters.water + meters.power + meters.clinic + meters.school + meters.roads + meters.food + meters.jobs) / 7)
      return { ...item, meters, developmentIndex }
    })
    const drive: ChurchDrive = { id: `drive-${church.id}-${Date.now().toString(36)}`, churchId: church.id, settlementId: church.settlementId, at: Date.now(), note: `Virtual pantry drive at ${church.name}. Food security rose. No real donation was collected.` }
    note = `${drive.note} Food Security and developing-country meters use virtual credits only.`
    const taxed = chargeWithTax(world as T & TaxWorld, { kind: 'Sales & Dining Tax', subtotal: 4, settlementId: church.settlementId, label: `Pantry drive supplies at ${church.name}`, payer: 'regional', exempt: 'pantry' })
    if (taxed.error || !taxed.world) return { error: taxed.error || 'Not enough virtual credits for that simulated pantry drive.' }
    next = {
      ...(taxed.world as T),
      fictionalCountries: countries,
      churchDrives: [drive, ...(world.churchDrives ?? [])].slice(0, MAX_DRIVES),
      stewardship: { ...world.stewardship, food: Math.min(100, world.stewardship.food + 3), water: Math.min(100, world.stewardship.water + 1) },
    }
    note = `${note} ${taxed.note ?? ''}`
  } else if (action === 'Community Cleanup & Garden Care') {
    next = {
      ...world,
      churches: (world.churches ?? []).map((item) => item.id === churchId ? { ...item, gardenBeds: Math.min(12, item.gardenBeds + 1) } : item),
      stewardship: { ...world.stewardship, harmony: Math.min(100, world.stewardship.harmony + 2) },
      dramaFlags: (world.dramaFlags ?? []).filter((flag) => flag.settlementId !== church.settlementId).concat((world.dramaFlags ?? []).filter((flag) => flag.settlementId === church.settlementId).slice(1)),
    }
  } else if (action === 'Mediation & Peacemaking Circle') {
    const councilId = church.settlementId
    const redeemed = redeemAlignment(world, 'council', councilId, settlement?.name ?? church.name)
    if (redeemed.world) next = redeemed.world
    else next = { ...world, communitySpirit: Math.min(100, (world.communitySpirit ?? 64) + 1), stewardship: { ...world.stewardship, harmony: Math.min(100, world.stewardship.harmony + 2) } }
    note = `Mediation and peacemaking circle at fictional ${church.name}. ${redeemed.note ?? redeemed.error ?? 'A peaceful redemption step was logged.'} For real emergencies, call 911 or contact your local law enforcement.`
  } else {
    next = { ...world, communitySpirit: Math.min(100, (world.communitySpirit ?? 64) + 1), stewardship: { ...world.stewardship, harmony: Math.min(100, world.stewardship.harmony + 1) } }
  }
  return { note, world: { ...next, churchFocus: church.id } }
}

export function churchFlavor(church: CommunityChurch, season?: SeasonId): string {
  return `${church.architecture}. ${seasonChurchDecoration(season)}. Seating ${church.seats}. Garden beds ${church.gardenBeds}. Bell chime stays silent until you ring it.`
}


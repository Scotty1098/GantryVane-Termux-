import { findPii } from './pii'
import { HOUSE_CAPACITY, isHouseTile } from './houses'
import { HOME_REGION, isGlobalSettlement } from './globalSettlements'
import { HOME_SETTLEMENT_ID, syncActiveSettlement, type Settlement } from './settlements'
import type { Household } from './community'
import type { Pet, PetSpecies, Resident } from './worldModel'
import type { CareerOpening } from './careers'
import type { School } from './schools'
import type { TileId } from './world'

export const GLOBAL_CITIZEN_BANNER = 'Fictional simulated citizens, families, and pets. Not real people, records, passports, or addresses.'
export const CITIZEN_FILTERS = ['All Globe', 'Home Region', 'Developing Nations', 'Families', 'With Pets'] as const
export type CitizenFilter = (typeof CITIZEN_FILTERS)[number]

export type CitizenProfile = Resident & {
  bio?: string
  food?: string
  hobby?: string
  language?: string
  tradition?: string
}

export type PenPal = {
  id: string
  fromHouseholdId: string
  toHouseholdId: string
  fromName: string
  toName: string
  note: string
  at: number
}

export type CitizenWorld = {
  settlements: Settlement[]
  activeSettlementId: string
  residents: Resident[]
  households: Household[]
  pets: Pet[]
  houses: Settlement['houses']
  jobs: Settlement['jobs']
  schools?: School[]
  careerOpenings?: CareerOpening[]
  airports: { settlementId: string; code: string }[]
  fleet: { id: string }[]
  trips: { id: string; citizenIds: string[]; citizenNames: string[]; from: string; to: string; planeId: string; status: 'In Transit' | 'Visiting' | 'Home'; startedAt: number; minutes: number }[]
  travelStamps?: { id: string; citizenId: string; citizenName: string; settlementId: string; settlementName: string; country: string; at: number; note: string }[]
  globalCitizensReady?: boolean
  penPals?: PenPal[]
  mood?: { residents: Record<string, string> }
}

const COLORS = ['#f0b429', '#7aa2ff', '#3dd6c6', '#7ee0a3', '#d7a6ff', '#e0a15a']
const PETS: PetSpecies[] = ['Dog', 'Cat', 'Rabbit', 'Parrot', 'Turtle', 'Mini Robot Pup']

type SeedPerson = { name: string; role: string; favorite: TileId; language: string; greeting: string; food: string; hobby: string; tradition: string; bio: string }

const ROLE_CYCLE: { role: string; favorite: TileId }[] = [
  { role: 'Clean-Water Technician', favorite: 'pump' },
  { role: 'Solar Installer', favorite: 'solar' },
  { role: 'School Teacher', favorite: 'school' },
  { role: 'Clinic Nurse', favorite: 'clinic' },
  { role: 'Market Chef', favorite: 'restaurant' },
  { role: 'Park Caretaker', favorite: 'park' },
  { role: 'Bridge Crew', favorite: 'bridge' },
  { role: 'Student Learner', favorite: 'school' },
]

function languageFor(settlement: Settlement): { language: string; hello: string } {
  const country = settlement.country || ''
  if (country === 'Mexico' || country === 'Peru') return { language: 'Spanish', hello: 'Hola' }
  if (country === 'Brazil') return { language: 'Portuguese', hello: 'Olá' }
  if (country === 'Netherlands') return { language: 'Dutch', hello: 'Hallo' }
  if (country === 'Switzerland') return { language: 'German', hello: 'Hallo' }
  if (country === 'Greece') return { language: 'Greek', hello: 'Yassas' }
  if (country === 'Kenya') return { language: 'Swahili', hello: 'Jambo' }
  if (country === 'Morocco') return { language: 'Arabic', hello: 'Marhaba' }
  if (country === 'Japan') return { language: 'Japanese', hello: 'Konnichiwa' }
  if (country === 'Vietnam') return { language: 'Vietnamese', hello: 'Xin chào' }
  if (country === 'India') return { language: 'Hindi', hello: 'Namaste' }
  if (country === 'Canada') return { language: 'French', hello: 'Bonjour' }
  if (settlement.continent === 'Fictional') return { language: 'English', hello: 'Hello' }
  return { language: 'English', hello: 'Hello' }
}

function extraPeople(settlement: Settlement): SeedPerson[] {
  const lang = languageFor(settlement)
  const foods = ['rice bowl', 'bean stew', 'garden soup', 'fruit bread', 'noodle supper', 'herb salad']
  const hobbies = ['evening walks', 'sketching bridges', 'library reading', 'park music', 'garden notes', 'kite flying']
  const traditions = ['Spring blossom walk', 'Summer lantern night', 'Autumn harvest table', 'Winter kindness lights']
  const names = ['Ari', 'Noel', 'Sami', 'Rin', 'Eden', 'Pax', 'Lio', 'Nori']
  return ROLE_CYCLE.map((entry, index) => ({
    name: `${names[index]} ${settlement.name.split(' ')[0]}`.slice(0, 32),
    role: entry.role,
    favorite: settlement.tiles.some((row) => row.includes(entry.favorite)) ? entry.favorite : 'park',
    language: lang.language,
    greeting: `${lang.hello}! Welcome to fictional ${settlement.name}. Practice this greeting in Language Forge.`.slice(0, 180),
    food: foods[index % foods.length],
    hobby: hobbies[index % hobbies.length],
    tradition: traditions[index % traditions.length],
    bio: `${names[index]} is a fictional ${entry.role.toLowerCase()} living in ${settlement.name}. Everyday neighbor, not a real person.`,
  }))
}

function profileResident(settlement: Settlement, person: SeedPerson, index: number, id: string): CitizenProfile {
  return {
    id,
    name: person.name.slice(0, 32),
    role: person.role.slice(0, 48),
    favorite: person.favorite,
    greeting: person.greeting.slice(0, 180),
    color: COLORS[index % COLORS.length],
    activity: `Sharing a fictional day in ${settlement.name}`.slice(0, 80),
    why: `Why: ${person.name} is keeping a calm local routine.`.slice(0, 180),
    bio: person.bio.slice(0, 180),
    food: person.food,
    hobby: person.hobby,
    language: person.language,
    tradition: person.tradition,
  }
}

function enrichExisting(settlement: Settlement, resident: Resident, index: number): CitizenProfile {
  const current = resident as CitizenProfile
  if (current.bio && current.language) return current
  const lang = languageFor(settlement)
  const extras = extraPeople(settlement)[index % ROLE_CYCLE.length]
  return {
    ...resident,
    bio: current.bio || `${resident.name} is a fictional neighbor in ${settlement.name}. Not a real person.`,
    food: current.food || extras.food,
    hobby: current.hobby || extras.hobby,
    language: current.language || lang.language,
    tradition: current.tradition || extras.tradition,
    greeting: resident.greeting.includes('Language Forge') ? resident.greeting : `${resident.greeting} ${lang.hello}!`.slice(0, 180),
  }
}

function rebuildHouseholds(settlement: Settlement, residents: Resident[], pets: Pet[]): Household[] {
  const groups: Resident[][] = []
  for (let index = 0; index < residents.length; index += 2) groups.push(residents.slice(index, index + 2))
  return groups.slice(0, 8).map((members, index) => ({
    id: `${settlement.id}-family-${index}`,
    name: `${members[0]?.name ?? 'Neighbor'} household`,
    memberIds: members.map((item) => item.id),
    home: settlement.houses[index]?.name || `${settlement.name} home`,
    petId: pets[index % Math.max(1, pets.length)]?.id ?? '',
    bio: `Fictional household in ${settlement.name}. Not a real family or address.`,
    traditionsNote: `Prefers ${ (members[0] as CitizenProfile).tradition || 'a seasonal community gathering' }. Members may hold different traditions.`,
  }))
}

function occupy(settlement: Settlement, residents: Resident[], households: Household[]): Settlement['houses'] {
  const houses = settlement.houses.map((house) => ({ ...house, residentIds: [] as string[], householdId: '' }))
  residents.forEach((resident, index) => {
    const house = houses[index % Math.max(1, houses.length)]
    if (!house) return
    const cap = HOUSE_CAPACITY[house.style] ?? 2
    if (house.residentIds.length >= cap) return
    house.residentIds.push(resident.id)
    const household = households.find((item) => item.memberIds.includes(resident.id))
    if (household) house.householdId = household.id
  })
  return houses
}

function shouldSeed(settlement: Settlement): boolean {
  if (settlement.id === HOME_SETTLEMENT_ID) return false
  if (settlement.scope === 'region' && !settlement.custom && settlement.country !== HOME_REGION && !settlement.country) return settlement.residents.length < 4
  return isGlobalSettlement(settlement) || settlement.custom === true || settlement.continent === 'Fictional'
}

function seedSettlement(settlement: Settlement): Settlement {
  if (!shouldSeed(settlement) && settlement.residents.length >= 4) {
    return {
      ...settlement,
      residents: settlement.residents.map((resident, index) => enrichExisting(settlement, resident, index)),
    }
  }
  if (!shouldSeed(settlement)) {
    return { ...settlement, residents: settlement.residents.map((resident, index) => enrichExisting(settlement, resident, index)) }
  }
  const residents = settlement.residents.map((resident, index) => enrichExisting(settlement, resident, index))
  const used = new Set(residents.map((item) => item.name.toLowerCase()))
  for (const person of extraPeople(settlement)) {
    if (residents.length >= 6) break
    if (used.has(person.name.toLowerCase())) continue
    residents.push(profileResident(settlement, person, residents.length, `${settlement.id}-c${residents.length}`))
    used.add(person.name.toLowerCase())
  }
  const pets = [...settlement.pets]
  while (pets.length < Math.min(3, Math.max(2, settlement.pets.length + 1)) && pets.length < 8) {
    pets.push({ id: `${settlement.id}-pet-${pets.length}`, name: ['Pip', 'Nim', 'Lumen'][pets.length] ?? 'Pip', species: PETS[pets.length % PETS.length] })
  }
  const households = rebuildHouseholds(settlement, residents, pets)
  const houses = occupy({ ...settlement, houses: settlement.houses.length ? settlement.houses : settlement.houses }, residents, households)
  return { ...settlement, residents: residents.slice(0, 24), pets: pets.slice(0, 8), households: households.slice(0, 16), houses }
}

function assignSchoolAndJobs<T extends CitizenWorld>(world: T): T {
  const schools = (world.schools ?? []).map((school) => ({ ...school, staff: [...school.staff], learnerIds: [...school.learnerIds] }))
  const openings = (world.careerOpenings ?? []).map((job) => ({ ...job }))
  const settlements = world.settlements.map((settlement) => {
    if (!shouldSeed(settlement)) return settlement
    const school = schools.find((item) => item.settlementId === settlement.id)
    const teacher = settlement.residents.find((item) => item.role.includes('Teacher'))
    const learner = settlement.residents.find((item) => item.role.includes('Student') || item.role.includes('Learner'))
    if (school && teacher && !school.staff.some((item) => item.citizenId === teacher.id) && school.staff.length < 12) {
      school.staff.push({ role: 'School Teacher', citizenId: teacher.id, citizenName: teacher.name })
    }
    if (school && learner && !school.learnerIds.includes(learner.id) && school.learnerIds.length < 40) {
      school.learnerIds.push(learner.id)
      school.enrolled = Math.min(school.seats, Math.max(school.enrolled, school.learnerIds.length))
    }
    for (const resident of settlement.residents) {
      const job = openings.find((item) => item.settlementId === settlement.id && item.status !== 'filled' && (item.title.toLowerCase().includes(resident.role.split(' ')[0].toLowerCase()) || resident.role.includes('Teacher') && item.title.includes('Teacher') || resident.role.includes('Water') && item.title.includes('Water') || resident.role.includes('Solar') && item.title.includes('Solar')))
      if (!job || job.assigneeId) continue
      job.status = 'filled'
      job.assigneeId = resident.id
      job.assigneeName = resident.name
      job.commute = ''
    }
    return settlement
  })
  return { ...world, settlements, schools, careerOpenings: openings }
}

function syncActive<T extends CitizenWorld>(world: T): T {
  const active = world.settlements.find((item) => item.id === world.activeSettlementId)
  if (!active) return world
  return { ...world, residents: active.residents, households: active.households, pets: active.pets, houses: active.houses, jobs: active.jobs }
}

export function ensureGlobalCitizens<T extends CitizenWorld>(world: T): T {
  const synced = syncActiveSettlement(world as T & Parameters<typeof syncActiveSettlement>[0]) as T
  const settlements = synced.settlements.map((settlement) => seedSettlement(settlement))
  const next = assignSchoolAndJobs({ ...synced, settlements, globalCitizensReady: true, penPals: Array.isArray(synced.penPals) ? synced.penPals.slice(0, 40) : [] })
  return syncActive(next)
}

export function citizenProfileProblem(resident: Record<string, unknown>): string {
  for (const key of ['bio', 'food', 'hobby', 'language', 'tradition'] as const) {
    if (resident[key] !== undefined && (typeof resident[key] !== 'string' || (resident[key] as string).length > 180)) return 'A citizen profile field is not valid.'
  }
  const blob = ['bio', 'food', 'hobby', 'language', 'tradition'].map((key) => String(resident[key] ?? '')).join(' ')
  if (findPii(blob).length) return 'Citizens cannot include personal contact data.'
  return ''
}

export function penPalProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A pen-pal note is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || typeof item.fromName !== 'string' || typeof item.toName !== 'string') return 'A pen-pal note is not valid.'
  if (typeof item.note !== 'string' || item.note.length > 180) return 'A pen-pal note is not valid.'
  if (findPii(`${item.fromName} ${item.toName} ${item.note}`).length) return 'Pen-pal notes cannot include personal contact data.'
  return ''
}

export type RosterRow = {
  resident: CitizenProfile
  settlement: Settlement
  household?: Household
  pet?: Pet
}

export function rosterRows(world: CitizenWorld): RosterRow[] {
  const synced = syncActiveSettlement(world as CitizenWorld & Parameters<typeof syncActiveSettlement>[0]) as CitizenWorld
  return synced.settlements.flatMap((settlement) => settlement.residents.map((resident) => {
    const household = settlement.households.find((item) => item.memberIds.includes(resident.id))
    const pet = settlement.pets.find((item) => item.id === household?.petId)
    return { resident: resident as CitizenProfile, settlement, household, pet }
  }))
}

export function filterRoster(rows: RosterRow[], filter: string, query: string, place: string): RosterRow[] {
  const needle = query.trim().toLowerCase()
  return rows.filter((row) => {
    if (filter === 'Home Region' && isGlobalSettlement(row.settlement)) return false
    if (filter === 'Developing Nations' && row.settlement.developing !== true && row.settlement.continent !== 'Fictional') return false
    if (filter === 'Families' && !row.household) return false
    if (filter === 'With Pets' && !row.pet) return false
    if (place && place !== 'All' && row.settlement.continent !== place && row.settlement.country !== place && row.settlement.id !== place && row.settlement.name !== place) return false
    if (!needle) return true
    const hay = `${row.resident.name} ${row.resident.role} ${row.resident.hobby ?? ''} ${row.resident.food ?? ''} ${row.settlement.name} ${row.settlement.country ?? ''} ${row.household?.name ?? ''}`.toLowerCase()
    return hay.includes(needle)
  })
}

export function globePopulation(world: CitizenWorld): { total: number; byCountry: { country: string; count: number }[] } {
  const rows = rosterRows(world)
  const counts = new Map<string, number>()
  for (const row of rows) {
    const country = row.settlement.country || HOME_REGION
    counts.set(country, (counts.get(country) ?? 0) + 1)
  }
  return { total: rows.length, byCountry: [...counts.entries()].map(([country, count]) => ({ country, count })).sort((a, b) => b.count - a.count) }
}

function patchSettlement<T extends CitizenWorld>(world: T, settlementId: string, patch: (settlement: Settlement) => Settlement): T {
  const synced = syncActiveSettlement(world as T & Parameters<typeof syncActiveSettlement>[0]) as T
  const settlements = synced.settlements.map((item) => item.id === settlementId ? patch(item) : item)
  return syncActive({ ...synced, settlements })
}

export function addCitizenAnywhere<T extends CitizenWorld>(world: T, input: { settlementId: string; name: string; role: string; householdId: string; pet: boolean; student: boolean; tradition: string; language: string }): { world?: T; error?: string; note?: string } {
  const name = input.name.trim()
  if (!name || name.length > 32 || findPii(name).length) return { error: 'Enter a short fictional citizen name with no personal data.' }
  const synced = syncActiveSettlement(world as T & Parameters<typeof syncActiveSettlement>[0]) as T
  const settlement = synced.settlements.find((item) => item.id === input.settlementId)
  if (!settlement) return { error: 'Choose a fictional settlement.' }
  if (settlement.residents.length >= 24) return { error: 'That fictional settlement already has the maximum sample citizens.' }
  if (settlement.households.length >= 16 && !input.householdId) return { error: 'That fictional household list is full.' }
  const lang = input.language.trim() || languageFor(settlement).language
  const role = (input.student ? 'Student Learner' : input.role.trim() || 'Park Caretaker').slice(0, 48)
  const resident = profileResident(settlement, {
    name,
    role,
    favorite: input.student ? 'school' : 'park',
    language: lang.slice(0, 40),
    greeting: `Hello! ${name} is a fictional neighbor in ${settlement.name}. Practice a greeting in Language Forge.`.slice(0, 180),
    food: 'shared supper',
    hobby: 'neighborhood walks',
    tradition: (input.tradition || 'Summer lantern night').slice(0, 80),
    bio: `${name} is a fictional citizen added to ${settlement.name}. Not a real person.`,
  }, settlement.residents.length, `${settlement.id}-add-${Date.now().toString(36)}`)
  let pets = settlement.pets
  let petId = ''
  if (input.pet) {
    if (pets.length >= 8) return { error: 'That fictional pet list is full.' }
    petId = `${settlement.id}-pet-${Date.now().toString(36)}`
    pets = [...pets, { id: petId, name: 'Pip', species: 'Dog' }]
  }
  let households = settlement.households
  if (input.householdId && households.some((item) => item.id === input.householdId)) {
    households = households.map((item) => item.id === input.householdId ? { ...item, memberIds: [...item.memberIds, resident.id], petId: petId || item.petId } : item)
  } else {
    households = [...households, {
      id: `${settlement.id}-family-${Date.now().toString(36)}`,
      name: `${name} household`,
      memberIds: [resident.id],
      home: settlement.houses[0]?.name || `${settlement.name} home`,
      petId,
      bio: `Fictional household in ${settlement.name}.`,
      traditionsNote: `Prefers ${resident.tradition}.`,
    }].slice(0, 16)
  }
  const residents = [...settlement.residents, resident]
  const houses = occupy(settlement, residents, households)
  const next = patchSettlement(synced, settlement.id, (item) => ({ ...item, residents, households, pets, houses }))
  return { world: next, note: `Added fictional citizen ${name} in ${settlement.name}.` }
}

export function visitFriend<T extends CitizenWorld>(world: T, citizenId: string, destinationId: string): { world?: T; error?: string; note?: string } {
  const synced = syncActiveSettlement(world as T & Parameters<typeof syncActiveSettlement>[0]) as T
  const row = rosterRows(synced).find((item) => item.resident.id === citizenId)
  const dest = synced.settlements.find((item) => item.id === destinationId)
  if (!row || !dest) return { error: 'Choose a fictional citizen and a town to visit.' }
  if (row.settlement.id === dest.id) return { error: 'Choose a friend in another fictional town.' }
  if (!synced.airports.some((item) => item.settlementId === row.settlement.id) || !synced.airports.some((item) => item.settlementId === dest.id)) return { error: 'Both fictional towns need an airport for that visit.' }
  if (synced.trips.length >= 40) return { error: 'The fictional trip list is full.' }
  const plane = synced.fleet[0]
  if (!plane) return { error: 'No fictional plane is available.' }
  const trip = {
    id: `visit-${Date.now().toString(36)}`,
    citizenIds: [row.resident.id],
    citizenNames: [row.resident.name],
    from: row.settlement.id,
    to: dest.id,
    planeId: plane.id,
    status: 'In Transit' as const,
    startedAt: Date.now(),
    minutes: 8,
  }
  const stamps = [...(synced.travelStamps ?? [])]
  if (stamps.length < 80) {
    stamps.push({
      id: `stamp-${trip.id}`,
      citizenId: row.resident.id,
      citizenName: row.resident.name,
      settlementId: dest.id,
      settlementName: dest.name,
      country: dest.country || HOME_REGION,
      at: Date.now(),
      note: `Virtual Travel Stamp for a fictional visit to ${dest.name}. Game badge only, not a passport.`,
    })
  }
  return {
    world: { ...synced, trips: [...synced.trips, trip], travelStamps: stamps },
    note: `${row.resident.name} booked a fictional Brightvane Air visit to ${dest.name}. Status: In Transit.`,
  }
}

export function connectPenPals<T extends CitizenWorld>(world: T, fromHouseholdId: string, toHouseholdId: string): { world?: T; error?: string; note?: string } {
  const rows = rosterRows(world)
  const from = rows.find((item) => item.household?.id === fromHouseholdId)?.household
  const to = rows.find((item) => item.household?.id === toHouseholdId)?.household
  const fromPlace = rows.find((item) => item.household?.id === fromHouseholdId)?.settlement
  const toPlace = rows.find((item) => item.household?.id === toHouseholdId)?.settlement
  if (!from || !to || !fromPlace || !toPlace) return { error: 'Choose two fictional households.' }
  if (from.id === to.id) return { error: 'Choose households in two different places.' }
  const note = `${from.name} in ${fromPlace.name} and ${to.name} in ${toPlace.name} are fictional sister-town pen pals. Simulated notes only.`
  const pen: PenPal = { id: `pal-${Date.now().toString(36)}`, fromHouseholdId: from.id, toHouseholdId: to.id, fromName: from.name, toName: to.name, note, at: Date.now() }
  const pals = [...(world.penPals ?? []), pen].slice(-40)
  return { world: { ...world, penPals: pals }, note }
}

export function inviteToTradition<T extends CitizenWorld>(world: T, citizenId: string, traditionName: string): { world?: T; error?: string; note?: string } {
  const synced = syncActiveSettlement(world as T & Parameters<typeof syncActiveSettlement>[0]) as T
  const row = rosterRows(synced).find((item) => item.resident.id === citizenId)
  if (!row) return { error: 'Choose a fictional citizen to invite.' }
  const settlements = synced.settlements.map((settlement) => ({
    ...settlement,
    residents: settlement.residents.map((resident) => resident.id === citizenId ? {
      ...resident,
      activity: `Joining ${traditionName}`.slice(0, 80),
      why: `Why: ${resident.name} accepted a fictional festival invitation.`.slice(0, 180),
    } : resident),
  }))
  return { world: syncActive({ ...synced, settlements }), note: `Invited fictional ${row.resident.name} to ${traditionName}.` }
}

export function houseHasRoom(settlement: Settlement): boolean {
  return settlement.tiles.some((row) => row.some((tile) => isHouseTile(tile)))
}

import { findPii } from './pii'
import { HOUSE_CAPACITY } from './houses'
import { HOME_SETTLEMENT_ID, syncActiveSettlement } from './settlements'
import { SPACEPORT_ID, idleLaunch, vehicleLabel } from './spaceport'
import type { CitizenTrip } from './air'
import type { Resident, WorldSave } from './worldModel'
import { uid } from './storage'

export const FOUNDER_ID = 'owen-vane'
export const DEFAULT_FOUNDER_NAME = 'Owen Vane'
export const DEFAULT_FOUNDER_BIO = 'Fictional simulated citizen and engineer. Founder of VaneOrbit Spaceport and Quarryfen Clean-Energy and EV Works. Not a real person.'
export const FOUNDER_ROLE = 'Chief Engineer & Founder'
export const FOUNDER_NOTE = 'Owen Vane is a fictional simulated citizen and engineer. The name and bio are editable. This card is not a real person, likeness, quote, or company endorsement.'
export const CAMPUS_WORKS = 'Quarryfen Clean-Energy & EV Works'
export const FOUNDER_HOMES = ['quarryfen', HOME_SETTLEMENT_ID] as const
export const FOUNDER_STOPS = ['quarryfen', HOME_SETTLEMENT_ID, SPACEPORT_ID] as const

const BANNED = /\b(elon|musk|tesla|spacex|xai|x\.ai|falcon|starship|starlink|raptor)\b/i
const ADDRESS = /\b\d{1,5}\s+\w+\s+(street|st|avenue|ave|road|rd)\b/i

export function founderTextProblem(value: unknown, label: string, max: number): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) return `${label} is not valid.`
  if (findPii(value).length || ADDRESS.test(value)) return `${label} cannot include personal data or a street address.`
  if (BANNED.test(value)) return `${label} must stay fictional and original.`
  return ''
}

export function founderAnnouncementProblem(value: unknown, label: string, max: number): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) return `${label} is not valid.`
  if (findPii(value).length || ADDRESS.test(value)) return `${label} cannot include personal data or a street address.`
  return ''
}

export function founderResident(name = DEFAULT_FOUNDER_NAME, bio = DEFAULT_FOUNDER_BIO): Resident {
  return {
    id: FOUNDER_ID,
    name,
    role: FOUNDER_ROLE,
    favorite: 'solar',
    greeting: bio.slice(0, 180),
    color: '#7aa2ff',
    activity: 'At home in fictional Quarryfen',
    why: 'Why: A fictional founder card keeps the sample campus routine calm.',
  }
}

function placeInHome(world: WorldSave, homeId: string, resident: Resident): WorldSave {
  const settlements = world.settlements.map((settlement) => {
    const without = {
      ...settlement,
      residents: settlement.residents.filter((item) => item.id !== FOUNDER_ID),
      households: settlement.households.map((house) => ({ ...house, memberIds: house.memberIds.filter((id) => id !== FOUNDER_ID) })),
      houses: settlement.houses.map((house) => ({ ...house, residentIds: house.residentIds.filter((id) => id !== FOUNDER_ID) })),
    }
    if (settlement.id !== homeId) return without
    if (without.residents.length >= 24) return settlement
    const householdId = 'vane-house'
    const households = without.households.some((item) => item.id === householdId)
      ? without.households.map((item) => item.id === householdId ? { ...item, memberIds: [FOUNDER_ID], name: `${resident.name} household` } : item)
      : without.households.length < 16
        ? [...without.households, { id: householdId, name: `${resident.name} household`, memberIds: [FOUNDER_ID], home: `Fictional ${settlement.name} home`, petId: '', bio: 'Fictional founder household. Not a real family or address.', traditionsNote: 'Local simulation only.' }]
        : without.households
    const houses = without.houses.map((house) => ({ ...house }))
    const open = houses.find((house) => house.residentIds.length < HOUSE_CAPACITY[house.style])
    if (open) {
      open.residentIds = [...open.residentIds, FOUNDER_ID]
      if (!open.householdId) open.householdId = householdId
    }
    return { ...without, residents: [...without.residents, resident], households, houses }
  })
  const active = settlements.find((item) => item.id === world.activeSettlementId)
  return {
    ...world,
    settlements,
    residents: active?.residents ?? world.residents,
    households: active?.households ?? world.households,
    houses: active?.houses ?? world.houses,
  }
}

export function ensureFounder(world: WorldSave): WorldSave {
  const name = typeof world.founderName === 'string' && world.founderName.trim() ? world.founderName.trim() : DEFAULT_FOUNDER_NAME
  const bio = typeof world.founderBio === 'string' && world.founderBio.trim() ? world.founderBio.trim() : DEFAULT_FOUNDER_BIO
  const homeId = world.founderHomeId === HOME_SETTLEMENT_ID || world.founderHomeId === 'quarryfen' ? world.founderHomeId : 'quarryfen'
  const locationId = typeof world.founderLocationId === 'string' && world.founderLocationId && world.founderLocationId.length <= 48 ? world.founderLocationId : homeId
  const named = {
    ...world,
    founderName: name,
    founderBio: bio,
    founderHomeId: homeId,
    founderLocationId: locationId,
    founderCampusMood: typeof world.founderCampusMood === 'number' ? world.founderCampusMood : 62,
    founderBriefing: typeof world.founderBriefing === 'string' ? world.founderBriefing : '',
  }
  const synced = syncActiveSettlement(named)
  const copies = synced.settlements.filter((settlement) => settlement.residents.some((resident) => resident.id === FOUNDER_ID))
  const existing = copies[0]?.residents.find((resident) => resident.id === FOUNDER_ID) ?? synced.residents.find((resident) => resident.id === FOUNDER_ID)
  const patch = (resident: Resident) => resident.id === FOUNDER_ID ? { ...resident, name, greeting: bio.slice(0, 180), role: FOUNDER_ROLE } : resident
  if (world.founderReady === true && copies.length === 1 && copies[0].id === homeId) {
    const settlements = synced.settlements.map((settlement) => ({ ...settlement, residents: settlement.residents.map(patch) }))
    const active = settlements.find((settlement) => settlement.id === synced.activeSettlementId)
    return { ...synced, settlements, residents: active?.residents ?? synced.residents.map(patch), founderReady: true }
  }
  const resident = { ...(existing ?? founderResident(name, bio)), name, greeting: bio.slice(0, 180), role: FOUNDER_ROLE }
  const placed = placeInHome(synced, homeId, resident)
  const moods = { ...placed.mood.residents, [FOUNDER_ID]: placed.mood.residents[FOUNDER_ID] ?? 'Calm' }
  return { ...placed, founderReady: true, mood: { ...placed.mood, residents: moods } }
}

export function renameFounder(world: WorldSave, name: string, bio: string): WorldSave | string {
  const nameProblem = founderTextProblem(name, 'Founder name', 32)
  if (nameProblem) return nameProblem
  const bioProblem = founderTextProblem(bio, 'Founder bio', 180)
  if (bioProblem) return bioProblem
  const nextName = name.trim()
  const nextBio = bio.trim()
  const patch = (resident: Resident) => resident.id === FOUNDER_ID ? { ...resident, name: nextName, greeting: nextBio } : resident
  return {
    ...world,
    founderName: nextName,
    founderBio: nextBio,
    residents: world.residents.map(patch),
    settlements: world.settlements.map((settlement) => ({
      ...settlement,
      residents: settlement.residents.map(patch),
      households: settlement.households.map((house) => house.id === 'vane-house' ? { ...house, name: `${nextName} household` } : house),
    })),
    trips: world.trips.map((trip) => trip.citizenIds.includes(FOUNDER_ID) ? { ...trip, citizenNames: trip.citizenIds.map((id, index) => id === FOUNDER_ID ? nextName : trip.citizenNames[index] ?? id) } : trip),
  }
}

export function moveFounderHome(world: WorldSave, homeId: string): WorldSave | string {
  if (homeId !== 'quarryfen' && homeId !== HOME_SETTLEMENT_ID) return 'Choose fictional Quarryfen or Brightvane as the home.'
  const synced = syncActiveSettlement(world)
  const dest = synced.settlements.find((item) => item.id === homeId)
  if (!dest) return 'That fictional home settlement is missing.'
  if (!dest.residents.some((item) => item.id === FOUNDER_ID) && dest.residents.length >= 24) return 'That fictional settlement already has the maximum sample residents.'
  const resident = synced.settlements.flatMap((item) => item.residents).find((item) => item.id === FOUNDER_ID) ?? founderResident(synced.founderName, synced.founderBio)
  const moved = { ...resident, activity: `Living in ${dest.name}`, why: `Why: A fictional home move to ${dest.name} updated the sample house.` }
  const placed = placeInHome(synced, homeId, moved)
  return { ...placed, founderHomeId: homeId, founderLocationId: homeId }
}

function setFounderActivity(world: WorldSave, activity: string, why: string, locationId: string): WorldSave {
  const patch = (resident: Resident) => resident.id === FOUNDER_ID ? { ...resident, activity: activity.slice(0, 80), why: why.slice(0, 180) } : resident
  return {
    ...world,
    founderLocationId: locationId,
    residents: world.residents.map(patch),
    settlements: world.settlements.map((settlement) => ({ ...settlement, residents: settlement.residents.map(patch) })),
  }
}

export function hostLaunchBriefing(world: WorldSave): { world: WorldSave; note: string } {
  const vehicle = vehicleLabel(world, world.spaceportLaunch?.vehicle ?? 'hopper')
  const mission = world.spaceportLaunch?.mission ?? 'Comm Satellite Deploy'
  const briefing = `Prepared next simulated launch: ${vehicle} · ${mission}.`
  const launch = world.spaceportLaunch && world.spaceportLaunch.phase !== 'Idle' && world.spaceportLaunch.phase !== 'Complete'
    ? world.spaceportLaunch
    : { ...idleLaunch(), vehicle: world.spaceportLaunch?.vehicle ?? 'hopper', mission, padId: world.spaceportLaunch?.padId ?? 'pad-vaneorbit' }
  const name = world.founderName || DEFAULT_FOUNDER_NAME
  const note = `${name} hosted a fictional launch briefing at ${world.spaceportName || 'VaneOrbit Spaceport'}. ${briefing} Scripted simulation only.`
  return {
    note,
    world: setFounderActivity({ ...world, founderBriefing: briefing.slice(0, 120), spaceportLaunch: launch }, 'Hosting a fictional launch briefing', `Why: ${name} prepared the next simulated civilian launch.`, SPACEPORT_ID),
  }
}

export function tourEnergyCampus(world: WorldSave): { world: WorldSave; note: string } {
  const mood = Math.min(100, (world.founderCampusMood ?? 62) + 8)
  const name = world.founderName || DEFAULT_FOUNDER_NAME
  const note = `${name} toured fictional ${CAMPUS_WORKS}. Illustrative solar, EV, battery-storage, and robotics mood is now ${mood}. No real hardware or formulas.`
  return {
    note,
    world: setFounderActivity({
      ...world,
      founderCampusMood: mood,
      stewardship: { ...world.stewardship, harmony: Math.min(100, world.stewardship.harmony + 2) },
      mood: { ...world.mood, gantry: 'Inspired', why: `Why: A fictional campus tour at ${CAMPUS_WORKS} lifted the sample mood.` },
    }, 'Touring the fictional EV and solar campus', `Why: ${name} checked the illustrative Quarryfen campus.`, 'quarryfen'),
  }
}

export function commuteFounder(world: WorldSave, locationId: string, mode: 'shuttle' | 'plane'): WorldSave | string {
  if (!FOUNDER_STOPS.includes(locationId as typeof FOUNDER_STOPS[number])) return 'Choose Quarryfen, Brightvane, or VaneOrbit Spaceport.'
  const dest = world.settlements.find((item) => item.id === locationId)
  if (!dest) return 'That fictional stop is missing.'
  const name = world.founderName || DEFAULT_FOUNDER_NAME
  const via = mode === 'plane' ? 'Brightvane Air' : 'EV shuttle'
  return setFounderActivity(world, `Commuting by ${via} to ${dest.name}`.slice(0, 80), `Why: ${name} took a simulated ${via} ride.`, locationId)
}

export function flyFounder(world: WorldSave, toId: string): { world: WorldSave; note: string } | string {
  const destAirport = world.airports.find((item) => item.settlementId === toId)
  if (!destAirport) return 'Choose a fictional town with a sample airport.'
  const fromId = world.airports.some((item) => item.settlementId === world.founderLocationId)
    ? world.founderLocationId
    : world.founderLocationId === SPACEPORT_ID ? 'spindlebay' : (world.founderHomeId || 'quarryfen')
  if (fromId === toId) return 'Choose a different fictional town for the flight.'
  const origin = world.airports.find((item) => item.settlementId === fromId)
  const dest = world.airports.find((item) => item.settlementId === toId)
  const plane = world.fleet[0]
  if (!origin || !dest || !plane) return 'A fictional airport or plane is missing for that flight.'
  const listed = world.flights.find((flight) => flight.from === origin.code && flight.to === dest.code) ?? world.flights.find((flight) => flight.planeId === plane.id)
  const name = world.founderName || DEFAULT_FOUNDER_NAME
  const trip: CitizenTrip = {
    id: uid('trip'),
    citizenIds: [FOUNDER_ID],
    citizenNames: [name],
    from: fromId,
    to: toId,
    planeId: plane.id,
    status: 'In Transit',
    startedAt: Date.now(),
    minutes: listed?.minutes ?? 18,
  }
  const note = `${name} boarded fictional ${plane.carrier} from ${origin.code} to ${dest.code}. Simulated schedule only.`
  const moved = setFounderActivity({
    ...world,
    trips: [...world.trips.filter((item) => !(item.citizenIds.includes(FOUNDER_ID) && item.status !== 'Home')), trip].slice(-40),
    flights: world.flights.map((flight) => flight.id === listed?.id ? { ...flight, status: 'In Flight' as const } : flight),
  }, 'In Transit', `Why: A fictional flight to ${world.settlements.find((item) => item.id === toId)?.name ?? toId} is underway.`, toId)
  return { world: moved, note }
}

export function founderStatusNote(world: WorldSave): string {
  const name = world.founderName || DEFAULT_FOUNDER_NAME
  const place = world.settlements.find((item) => item.id === world.founderLocationId)?.name ?? 'Quarryfen'
  return `Scripted fictional status from ${name}, a simulated citizen and engineer: campus mood ${world.founderCampusMood ?? 62}, currently at ${place}. ${world.founderBriefing || 'No launch briefing is queued.'} This is not a real-person statement.`
}

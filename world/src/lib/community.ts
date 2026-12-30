import type { Pet, Resident } from './worldModel'
import type { TileId } from './world'
import { countTiles } from './worldModel'

export type Household = {
  id: string
  name: string
  memberIds: string[]
  home: string
  petId: string
  bio: string
  traditionsNote: string
}

export type BondLevel = 'Acquaintance' | 'Neighbor' | 'Friend' | 'Close Friend' | 'Best Friend'

export type Bond = {
  id: string
  a: string
  b: string
  score: number
}

export type Stewardship = {
  water: number
  food: number
  harmony: number
}

export const BOND_LABEL = 'Simulated social relationships.'

export function starterHouseholds(): Household[] {
  return [
    { id: 'vega', name: 'Vega Family', memberIds: ['spark', 'mira'], home: 'Solar-roof modular home', petId: 'pet-dog', bio: 'A fictional household that checks the sample microgrid and shares evening walks.', traditionsNote: 'Members hold different personal traditions and practice shared stewardship together.' },
    { id: 'okafor', name: 'Okafor-Lin Household', memberIds: ['nova', 'kai', 'atlas'], home: 'Glass and timber code lab', petId: 'pet-pup', bio: 'A fictional household of a researcher, a student, and a robotics builder.', traditionsNote: 'The household studies several traditions respectfully and does not rank them.' },
    { id: 'brooks', name: 'Brooks Family', memberIds: ['sol', 'echo', 'lena'], home: 'Library plaza home', petId: 'pet-cat', bio: 'A fictional household that tends the greenway, library hours, and a learner’s reading shelf.', traditionsNote: 'Elders, adults, and learners keep their own beliefs and share meals from the greenhouse.' },
  ]
}

export function extraResidents(): Resident[] {
  return [
    { id: 'mira', name: 'Mira Vega', role: 'Elder & Community Historian', favorite: 'pavilion', greeting: 'The reflection garden is open for quiet study.', color: '#f0b429' },
    { id: 'kai', name: 'Kai Okafor-Lin', role: 'Student Learner', favorite: 'library', greeting: 'I am practicing a coding challenge from the library shelf.', color: '#7aa2ff' },
    { id: 'lena', name: 'Lena Brooks', role: 'Young Learner', favorite: 'greenhouse', greeting: 'The greenhouse has sample greens for the shared table.', color: '#7ee0a3' },
  ]
}

export const CORE_RESIDENT_IDS = ['spark', 'nova', 'atlas', 'sol', 'echo', 'mira', 'kai', 'lena'] as const

export const CITIZEN_ROLES = [
  'Teacher',
  'Baker / Food Steward',
  'Community Gardener',
  'Solar Tech',
  'Transit / EV Helper',
  'Builder',
  'Library Helper',
  'Clinic / First-Aid Helper',
  'Repair Tech',
  'Elder / Mentor',
] as const

export const CITIZEN_NAMES = ['Reed', 'Honey', 'Fern', 'Lumen', 'Lane', 'Brick', 'Page', 'Kit', 'Rivet', 'Sage', 'Pebble', 'Juniper', 'Wren', 'Cobalt', 'Harbor'] as const

const ROLE_TILE: Record<(typeof CITIZEN_ROLES)[number], TileId> = {
  Teacher: 'library',
  'Baker / Food Steward': 'orchard',
  'Community Gardener': 'garden',
  'Solar Tech': 'solar',
  'Transit / EV Helper': 'ev',
  Builder: 'workshop',
  'Library Helper': 'library',
  'Clinic / First-Aid Helper': 'pavilion',
  'Repair Tech': 'robot',
  'Elder / Mentor': 'pavilion',
}

const ROLE_COLOR = ['#f0b429', '#7aa2ff', '#7ee0a3', '#d7a6ff', '#3dd6c6', '#e0a15a', '#8fb7c9', '#9ec1e6']

export function starterEverydayCitizens(): Resident[] {
  return [
    { id: 'reed', name: 'Reed', role: 'Teacher', favorite: 'library', greeting: 'The library lesson is a local sample, not a real classroom.', color: '#7aa2ff', activity: 'Preparing a library lesson', why: 'Why: Reed is setting out sample lesson cards.' },
    { id: 'honey', name: 'Honey', role: 'Baker / Food Steward', favorite: 'orchard', greeting: 'The orchard pantry shares fictional bread for the village table.', color: '#e0a15a', activity: 'Checking the orchard pantry', why: 'Why: Honey is sharing a sample pantry note.' },
    { id: 'fern', name: 'Fern', role: 'Community Gardener', favorite: 'garden', greeting: 'The vertical garden is ready for a gentle watering check.', color: '#7ee0a3', activity: 'Tending the vertical garden', why: 'Why: Fern is watering the sample garden.' },
    { id: 'lumen', name: 'Lumen', role: 'Solar Tech', favorite: 'solar', greeting: 'The rooftop arrays are a local drawing, not a live grid.', color: '#f0b429', activity: 'Checking rooftop solar', why: 'Why: Lumen is reading the sample array note.' },
    { id: 'lane', name: 'Lane', role: 'Transit / EV Helper', favorite: 'ev', greeting: 'The EV plaza and bike lane are ready for a peaceful demo walk.', color: '#3dd6c6', activity: 'Walking the EV plaza', why: 'Why: Lane is checking the sample bike lane.' },
    { id: 'brick', name: 'Brick', role: 'Builder', favorite: 'workshop', greeting: 'The modular home tile is a drawing, not a live construction site.', color: '#8fb7c9', activity: 'Sketching a modular repair', why: 'Why: Brick is reviewing a sample build note.' },
    { id: 'page', name: 'Page', role: 'Library Helper', favorite: 'library', greeting: 'I can point to the open-knowledge shelf.', color: '#d7a6ff', activity: 'Shelving library notes', why: 'Why: Page is tidying the sample shelf.' },
    { id: 'kit', name: 'Kit', role: 'Clinic / First-Aid Helper', favorite: 'pavilion', greeting: 'The reflection garden has a calm first-aid reminder. For real emergencies, call 911.', color: '#9ec1e6', activity: 'Restocking a sample first-aid card', why: 'Why: Kit is checking the fictional first-aid card.' },
    { id: 'rivet', name: 'Rivet', role: 'Repair Tech', favorite: 'robot', greeting: 'The robot friend is a local drawing, not a live machine.', color: '#c9b48f', activity: 'Checking the robot friend', why: 'Why: Rivet is reading the sample repair note.' },
    { id: 'sage', name: 'Sage', role: 'Elder / Mentor', favorite: 'pavilion', greeting: 'The reflection garden is open for a quiet mentoring chat.', color: '#f0b429', activity: 'Mentoring in the reflection garden', why: 'Why: Sage is sharing a calm village story.' },
  ]
}

export function starterCitizenHouseholds(): Household[] {
  return [
    { id: 'commons', name: 'Commons Household', memberIds: ['reed', 'honey', 'fern', 'page'], home: 'Library plaza commons', petId: '', bio: 'A fictional everyday household of teachers, gardeners, and library helpers.', traditionsNote: 'Members may hold different traditions.' },
    { id: 'lantern', name: 'Lantern Household', memberIds: ['lumen', 'lane', 'brick', 'kit', 'rivet', 'sage'], home: 'Solar lane home', petId: '', bio: 'A fictional everyday household of solar, transit, repair, and mentoring neighbors.', traditionsNote: 'Members may hold different traditions.' },
  ]
}

export function makeCitizen(name: string, role: string, index: number): Resident {
  const known = CITIZEN_ROLES.includes(role as (typeof CITIZEN_ROLES)[number]) ? role as (typeof CITIZEN_ROLES)[number] : 'Library Helper'
  return {
    id: `citizen-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${index}`,
    name,
    role,
    favorite: ROLE_TILE[known],
    greeting: `${name} is a fictional village citizen. This is not a real person.`,
    color: ROLE_COLOR[index % ROLE_COLOR.length],
    activity: `Visiting the ${known.toLowerCase()} stop`,
    why: `Why: ${name} is taking a calm village walk.`,
  }
}

export function starterBonds(residents: Resident[]): Bond[] {
  const bonds: Bond[] = residents.map((resident) => ({ id: `gantry-${resident.id}`, a: 'gantry', b: resident.id, score: 20 }))
  bonds.push({ id: 'spark-mira', a: 'spark', b: 'mira', score: 70 })
  bonds.push({ id: 'nova-kai', a: 'nova', b: 'kai', score: 64 })
  bonds.push({ id: 'sol-lena', a: 'sol', b: 'lena', score: 66 })
  bonds.push({ id: 'echo-lena', a: 'echo', b: 'lena', score: 58 })
  bonds.push({ id: 'atlas-kai', a: 'atlas', b: 'kai', score: 48 })
  return bonds
}

export function bondLevel(score: number): BondLevel {
  if (score >= 85) return 'Best Friend'
  if (score >= 70) return 'Close Friend'
  if (score >= 50) return 'Friend'
  if (score >= 30) return 'Neighbor'
  return 'Acquaintance'
}

export function bumpBond(bonds: Bond[], a: string, b: string, amount: number): Bond[] {
  const id = [a, b].sort().join('-')
  const existing = bonds.find((bond) => (bond.a === a && bond.b === b) || (bond.a === b && bond.b === a))
  if (!existing) return [...bonds, { id, a, b, score: Math.min(100, 20 + amount) }]
  return bonds.map((bond) => bond === existing ? { ...bond, score: Math.min(100, bond.score + amount) } : bond)
}

export function defaultStewardship(): Stewardship {
  return { water: 74, food: 71, harmony: 68 }
}

export function stewardshipFromTiles(tiles: TileId[][], civicWater = 20, civicFood = 20): Stewardship {
  const waterTiles = countTiles(tiles, 'water') + countTiles(tiles, 'pump')
  const foodTiles = countTiles(tiles, 'greenhouse') + countTiles(tiles, 'garden') + countTiles(tiles, 'orchard')
  const water = Math.max(40, Math.min(100, 52 + waterTiles * 6 + Math.round(civicWater / 5)))
  const food = Math.max(40, Math.min(100, 50 + foodTiles * 6 + Math.round(civicFood / 5)))
  return { water, food, harmony: 68 }
}

export function petHome(pets: Pet[], petId: string): string {
  return pets.find((pet) => pet.id === petId)?.name ?? 'No shared pet'
}

import { findPii } from './pii'
import type { Household } from './community'
import type { TileId } from './world'
import { WORLD_COLS, WORLD_ROWS } from './world'

export const HOUSE_TILES = ['workshop', 'cottage', 'duplex', 'apartment', 'ecohome', 'courtyard'] as const
export type HouseTile = (typeof HOUSE_TILES)[number]

export const HOUSE_CAPACITY: Record<HouseTile, number> = {
  workshop: 3,
  cottage: 2,
  duplex: 4,
  apartment: 6,
  ecohome: 3,
  courtyard: 5,
}

export type House = {
  id: string
  row: number
  col: number
  name: string
  style: HouseTile
  householdId: string
  residentIds: string[]
}

export type Neighborhood = {
  id: string
  name: string
  row0: number
  col0: number
  row1: number
  col1: number
}

export const NEIGHBORHOOD_BANNER = 'Fictional neighborhoods and simulated house labels. No real street addresses or property records.'

export function isHouseTile(tile: TileId): tile is HouseTile {
  return (HOUSE_TILES as readonly string[]).includes(tile)
}

export function starterNeighborhoods(): Neighborhood[] {
  return [
    { id: 'sunridge', name: 'Sunridge Commons', row0: 0, col0: 0, row1: 4, col1: 7 },
    { id: 'cedar', name: 'Cedar Creek', row0: 0, col0: 8, row1: 4, col1: 15 },
    { id: 'greenway', name: 'Greenway Terrace', row0: 5, col0: 0, row1: 11, col1: 7 },
    { id: 'harborlight', name: 'Harborlight Plaza', row0: 5, col0: 8, row1: 11, col1: 15 },
  ]
}

export function neighborhoodFor(neighborhoods: Neighborhood[], row: number, col: number): Neighborhood | undefined {
  return neighborhoods.find((item) => row >= item.row0 && row <= item.row1 && col >= item.col0 && col <= item.col1)
}

export function houseName(style: HouseTile, row: number, col: number): string {
  const labels: Record<HouseTile, string> = {
    workshop: 'Modular Home',
    cottage: 'Solar Cottage',
    duplex: 'Townhouse Duplex',
    apartment: 'Garden Apartment',
    ecohome: 'Modern Eco-Home',
    courtyard: 'Family Courtyard Home',
  }
  return `${labels[style]} ${row + 1}-${col + 1}`
}

export function syncHouses(tiles: TileId[][], houses: House[]): House[] {
  const next: House[] = []
  tiles.forEach((row, r) => row.forEach((tile, c) => {
    if (!isHouseTile(tile)) return
    const existing = houses.find((house) => house.row === r && house.col === c)
    next.push(existing ? { ...existing, style: tile, name: existing.name || houseName(tile, r, c) } : {
      id: `house-${r}-${c}`,
      row: r,
      col: c,
      name: houseName(tile, r, c),
      style: tile,
      householdId: '',
      residentIds: [],
    })
  }))
  return next.slice(0, 40)
}

function firstEmpty(tiles: TileId[][], row0: number, col0: number, row1: number, col1: number): [number, number] | null {
  for (let row = row0; row <= row1; row += 1) {
    for (let col = col0; col <= col1; col += 1) {
      if (tiles[row]?.[col] === 'empty') return [row, col]
    }
  }
  return null
}

export function placeStarterHouses(tiles: TileId[][]): TileId[][] {
  const next = tiles.map((row) => [...row])
  const spots: [HouseTile, number, number, number, number][] = [
    ['cottage', 0, 0, 4, 7],
    ['duplex', 0, 8, 4, 15],
    ['apartment', 5, 0, 11, 7],
    ['ecohome', 5, 8, 11, 15],
    ['courtyard', 0, 0, 4, 7],
  ]
  for (const [style, row0, col0, row1, col1] of spots) {
    if (next.some((row) => row.includes(style))) continue
    const spot = firstEmpty(next, row0, col0, row1, col1)
    if (spot) next[spot[0]][spot[1]] = style
  }
  return next
}

export function assignStarterHomes(houses: House[], households: Household[]): House[] {
  const order = ['vega', 'okafor', 'brooks', 'commons', 'lantern']
  const next = houses.map((house) => ({ ...house, residentIds: [...house.residentIds] }))
  for (const householdId of order) {
    const household = households.find((item) => item.id === householdId)
    if (!household) continue
    if (next.some((house) => house.householdId === householdId)) continue
    const home = next.find((house) => !house.householdId && house.residentIds.length + household.memberIds.length <= HOUSE_CAPACITY[house.style])
      ?? next.find((house) => !house.householdId)
    if (!home) continue
    home.householdId = householdId
    home.residentIds = household.memberIds.slice(0, HOUSE_CAPACITY[home.style])
  }
  return next
}

export function nearbyAmenities(tiles: TileId[][], neighborhood: Neighborhood): string[] {
  const wanted: [TileId, string][] = [
    ['trees', 'park/trees'],
    ['greenhouse', 'greenhouse'],
    ['library', 'library'],
    ['school', 'school'],
    ['ev', 'EV charging/transit'],
    ['hover', 'EV charging/transit'],
    ['water', 'water pond'],
    ['station', 'safety station'],
    ['restaurant', 'restaurant'],
    ['park', 'park'],
    ['dogpark', 'dog park'],
    ['street', 'town street'],
    ['avenue', 'main street'],
    ['lane', 'neighborhood lane'],
    ['highway', 'bypass'],
    ['footbridge', 'footbridge'],
    ['bridge', 'street bridge'],
    ['trail', 'trail'],
    ['overlook', 'overlook'],
  ]
  const found = new Set<string>()
  for (let row = neighborhood.row0; row <= neighborhood.row1; row += 1) {
    for (let col = neighborhood.col0; col <= neighborhood.col1; col += 1) {
      const tile = tiles[row]?.[col]
      const match = wanted.find(([id]) => id === tile)
      if (match) found.add(match[1])
    }
  }
  return [...found]
}

export function neighborhoodScores(tiles: TileId[][], neighborhood: Neighborhood, treeBonus = 0): { livability: number; walkability: number; solar: number } {
  let cells = 0
  let roads = 0
  let green = 0
  let solar = 0
  let houses = 0
  for (let row = neighborhood.row0; row <= neighborhood.row1; row += 1) {
    for (let col = neighborhood.col0; col <= neighborhood.col1; col += 1) {
      const tile = tiles[row]?.[col]
      if (!tile) continue
      cells += 1
      if (tile === 'road' || tile === 'lane' || tile === 'street' || tile === 'avenue' || tile === 'highway' || tile === 'ramp') roads += 1
      if (tile === 'trees' || tile === 'garden' || tile === 'pavilion' || tile === 'park' || tile === 'dogpark' || tile === 'trail' || tile === 'foothill' || tile === 'school' || tile === 'library') green += 1
      if (tile === 'solar' || tile === 'cottage' || tile === 'ecohome') solar += 1
      if (isHouseTile(tile)) houses += 1
    }
  }
  const scale = Math.max(1, cells)
  return {
    livability: Math.min(100, 40 + green * 6 + houses * 4 + treeBonus * 2),
    walkability: Math.min(100, 35 + Math.round((roads / scale) * 180)),
    solar: Math.min(100, 30 + solar * 12),
  }
}

export function neighborhoodProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A neighborhood is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || typeof item.name !== 'string' || !item.name.trim() || item.name.length > 40) return 'A neighborhood name is not valid.'
  if (findPii(item.name).length || /\b\d{1,5}\s+\w+\s+(street|st|avenue|ave|road|rd)\b/i.test(item.name)) return 'Neighborhoods cannot include a street address or personal data.'
  for (const key of ['row0', 'col0', 'row1', 'col1']) {
    if (typeof item[key] !== 'number' || !Number.isInteger(item[key])) return 'A neighborhood bound is not valid.'
  }
  if ((item.row0 as number) < 0 || (item.row1 as number) >= WORLD_ROWS || (item.col0 as number) < 0 || (item.col1 as number) >= WORLD_COLS) return 'A neighborhood bound is outside the village.'
  return ''
}

export function houseProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A house is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.name !== 'string' || !item.name.trim() || item.name.length > 48) return 'A house name is not valid.'
  if (findPii(item.name).length || /\b\d{1,5}\s+\w+\s+(street|st|avenue|ave|road|rd)\b/i.test(item.name)) return 'Houses cannot include a street address or personal data.'
  if (typeof item.row !== 'number' || typeof item.col !== 'number') return 'A house location is not valid.'
  if (!isHouseTile(item.style as TileId)) return 'A house style is not valid.'
  if (!Array.isArray(item.residentIds) || item.residentIds.length > 8) return 'A house resident list is not valid.'
  return ''
}

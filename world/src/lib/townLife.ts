import { findPii } from './pii'
import type { TileId } from './world'
import { WORLD_COLS, WORLD_ROWS } from './world'

export const ROAD_TILES = ['road', 'lane', 'street', 'avenue', 'highway', 'ramp', 'restplaza'] as const
export type RoadTile = (typeof ROAD_TILES)[number]

export const LIFE_TILES = ['restaurant', 'park', 'dogpark'] as const
export type LifeTile = (typeof LIFE_TILES)[number]

export const TOWN_LIFE_BANNER = 'Fictional Brightvane dining, parks, dog parks, and roads. No real chains, agencies, street addresses, or traffic feeds.'

export type MenuItem = { name: string; credits: number; tags: string[] }

export type Restaurant = {
  id: string
  name: string
  row: number
  col: number
  cuisine: string
  menu: MenuItem[]
  seating: number
  patio: boolean
  hours: string
  waitMin: number
  staff: string[]
  hygiene: 'Pass' | 'Review'
}

export type ParkKind = 'green' | 'trail' | 'garden' | 'sports'

export type Park = {
  id: string
  name: string
  row: number
  col: number
  kind: ParkKind
  amenities: string[]
  wildlife: string[]
}

export type DogPark = {
  id: string
  name: string
  row: number
  col: number
  kind: 'main' | 'pocket'
  features: string[]
}

export type RoadMeta = {
  id: string
  row: number
  col: number
  tier: RoadTile
  name: string
  speedLimit: number
  lanes: number
  mile?: string
  overpass?: boolean
}

export const STARTER_RESTAURANTS: { name: string; cuisine: string; row: number; col: number; menu: MenuItem[]; seating: number; staff: string[] }[] = [
  { name: 'Harbor Hearth Bistro', cuisine: 'Hearth plates', row: 4, col: 10, seating: 28, staff: ['Chef', 'Server'], menu: [{ name: 'Hearth vegetable bowl', credits: 8, tags: ['vegetarian', 'kid-friendly'] }, { name: 'Cedar broth soup', credits: 6, tags: ['gluten-free'] }] },
  { name: 'Copper Kettle Diner', cuisine: 'Diner plates', row: 7, col: 4, seating: 22, staff: ['Chef', 'Server'], menu: [{ name: 'Kettle hash', credits: 7, tags: ['kid-friendly'] }, { name: 'Garden omelet', credits: 7, tags: ['vegetarian', 'gluten-free'] }] },
  { name: 'Sunmeadow Noodles', cuisine: 'Noodle bowls', row: 3, col: 8, seating: 18, staff: ['Chef', 'Server'], menu: [{ name: 'Sunmeadow broth bowl', credits: 9, tags: ['vegetarian'] }, { name: 'Herb noodle cup', credits: 7, tags: ['kid-friendly'] }] },
  { name: 'Cedar Oven Bakery & Pizza', cuisine: 'Bakery and pizza', row: 5, col: 10, seating: 20, staff: ['Baker', 'Server'], menu: [{ name: 'Cedar loaf slice', credits: 4, tags: ['vegetarian', 'kid-friendly'] }, { name: 'Garden flatbread', credits: 8, tags: ['vegetarian'] }] },
  { name: 'Greenway Taco Kitchen', cuisine: 'Garden tacos', row: 8, col: 4, seating: 16, staff: ['Chef', 'Server'], menu: [{ name: 'Bean and corn taco', credits: 6, tags: ['vegetarian', 'gluten-free', 'kid-friendly'] }, { name: 'Greenway salsa cup', credits: 3, tags: ['vegetarian', 'gluten-free'] }] },
  { name: 'Lantern Cup Café', cuisine: 'Café drinks', row: 3, col: 5, seating: 14, staff: ['Barista', 'Baker'], menu: [{ name: 'Lantern cocoa', credits: 4, tags: ['vegetarian', 'kid-friendly'] }, { name: 'Oat morning bun', credits: 5, tags: ['vegetarian'] }] },
]

export const STARTER_PARKS: { name: string; kind: ParkKind; row: number; col: number; amenities: string[]; wildlife: string[] }[] = [
  { name: 'Brightvane Central Green', kind: 'green', row: 2, col: 6, amenities: ['benches', 'shade trees', 'solar path lamps', 'drinking fountain'], wildlife: ['songbirds'] },
  { name: 'Cedar Creek Trail & Picnic Grove', kind: 'trail', row: 1, col: 12, amenities: ['picnic tables', 'walking trail', 'bike trail', 'shade trees'], wildlife: ['fox', 'songbirds'] },
  { name: 'Pondside Botanical Garden', kind: 'garden', row: 9, col: 11, amenities: ['garden beds', 'benches', 'drinking fountain', 'solar path lamps'], wildlife: ['ducks', 'butterflies'] },
  { name: 'Meadow Play & Sports Park', kind: 'sports', row: 10, col: 5, amenities: ['basketball', 'pickleball', 'soccer turf', 'playground', 'benches'], wildlife: ['songbirds'] },
]

export const STARTER_DOG_PARKS: { name: string; kind: 'main' | 'pocket'; row: number; col: number; features: string[] }[] = [
  { name: 'Brightvane Paws Park', kind: 'main', row: 9, col: 1, features: ['double-gated entry', 'small-dog run', 'large-dog run', 'tunnel', 'ramp', 'weave poles', 'dog-height fountain', 'shade shelter', 'waste station', 'benches'] },
  { name: 'Sunridge Pocket Dog Run', kind: 'pocket', row: 0, col: 4, features: ['double-gated entry', 'small-dog run', 'waste station', 'bench'] },
]

const ADDRESS = /\b\d{1,5}\s+\w+\s+(street|st|avenue|ave|road|rd)\b/i

export function isRoadTile(tile: TileId): tile is RoadTile {
  return (ROAD_TILES as readonly string[]).includes(tile)
}

export function isLifeTile(tile: TileId): tile is LifeTile {
  return (LIFE_TILES as readonly string[]).includes(tile)
}

export function roadSpeed(tile: RoadTile): number {
  if (tile === 'highway') return 55
  if (tile === 'avenue') return 30
  if (tile === 'street' || tile === 'ramp' || tile === 'restplaza') return 25
  if (tile === 'lane') return 15
  return 10
}

export function roadLanes(tile: RoadTile): number {
  if (tile === 'avenue' || tile === 'highway') return 4
  if (tile === 'street' || tile === 'ramp') return 2
  return 1
}

export function defaultRoadName(tile: RoadTile, row: number, col: number): string {
  if (tile === 'highway') return 'Brightvane Bypass'
  if (tile === 'ramp') return 'Route BV-1 Ramp'
  if (tile === 'restplaza') return 'BV-1 EV Rest Plaza'
  if (tile === 'avenue' || row === 6) return 'Brightvane Way'
  if (tile === 'street' && col >= 8) return 'Cedar Creek Blvd'
  if (tile === 'street') return 'Greenway Ave'
  if (tile === 'lane' && row <= 4) return 'Parkside Loop'
  if (tile === 'lane') return 'Neighborhood Lane'
  return 'Town Walkway'
}

function firstEmpty(tiles: TileId[][], preferred: [number, number][]): [number, number] | null {
  for (const [row, col] of preferred) {
    if (tiles[row]?.[col] === 'empty') return [row, col]
  }
  for (let row = 0; row < tiles.length; row += 1) {
    for (let col = 0; col < (tiles[row]?.length ?? 0); col += 1) {
      if (tiles[row][col] === 'empty') return [row, col]
    }
  }
  return null
}

function paintEmpty(tiles: TileId[][], cells: [number, number, TileId][]) {
  for (const [row, col, tile] of cells) {
    if (tiles[row]?.[col] === 'empty') tiles[row][col] = tile
  }
}

export function placeCivicLife(tiles: TileId[][]): TileId[][] {
  const next = tiles.map((row) => [...row])
  const highway: [number, number, TileId][] = []
  for (let col = 0; col < WORLD_COLS; col += 1) highway.push([11, col, col === 8 ? 'restplaza' : 'highway'])
  for (let row = 8; row <= 10; row += 1) highway.push([row, 15, 'highway'])
  paintEmpty(next, highway)
  paintEmpty(next, [[10, 14, 'ramp'], [8, 14, 'ramp'], [7, 15, 'ramp'], [10, 11, 'street']])
  paintEmpty(next, [
    [0, 2, 'lane'], [0, 3, 'lane'], [1, 0, 'lane'], [1, 1, 'lane'], [0, 9, 'lane'], [0, 10, 'lane'], [1, 11, 'lane'],
    [5, 1, 'lane'], [8, 0, 'lane'], [8, 1, 'lane'], [9, 0, 'lane'], [7, 14, 'street'], [6, 14, 'street'], [6, 15, 'street'],
    [4, 9, 'street'], [5, 11, 'street'], [3, 7, 'street'], [2, 7, 'street'], [8, 6, 'street'], [9, 6, 'street'], [10, 6, 'street'],
    [4, 14, 'avenue'], [5, 14, 'avenue'],
  ])
  for (const item of STARTER_RESTAURANTS) {
    if (next.flat().filter((tile) => tile === 'restaurant').length >= STARTER_RESTAURANTS.length) break
    const spot = next[item.row]?.[item.col] === 'empty' ? [item.row, item.col] as [number, number] : firstEmpty(next, [[item.row, item.col]])
    if (spot) next[spot[0]][spot[1]] = 'restaurant'
  }
  for (const item of STARTER_PARKS) {
    if (next.flat().filter((tile) => tile === 'park').length >= STARTER_PARKS.length) break
    const spot = next[item.row]?.[item.col] === 'empty' ? [item.row, item.col] as [number, number] : firstEmpty(next, [[item.row, item.col]])
    if (spot) next[spot[0]][spot[1]] = 'park'
  }
  for (const item of STARTER_DOG_PARKS) {
    if (next.flat().filter((tile) => tile === 'dogpark').length >= STARTER_DOG_PARKS.length) break
    const spot = next[item.row]?.[item.col] === 'empty' ? [item.row, item.col] as [number, number] : firstEmpty(next, [[item.row, item.col]])
    if (spot) next[spot[0]][spot[1]] = 'dogpark'
  }
  return next
}

export function upgradeStarterRoads(tiles: TileId[][]): TileId[][] {
  const next = tiles.map((row) => [...row])
  for (let col = 0; col < WORLD_COLS; col += 1) {
    if (next[6]?.[col] === 'road') next[6][col] = 'avenue'
  }
  for (const [row, col] of [[4, 4], [5, 4], [4, 7], [5, 7], [7, 7], [8, 7]] as [number, number][]) {
    if (next[row]?.[col] === 'road') next[row][col] = 'street'
  }
  return next
}

function restaurantAt(row: number, col: number, starter: (typeof STARTER_RESTAURANTS)[number], existing?: Restaurant): Restaurant {
  return existing ? { ...existing, row, col, name: existing.name || starter.name } : {
    id: `resto-${row}-${col}`,
    name: starter.name,
    row,
    col,
    cuisine: starter.cuisine,
    menu: starter.menu,
    seating: starter.seating,
    patio: true,
    hours: '8:00–20:00 simulated',
    waitMin: 6 + ((row + col) % 8),
    staff: starter.staff,
    hygiene: 'Pass',
  }
}

export function syncRestaurants(tiles: TileId[][], restaurants: Restaurant[]): Restaurant[] {
  const next: Restaurant[] = []
  const used = new Set(restaurants.map((item) => item.name))
  tiles.forEach((row, r) => row.forEach((tile, c) => {
    if (tile !== 'restaurant') return
    const existing = restaurants.find((item) => item.row === r && item.col === c)
    const preferred = STARTER_RESTAURANTS.find((item) => item.row === r && item.col === c && !used.has(item.name))
    const starter = preferred ?? STARTER_RESTAURANTS.find((item) => !used.has(item.name)) ?? { name: `Town Kitchen ${next.length + 1}`, cuisine: 'Local plates', row: r, col: c, seating: 12, staff: ['Chef', 'Server'], menu: [{ name: 'Garden plate', credits: 6, tags: ['vegetarian', 'kid-friendly'] }] }
    used.add(existing?.name || starter.name)
    next.push(restaurantAt(r, c, starter, existing))
  }))
  return next.slice(0, 16)
}

export function syncParks(tiles: TileId[][], parks: Park[]): Park[] {
  const next: Park[] = []
  const used = new Set(parks.map((item) => item.name))
  tiles.forEach((row, r) => row.forEach((tile, c) => {
    if (tile !== 'park') return
    const existing = parks.find((item) => item.row === r && item.col === c)
    const preferred = STARTER_PARKS.find((item) => item.row === r && item.col === c && !used.has(item.name))
    const starter = preferred ?? STARTER_PARKS.find((item) => !used.has(item.name)) ?? { name: `Town Park ${next.length + 1}`, kind: 'green' as const, row: r, col: c, amenities: ['benches', 'shade trees'], wildlife: ['songbirds'] }
    used.add(existing?.name || starter.name)
    next.push(existing ? { ...existing, row: r, col: c } : {
      id: `park-${r}-${c}`,
      name: starter.name,
      row: r,
      col: c,
      kind: starter.kind,
      amenities: starter.amenities,
      wildlife: starter.wildlife,
    })
  }))
  return next.slice(0, 12)
}

export function syncDogParks(tiles: TileId[][], dogParks: DogPark[]): DogPark[] {
  const next: DogPark[] = []
  const used = new Set(dogParks.map((item) => item.name))
  tiles.forEach((row, r) => row.forEach((tile, c) => {
    if (tile !== 'dogpark') return
    const existing = dogParks.find((item) => item.row === r && item.col === c)
    const preferred = STARTER_DOG_PARKS.find((item) => item.row === r && item.col === c && !used.has(item.name))
    const starter = preferred ?? STARTER_DOG_PARKS.find((item) => !used.has(item.name)) ?? { name: `Pocket Dog Run ${next.length + 1}`, kind: 'pocket' as const, row: r, col: c, features: ['double-gated entry', 'bench'] }
    used.add(existing?.name || starter.name)
    next.push(existing ? { ...existing, row: r, col: c } : {
      id: `dog-${r}-${c}`,
      name: starter.name,
      row: r,
      col: c,
      kind: starter.kind,
      features: starter.features,
    })
  }))
  return next.slice(0, 8)
}

export function syncRoads(tiles: TileId[][], roads: RoadMeta[]): RoadMeta[] {
  const next: RoadMeta[] = []
  tiles.forEach((row, r) => row.forEach((tile, c) => {
    if (!isRoadTile(tile)) return
    const existing = roads.find((item) => item.row === r && item.col === c)
    const mile = tile === 'highway' && r === 11 ? `BV-1 ${c}` : undefined
    next.push({
      id: existing?.id ?? `road-${r}-${c}`,
      row: r,
      col: c,
      tier: tile,
      name: existing?.name || defaultRoadName(tile, r, c),
      speedLimit: existing?.speedLimit ?? roadSpeed(tile),
      lanes: existing?.lanes ?? roadLanes(tile),
      mile,
      overpass: tile === 'highway' && ((r === 11 && (c === 12 || c === 13)) || (c === 15 && r === 9)),
    })
  }))
  return next.slice(0, 192)
}

export function intersectionCells(tiles: TileId[][]): [number, number][] {
  const found: [number, number][] = []
  tiles.forEach((row, r) => row.forEach((tile, c) => {
    if (!isRoadTile(tile)) return
    const neighbors = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([nr, nc]) => isRoadTile(tiles[nr]?.[nc] as TileId))
    if (neighbors.length >= 3) found.push([r, c])
  }))
  return found
}

export function connectRoad(tiles: TileId[][], row: number, col: number, tile: RoadTile): TileId[][] {
  const next = tiles.map((line) => [...line])
  if (next[row]?.[col] === 'water' || next[row]?.[col] === 'empty' || isRoadTile(next[row][col])) next[row][col] = tile
  else next[row][col] = tile
  for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const nr = row + dr
    const nc = col + dc
    const beyondR = row + dr * 2
    const beyondC = col + dc * 2
    if (next[nr]?.[nc] === 'empty' && isRoadTile(next[beyondR]?.[beyondC] as TileId)) next[nr][nc] = tile
  }
  return next
}

export function roadPath(tiles: TileId[][], start: [number, number], goal: [number, number]): [number, number][] {
  const key = (row: number, col: number) => `${row},${col}`
  const walkable = (row: number, col: number) => row >= 0 && col >= 0 && row < tiles.length && col < (tiles[0]?.length ?? 0) && tiles[row][col] !== 'wall'
  if (!walkable(start[0], start[1]) || !walkable(goal[0], goal[1])) return []
  const queue: [number, number][] = [start]
  const prev = new Map<string, string | null>([[key(start[0], start[1]), null]])
  while (queue.length) {
    const [row, col] = queue.shift() as [number, number]
    if (row === goal[0] && col === goal[1]) break
    const options = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
    const ranked = [...options].sort((a, b) => Number(isRoadTile(tiles[row + b[0]]?.[col + b[1]] as TileId)) - Number(isRoadTile(tiles[row + a[0]]?.[col + a[1]] as TileId)))
    for (const [dr, dc] of ranked) {
      const next: [number, number] = [row + dr, col + dc]
      const id = key(next[0], next[1])
      if (!walkable(next[0], next[1]) || prev.has(id)) continue
      prev.set(id, key(row, col))
      queue.push(next)
    }
  }
  const end = key(goal[0], goal[1])
  if (!prev.has(end)) return []
  const path: [number, number][] = []
  let cursor: string | null = end
  while (cursor) {
    const [row, col] = cursor.split(',').map(Number)
    path.push([row, col])
    cursor = prev.get(cursor) ?? null
  }
  return path.reverse()
}

export function routePreview(tiles: TileId[][], from: [number, number], to: [number, number]): { path: [number, number][]; km: number; minutes: number } {
  const path = roadPath(tiles, from, to)
  const km = Number((Math.max(0, path.length - 1) * 0.12).toFixed(2))
  return { path, km, minutes: Math.max(1, Math.round(km * 4)) }
}

export function lifeLandmarks(restaurants: Restaurant[], parks: Park[], dogParks: DogPark[], extra: { name: string; row: number; col: number }[]): { name: string; row: number; col: number }[] {
  return [
    ...restaurants.map((item) => ({ name: item.name, row: item.row, col: item.col })),
    ...parks.map((item) => ({ name: item.name, row: item.row, col: item.col })),
    ...dogParks.map((item) => ({ name: item.name, row: item.row, col: item.col })),
    ...extra,
  ]
}

function nameOk(name: unknown, max: number): name is string {
  return typeof name === 'string' && name.trim().length >= 1 && name.length <= max && !findPii(name).length && !ADDRESS.test(name)
}

export function restaurantProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A restaurant is not valid.'
  const item = value as Record<string, unknown>
  if (!nameOk(item.name, 48) || typeof item.cuisine !== 'string' || item.cuisine.length > 40) return 'A restaurant name is not valid.'
  if (typeof item.row !== 'number' || typeof item.col !== 'number') return 'A restaurant location is not valid.'
  if (!Array.isArray(item.menu) || item.menu.length > 8) return 'A restaurant menu is not valid.'
  if (typeof item.seating !== 'number' || item.seating < 1 || item.seating > 80) return 'A restaurant seating count is not valid.'
  if (item.patio !== undefined && typeof item.patio !== 'boolean') return 'A restaurant patio toggle is not valid.'
  return ''
}

export function parkProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A park is not valid.'
  const item = value as Record<string, unknown>
  if (!nameOk(item.name, 48)) return 'A park name is not valid.'
  if (typeof item.row !== 'number' || typeof item.col !== 'number') return 'A park location is not valid.'
  return ''
}

export function dogParkProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A dog park is not valid.'
  const item = value as Record<string, unknown>
  if (!nameOk(item.name, 48)) return 'A dog park name is not valid.'
  if (typeof item.row !== 'number' || typeof item.col !== 'number') return 'A dog park location is not valid.'
  return ''
}

export function roadProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A road is not valid.'
  const item = value as Record<string, unknown>
  if (!nameOk(item.name, 48) || !isRoadTile(item.tier as TileId)) return 'A road name is not valid.'
  if (typeof item.row !== 'number' || typeof item.col !== 'number') return 'A road location is not valid.'
  if ((item.row as number) < 0 || (item.row as number) >= WORLD_ROWS || (item.col as number) < 0 || (item.col as number) >= WORLD_COLS) return 'A road location is outside the town.'
  return ''
}

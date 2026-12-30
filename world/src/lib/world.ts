import { loadJson, saveJson, uid } from './storage'

export const WORLD_COLS = 16
export const WORLD_ROWS = 12
export const BIOMES = ['Energy Lab', 'Solar Desert', 'Forest Town', 'Space Station', 'Ocean Island', 'Blank Grid'] as const
export type Biome = (typeof BIOMES)[number]

export const TILES = ['empty', 'solar', 'ev', 'workshop', 'library', 'beacon', 'hover', 'trees', 'water', 'road', 'wall', 'robot', 'pump', 'garden', 'orchard', 'greenhouse', 'pavilion', 'fossil', 'station', 'cottage', 'duplex', 'apartment', 'ecohome', 'courtyard', 'hall', 'market', 'clinic', 'school', 'restaurant', 'park', 'dogpark', 'lane', 'street', 'avenue', 'highway', 'ramp', 'restplaza', 'footbridge', 'bridge', 'span', 'gorge', 'mountain', 'foothill', 'trail', 'overlook', 'kiosk', 'creek', 'falls', 'terminal', 'runway', 'hangar', 'seaplane', 'launchpad', 'tower', 'highbay', 'refurb', 'mission', 'satdeck', 'recovery', 'viewpark', 'spacepad', 'chapel', 'bank', 'atm'] as const
export type TileId = (typeof TILES)[number]

export const TILE_LABEL: Record<TileId, string> = {
  empty: 'Empty',
  solar: 'Solar Array / Microgrid',
  ev: 'EV & Bike Plaza',
  workshop: 'Modular Home / Code Lab',
  library: 'Library & Innovation Hub',
  beacon: 'Smart Streetlamp',
  hover: 'Hover / Transit Pad',
  trees: 'Greenway / Pet Park',
  water: 'Clean-Water Pond',
  road: 'Pedestrian Walkway',
  wall: 'Wall / Barrier',
  robot: 'Robot Friend',
  pump: 'Solar Water Pump',
  garden: 'Vertical Garden',
  orchard: 'Orchard / Pantry',
  greenhouse: 'Community Greenhouse',
  pavilion: 'Reflection Garden',
  fossil: 'Fossil Pavilion',
  station: 'Village Safety Station',
  cottage: 'Solar Cottage',
  duplex: 'Townhouse Duplex',
  apartment: 'Garden Apartment',
  ecohome: 'Modern Eco-Home',
  courtyard: 'Family Courtyard Home',
  hall: 'Town Hall',
  market: 'Corner Market / Cafe',
  clinic: 'Community Clinic',
  school: 'School / Learning Center',
  restaurant: 'Restaurant',
  park: 'Civic Park',
  dogpark: 'Dog Park',
  lane: 'Neighborhood Lane',
  street: 'Town Street',
  avenue: 'Main Street Avenue',
  highway: 'Route BV-1 Highway',
  ramp: 'Highway Ramp',
  restplaza: 'EV Rest Plaza',
  footbridge: 'Footbridge',
  bridge: 'Town Street Arch Bridge',
  span: 'Highway Crossing Span',
  gorge: 'Mountain Gorge Bridge',
  mountain: 'Highvane Peak',
  foothill: 'Foothill Slope',
  trail: 'Pine Switchback Trail',
  overlook: 'Highvane Lookout',
  kiosk: 'Trailhead Kiosk',
  creek: 'Cedar Creek',
  falls: 'Headwaters Falls',
  terminal: 'Airport Terminal',
  runway: 'Paved Runway',
  hangar: 'Solar Hangar',
  seaplane: 'Seaplane Dock',
  launchpad: 'Launch Pad',
  tower: 'Catch / Launch Tower',
  highbay: 'High-Bay Assembly Hangar',
  refurb: 'Booster Refurbishment Bay',
  mission: 'Mission Control Hall',
  satdeck: 'Satellite Integration Deck',
  recovery: 'Ocean Recovery Landing Pad',
  viewpark: 'Launch Viewing Park',
  spacepad: 'Spaceport Pad',
  chapel: 'Church / Chapel',
  bank: 'Fictional Bank Branch',
  atm: 'Virtual ATM Kiosk',
}

export const TILE_REACTIONS: Partial<Record<TileId, string>> = {
  solar: 'Energy check: rooftop solar and the sample microgrid are producing a steady demo output.',
  ev: 'Plaza note: the sample EV chargers and bike lane are ready for a demo check.',
  workshop: 'Code lab tip: open Code Lab to draft and check a small program. This world does not compile code.',
  library: 'Library note: the innovation hub links to Teach GantryVane and the Sacred Texts reader.',
  beacon: 'Streetlamp note: the sample lamp is a local drawing, not a live city system.',
  hover: 'Transit pad check: the sample hover pad is clear. This is a local drawing, not a flight controller.',
  trees: 'Greenway note: the sample belt is habitat scenery for birds, foxes, and deer.',
  water: 'Water note: the clean-water retention pond is a gentle local simulation.',
  pump: 'Pump check: the sample solar water pump is part of the village water gauge.',
  garden: 'Garden note: the vertical garden is a sample food tile.',
  orchard: 'Pantry note: the orchard and pantry are sample food tiles.',
  greenhouse: 'Greenhouse note: community produce sharing is a local simulation.',
  pavilion: 'Reflection Garden: a quiet pavilion for study, gratitude, and respectful questions.',
  fossil: 'Fossil Pavilion: cataloged bones stay in careful educational care. This is not a real dig.',
  robot: 'Hello. I am a local Robot Friend in this sample world. No live robot is connected.',
  station: 'Village Safety Station: a fictional community desk for peaceful check-ins. This is not a real police department.',
  cottage: 'Solar Cottage: a fictional home with a sample solar roof. This is not a real address.',
  duplex: 'Townhouse Duplex: a fictional shared home. This is not a real address.',
  apartment: 'Garden Apartment: a fictional garden home. This is not a real address.',
  ecohome: 'Modern Eco-Home: a fictional efficient home. This is not a real address.',
  courtyard: 'Family Courtyard Home: a fictional courtyard home. This is not a real address.',
  hall: 'Town Hall: a fictional civic plaza for the simulated town. This is not a real government building.',
  market: 'Corner Market: a fictional cafe and market stall. This is not a real business.',
  clinic: 'Community Clinic: a fictional first-aid reminder. For real emergencies, call 911 or contact your local law enforcement.',
  school: 'Learning Center: a fictional school stop for sample lessons. This is not a real school.',
  restaurant: 'Restaurant: a fictional local dining spot. This is not a real business or chain.',
  park: 'Civic Park: a fictional green space for picnics, trails, and sample wildlife.',
  dogpark: 'Dog Park: a fictional fenced play space for sample pets. This is not a real veterinary service.',
  lane: 'Neighborhood Lane: a fictional low-speed lane with sidewalks. This is not a real street address.',
  street: 'Town Street: a fictional paved street with a simulated speed limit.',
  avenue: 'Main Street Avenue: a fictional town avenue. This is not a real road.',
  highway: 'Route BV-1: a fictional bypass. This is not a real highway or government road sign.',
  ramp: 'Highway Ramp: a fictional on/off ramp for the simulated bypass.',
  restplaza: 'EV Rest Plaza: a fictional fast-charging stop on Route BV-1.',
  footbridge: 'Footbridge: a fictional walk and bike span. This is not a real bridge.',
  bridge: 'Town Street Arch Bridge: a fictional road span with sidewalks and bike rails.',
  span: 'Brightvane Crossing Span: a fictional Route BV-1 cable-stayed span.',
  gorge: 'Highvane Gorge Bridge: a fictional foothill span to the overlook trailhead.',
  mountain: 'Highvane Peaks: a fictional mountain slope. This is not a real range.',
  foothill: 'Foothill Slope: fictional lower slopes below Highvane Peaks.',
  trail: 'Pine Switchback Trail: a fictional hiking path. This is not a real trail system.',
  overlook: 'Highvane Lookout: a fictional scenic overlook.',
  kiosk: 'Trailhead Kiosk: a fictional cabin-style trail stop, not a real agency station.',
  creek: 'Cedar Creek: a fictional creek fed by mountain headwaters.',
  falls: 'Headwaters Falls: a fictional waterfall above Cedar Creek.',
  terminal: 'Airport Terminal: a fictional passenger gate lounge. This is not a real airport or booking desk.',
  runway: 'Paved Runway: a fictional civilian strip for sample passenger planes. This is not a real airfield.',
  hangar: 'Solar Hangar: a fictional maintenance bay for sample electric and hopper planes.',
  seaplane: 'Seaplane Dock: a fictional harbor dock for the sample coastal seaplane.',
  launchpad: 'Launch Pad: a fictional civilian pad for a simulated liftoff. This is not a real launch site.',
  tower: 'Catch / Launch Tower: a stylized fictional tower with a retracting service arm. Illustrative only.',
  highbay: 'High-Bay Assembly Hangar: a fictional bay for sample vehicle stacking. No hardware blueprints.',
  refurb: 'Booster Refurbishment Bay: a fictional inspection bay after a simulated booster landing.',
  mission: 'Mission Control Hall: a simulated countdown and telemetry card. Not a live uplink.',
  satdeck: 'Satellite Integration Deck: a fictional civilian payload room linked to the satellite sketch.',
  recovery: 'Ocean Recovery Landing Pad: a fictional offshore deck for a simulated vertical booster landing.',
  viewpark: 'Launch Viewing Park: benches, a food kiosk, and a pet-friendly lawn outside the simulated safety buffer.',
  spacepad: 'Spaceport Pad: a placeable fictional pad for another simulated town. Not a real spaceport.',
  chapel: 'Church / Chapel: a fictional community church, quiet chapel, fellowship hall, or reflection garden. No real congregation, address, donation, or affiliation.',
  bank: 'Fictional Bank Branch: a simulated community bank, co-op, exchange desk, or reserve hall. Virtual credits only. No real bank, login, or account numbers.',
  atm: 'Virtual ATM Kiosk: a fictional walk-up or drive-up kiosk for simulated credits. No real cards, PINs, or cash.',
}

export type WorldDoc = {
  format: 'gantryvane-world'
  version: 1
  id: string
  name: string
  greeting: string
  biome: Biome
  cols: number
  rows: number
  tiles: TileId[][]
  updatedAt: number
}

const WORLDS_KEY = 'fl-worlds'
const ACTIVE_KEY = 'fl-world-active'
const MAX_WORLDS = 20
const MAX_IMPORT = 120_000

export function isBiome(value: unknown): value is Biome {
  return typeof value === 'string' && (BIOMES as readonly string[]).includes(value)
}

export function isTile(value: unknown): value is TileId {
  return typeof value === 'string' && (TILES as readonly string[]).includes(value)
}

export function blocked(tile: TileId): boolean {
  return tile === 'wall' || tile === 'water' || tile === 'creek' || tile === 'falls'
}

function blankTiles(cols = WORLD_COLS, rows = WORLD_ROWS): TileId[][] {
  return Array.from({ length: rows }, () => Array<TileId>(cols).fill('empty'))
}

function paint(tiles: TileId[][], cells: [number, number, TileId][]) {
  for (const [row, col, tile] of cells) {
    if (tiles[row]?.[col]) tiles[row][col] = tile
  }
}

export function biomeTiles(biome: Biome): TileId[][] {
  const tiles = blankTiles()
  if (biome === 'Energy Lab') {
    paint(tiles, [[2, 2, 'solar'], [2, 3, 'solar'], [4, 6, 'ev'], [6, 4, 'workshop'], [6, 10, 'library'], [8, 8, 'road'], [8, 9, 'road'], [3, 12, 'beacon']])
  } else if (biome === 'Solar Desert') {
    paint(tiles, [[2, 3, 'solar'], [2, 5, 'solar'], [2, 7, 'solar'], [5, 8, 'road'], [5, 9, 'road'], [7, 11, 'beacon'], [9, 4, 'ev']])
  } else if (biome === 'Forest Town') {
    paint(tiles, [[1, 1, 'trees'], [1, 2, 'trees'], [2, 1, 'trees'], [4, 5, 'workshop'], [4, 8, 'library'], [6, 6, 'road'], [6, 7, 'road'], [8, 10, 'robot'], [3, 12, 'trees']])
  } else if (biome === 'Space Station') {
    paint(tiles, [[1, 1, 'wall'], [1, 2, 'wall'], [1, 3, 'wall'], [4, 4, 'library'], [4, 8, 'beacon'], [7, 6, 'robot'], [8, 10, 'hover'], [2, 12, 'wall']])
  } else if (biome === 'Ocean Island') {
    for (let col = 0; col < WORLD_COLS; col += 1) {
      tiles[0][col] = 'water'
      tiles[WORLD_ROWS - 1][col] = 'water'
    }
    for (let row = 0; row < WORLD_ROWS; row += 1) {
      tiles[row][0] = 'water'
      tiles[row][WORLD_COLS - 1] = 'water'
    }
    paint(tiles, [[3, 4, 'trees'], [4, 7, 'workshop'], [6, 9, 'library'], [7, 5, 'road'], [5, 11, 'beacon']])
  }
  return tiles
}

export function createWorld(biome: Biome = 'Energy Lab', name = 'Sample Energy World'): WorldDoc {
  return {
    format: 'gantryvane-world',
    version: 1,
    id: uid('world'),
    name,
    greeting: 'Welcome to this local 2D world. Place landmarks, then watch GantryVane explore.',
    biome,
    cols: WORLD_COLS,
    rows: WORLD_ROWS,
    tiles: biomeTiles(biome),
    updatedAt: Date.now(),
  }
}

export function loadWorlds(): WorldDoc[] {
  return loadJson<WorldDoc[]>(WORLDS_KEY, []).filter((world) => !worldProblem(world))
}

export function saveWorlds(worlds: WorldDoc[]): void {
  saveJson(WORLDS_KEY, worlds.slice(0, MAX_WORLDS))
}

export function loadActiveWorldId(): string {
  return loadJson<string>(ACTIVE_KEY, '')
}

export function saveActiveWorldId(id: string): void {
  saveJson(ACTIVE_KEY, id)
}

export function worldProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'The world file is not valid.'
  const world = value as Record<string, unknown>
  if (world.format !== 'gantryvane-world' || world.version !== 1) return 'The world schema is not valid.'
  if (typeof world.name !== 'string' || !world.name.trim() || world.name.length > 80) return 'World name must be 1 to 80 characters.'
  if (typeof world.greeting !== 'string' || world.greeting.length > 400) return 'World greeting is too long.'
  if (!isBiome(world.biome)) return 'That biome is not allowed.'
  if (typeof world.cols !== 'number' || typeof world.rows !== 'number') return 'Grid size is missing.'
  if (!Number.isInteger(world.cols) || !Number.isInteger(world.rows)) return 'Grid size must be whole numbers.'
  if (world.cols < 8 || world.cols > 24 || world.rows < 8 || world.rows > 18) return 'Grid size is outside the allowed bounds.'
  if (!Array.isArray(world.tiles) || world.tiles.length !== world.rows) return 'Tile rows do not match the grid size.'
  for (const row of world.tiles) {
    if (!Array.isArray(row) || row.length !== world.cols || !row.every(isTile)) return 'The world contains an unknown tile or a broken row.'
  }
  return ''
}

export function parseWorldJson(raw: string): { world?: WorldDoc; error?: string } {
  if (raw.length > MAX_IMPORT) return { error: 'That world file is larger than the local size limit.' }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { error: 'That file is not valid JSON.' }
  }
  const problem = worldProblem(parsed)
  if (problem) return { error: problem }
  const world = parsed as WorldDoc
  return {
    world: {
      ...world,
      id: typeof world.id === 'string' && world.id ? world.id : uid('world'),
      name: world.name.trim(),
      greeting: world.greeting.trim(),
      updatedAt: Date.now(),
    },
  }
}

export function exportWorldJson(world: WorldDoc): string {
  return JSON.stringify({ ...world, format: 'gantryvane-world', version: 1 }, null, 2)
}

export function findPath(tiles: TileId[][], start: [number, number], goal: [number, number]): [number, number][] {
  const rows = tiles.length
  const cols = tiles[0]?.length ?? 0
  const key = (row: number, col: number) => `${row},${col}`
  const walkable = (row: number, col: number) => row >= 0 && col >= 0 && row < rows && col < cols && !blocked(tiles[row][col])
  if (!walkable(goal[0], goal[1]) || !walkable(start[0], start[1])) return []
  const queue: [number, number][] = [start]
  const prev = new Map<string, string | null>([[key(start[0], start[1]), null]])
  while (queue.length) {
    const [row, col] = queue.shift() as [number, number]
    if (row === goal[0] && col === goal[1]) break
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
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

export function firstWalkable(tiles: TileId[][]): [number, number] {
  for (let row = 0; row < tiles.length; row += 1) {
    for (let col = 0; col < (tiles[row]?.length ?? 0); col += 1) {
      if (!blocked(tiles[row][col])) return [row, col]
    }
  }
  return [1, 1]
}

export function landmarks(tiles: TileId[][]): { row: number; col: number; tile: TileId }[] {
  const found: { row: number; col: number; tile: TileId }[] = []
  tiles.forEach((row, r) => {
    row.forEach((tile, c) => {
      if (TILE_REACTIONS[tile]) found.push({ row: r, col: c, tile })
    })
  })
  return found
}

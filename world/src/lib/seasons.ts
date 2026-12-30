import { findPii } from './pii'
import type { NatureSeason } from './nature'
import type { Settlement } from './settlements'
import type { TileId } from './world'
import { isHouseTile } from './houses'
import { isBridgeTile } from './landscape'

export const SEASONS_BANNER = 'Fictional seasons and community traditions. Local simulation only. Celebrations honor kindness, food, music, nature, and heritage. No belief is required, ranked, or claimed.'
export const SEASON_IDS = ['Spring', 'Summer', 'Autumn', 'Winter'] as const
export type SeasonId = (typeof SEASON_IDS)[number]
export const DECORATIONS = ['Lanterns', 'Blossoms', 'Harvest Garlands', 'String Lights', 'Flags/Bunting'] as const
export type Decoration = (typeof DECORATIONS)[number]
export const DAYS_PER_SEASON = 30

export type CustomTradition = {
  id: string
  name: string
  season: SeasonId
  places: string
  description: string
  meal: string
  decoration: Decoration
  activity: string
  custom: boolean
}

export type Celebration = {
  id: string
  traditionId: string
  name: string
  season: SeasonId
  settlementId: string
  decoration: Decoration
  meal: string
  at: number
}

export type SeasonMemory = { at: number; text: string }

export type SeasonWorld = {
  settlements: Settlement[]
  activeSettlementId: string
  tiles: TileId[][]
  residents: { id: string; name: string; activity?: string; why?: string }[]
  households: { id: string; traditionsNote: string }[]
  restaurants: { id: string; name: string }[]
  stewardship: { water: number; food: number; harmony: number }
  airports: { settlementId: string; code: string }[]
  fleet: { id: string }[]
  trips: { id: string; citizenIds: string[]; citizenNames: string[]; from: string; to: string; planeId: string; status: 'In Transit' | 'Visiting' | 'Home'; startedAt: number; minutes: number }[]
  natureSeason?: NatureSeason
  seasonsReady?: boolean
  seasonId?: SeasonId
  seasonAutoCycle?: boolean
  seasonCyclePaused?: boolean
  seasonSpeed?: number
  seasonDay?: number
  customTraditions?: CustomTradition[]
  celebrations?: Celebration[]
  communitySpirit?: number
  seasonMemories?: SeasonMemory[]
}

export const STARTER_TRADITIONS: CustomTradition[] = [
  { id: 'bloom-planting', name: 'Bloom & Planting Day', season: 'Spring', places: 'Brightvane, Brambleford, parks and schools', description: 'Neighbors plant flower beds, tend the school garden, and share a park picnic.', meal: 'Garden herb flatbread', decoration: 'Blossoms', activity: 'Plant a school garden bed and picnic in the park', custom: false },
  { id: 'paws-playdate', name: 'Paws Spring Playdate', season: 'Spring', places: 'Brightvane dog parks', description: 'A gentle spring playdate for fictional pets and their households.', meal: 'Apple oat biscuits', decoration: 'Flags/Bunting', activity: 'Meet at the dog park for a calm playdate', custom: false },
  { id: 'starlight-market', name: 'Starlight Lantern & Market Night', season: 'Summer', places: 'Brightvane Main Street, Central Green, desert and mountain decks', description: 'Main Street lights, a summer concert, and a quiet stargazing deck.', meal: 'Summer market noodles', decoration: 'Lanterns', activity: 'Walk Main Street and listen to the summer concert', custom: false },
  { id: 'harvest-bridge', name: 'Harvest Table & Bridge Lights', season: 'Autumn', places: 'Brambleford orchards, Brightvane bridges, schools', description: 'Orchard shares, warm restaurant specials, a school craft fair, and a bridge lantern walk.', meal: 'Harvest squash stew', decoration: 'Harvest Garlands', activity: 'Share orchard crates and walk the bridge lanterns', custom: false },
  { id: 'winter-hearth', name: 'Winter Hearth & Kindness Market', season: 'Winter', places: 'Brightvane, Quarryfen, developing towns', description: 'Hot cocoa, bakery specials, neighborhood string lights, and a virtual-credit supply share.', meal: 'Cocoa and hearth bread', decoration: 'String Lights', activity: 'Share cocoa and a virtual kindness parcel', custom: false },
]

const NATURE_FOR: Record<SeasonId, NatureSeason> = {
  Spring: 'Spring Blooms',
  Summer: 'Summer Lush',
  Autumn: 'Autumn Gold',
  Winter: 'Winter Crisp',
}

export function natureSeasonFor(season: SeasonId): NatureSeason {
  return NATURE_FOR[season]
}

export function seasonFromNature(season: NatureSeason | undefined): SeasonId {
  if (season === 'Spring Blooms') return 'Spring'
  if (season === 'Autumn Gold') return 'Autumn'
  if (season === 'Winter Crisp') return 'Winter'
  return 'Summer'
}

export function seasonNight(season: SeasonId | undefined, hour: number): boolean {
  if (season === 'Summer') return hour >= 21 || hour < 5
  if (season === 'Winter') return hour >= 17 || hour < 7
  return hour >= 19 || hour < 6
}

function tropical(settlement: Pick<Settlement, 'biome' | 'country' | 'id'> | undefined): boolean {
  if (!settlement) return false
  return settlement.biome === 'Coastal' || settlement.country === 'Tamarind Republic' || settlement.id === 'spindlebay'
}

function desert(settlement: Pick<Settlement, 'biome' | 'country'> | undefined): boolean {
  if (!settlement) return false
  return settlement.biome === 'High-Desert Solar' || settlement.biome === 'Desert Oasis' || settlement.country === 'Sunder Steppe'
}

export function biomeWeather(settlement: Pick<Settlement, 'biome' | 'country' | 'id' | 'name'> | undefined, season: SeasonId): string {
  if (tropical(settlement)) return season === 'Summer' || season === 'Winter' ? 'Sunny Dry' : 'Lush Wet/Breezy'
  if (desert(settlement)) {
    if (season === 'Spring') return 'Spring Superbloom'
    if (season === 'Summer') return 'High-Sun Summer'
    if (season === 'Autumn') return 'Mild Autumn'
    return 'Crisp Starlight Winter'
  }
  if (season === 'Spring') return 'Fresh breeze and blossoms'
  if (season === 'Summer') return 'Long daylight and warm evenings'
  if (season === 'Autumn') return 'Cool harvest air'
  return 'Soft snow and early dusk'
}

export function globalThemeCards(settlement: Pick<Settlement, 'name' | 'biome' | 'country' | 'continent' | 'id'>): { season: SeasonId; title: string; note: string }[] {
  const place = settlement.name
  if (settlement.id === 'southglass-outpost') {
    return [
      { season: 'Winter', title: 'Alpine winter solstice lights', note: `${place} keeps warm pod lights and a quiet greenhouse supper. Fictional gathering only.` },
      { season: 'Summer', title: 'Long-day science walk', note: `${place} shares a sample climate walk and a shared meal. No real station authority.` },
    ]
  }
  if (tropical(settlement) || settlement.country === 'Mirella Delta') {
    return [
      { season: 'Spring', title: 'Spring blossom walk', note: `${place} neighbors walk shaded lanes and share fruit. Optional and respectful.` },
      { season: 'Autumn', title: 'Monsoon-end market', note: `${place} reopens the fictional market after the wet season with music and shared food.` },
    ]
  }
  if (desert(settlement)) {
    return [
      { season: 'Spring', title: 'Desert superbloom picnic', note: `${place} celebrates spring wildflowers with water-wise shade and a shared table.` },
      { season: 'Winter', title: 'Crisp starlight gathering', note: `${place} meets under a clear fictional night sky with lanterns and warm drinks.` },
    ]
  }
  if (settlement.biome === 'Mountain') {
    return [
      { season: 'Winter', title: 'Alpine winter solstice lights', note: `${place} hangs warm lights along the trail lodge and shares soup.` },
      { season: 'Autumn', title: 'Harvest feast', note: `${place} shares terrace harvest food and a thank-you song.` },
    ]
  }
  return [
    { season: 'Spring', title: 'Spring blossom walk', note: `${place} plants a community bed and walks the park.` },
    { season: 'Summer', title: 'Lantern night', note: `${place} lights a fictional market evening with music.` },
    { season: 'Autumn', title: 'Harvest feast', note: `${place} shares a harvest table and a craft afternoon.` },
    { season: 'Winter', title: 'Kindness lights', note: `${place} hangs neighborhood lights and shares warm food.` },
  ]
}

export function allTraditions(world: SeasonWorld): CustomTradition[] {
  const custom = Array.isArray(world.customTraditions) ? world.customTraditions : []
  return [...STARTER_TRADITIONS, ...custom.filter((item) => item.custom)]
}

export function activeCelebration(world: SeasonWorld, settlementId = world.activeSettlementId): Celebration | undefined {
  return (world.celebrations ?? []).find((item) => item.settlementId === settlementId && item.season === (world.seasonId ?? 'Summer'))
}

export function restaurantSpecial(world: SeasonWorld): string {
  const celebration = activeCelebration(world)
  if (!celebration) return ''
  return `${celebration.name} special: ${celebration.meal} · virtual credits only`
}

function cleanText(value: string, max: number): string {
  return value.trim().slice(0, max)
}

export function traditionProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A tradition is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || !item.id || item.id.length > 48) return 'A tradition id is not valid.'
  if (typeof item.name !== 'string' || !item.name.trim() || item.name.length > 60) return 'A tradition name is not valid.'
  if (!SEASON_IDS.includes(item.season as SeasonId)) return 'A tradition season is not valid.'
  if (typeof item.places !== 'string' || item.places.length > 120) return 'A tradition place list is not valid.'
  if (typeof item.description !== 'string' || item.description.length > 240) return 'A tradition description is not valid.'
  if (typeof item.meal !== 'string' || item.meal.length > 80) return 'A tradition meal is not valid.'
  if (!DECORATIONS.includes(item.decoration as Decoration)) return 'A tradition decoration is not valid.'
  if (typeof item.activity !== 'string' || item.activity.length > 120) return 'A tradition activity is not valid.'
  if (item.custom !== undefined && typeof item.custom !== 'boolean') return 'A tradition custom flag is not valid.'
  if (findPii(`${item.name} ${item.places} ${item.description} ${item.meal} ${item.activity}`).length) return 'Traditions cannot include personal contact data.'
  return ''
}

export function celebrationProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A celebration is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || !item.id || item.id.length > 48) return 'A celebration id is not valid.'
  if (typeof item.name !== 'string' || !item.name.trim() || item.name.length > 60) return 'A celebration name is not valid.'
  if (!SEASON_IDS.includes(item.season as SeasonId)) return 'A celebration season is not valid.'
  if (typeof item.settlementId !== 'string' || item.settlementId.length > 48) return 'A celebration settlement is not valid.'
  if (!DECORATIONS.includes(item.decoration as Decoration)) return 'A celebration decoration is not valid.'
  return ''
}

export function ensureSeasons<T extends SeasonWorld>(world: T): T {
  const seasonId = world.seasonsReady === true && SEASON_IDS.includes(world.seasonId as SeasonId) ? world.seasonId as SeasonId : seasonFromNature(world.natureSeason)
  const day = world.seasonsReady === true && typeof world.seasonDay === 'number' && world.seasonDay >= 0 && world.seasonDay <= 119 ? Math.floor(world.seasonDay) : SEASON_IDS.indexOf(seasonId) * DAYS_PER_SEASON
  const speed = typeof world.seasonSpeed === 'number' && world.seasonSpeed >= 0.5 && world.seasonSpeed <= 4 ? world.seasonSpeed : 1
  const traditions = Array.isArray(world.customTraditions) ? world.customTraditions.filter((item) => !traditionProblem(item)).slice(0, 40) : []
  const celebrations = Array.isArray(world.celebrations) ? world.celebrations.filter((item) => !celebrationProblem(item)).slice(0, 20) : []
  const memories = Array.isArray(world.seasonMemories) ? world.seasonMemories.filter((item) => item && typeof item.text === 'string').slice(0, 30) : []
  return {
    ...world,
    seasonsReady: true,
    seasonId,
    natureSeason: natureSeasonFor(seasonId),
    seasonAutoCycle: world.seasonAutoCycle === true,
    seasonCyclePaused: world.seasonCyclePaused === true,
    seasonSpeed: speed,
    seasonDay: day,
    customTraditions: traditions,
    celebrations,
    communitySpirit: typeof world.communitySpirit === 'number' ? Math.max(0, Math.min(100, world.communitySpirit)) : 64,
    seasonMemories: memories,
  }
}

export function setSeason<T extends SeasonWorld>(world: T, seasonId: SeasonId): T {
  const ready = ensureSeasons(world)
  return {
    ...ready,
    seasonId,
    natureSeason: natureSeasonFor(seasonId),
    seasonDay: SEASON_IDS.indexOf(seasonId) * DAYS_PER_SEASON,
  }
}

export function advanceSeasonDay<T extends SeasonWorld>(world: T): T {
  const ready = ensureSeasons(world)
  const day = ((ready.seasonDay ?? 0) + 1) % (DAYS_PER_SEASON * 4)
  const seasonId = SEASON_IDS[Math.floor(day / DAYS_PER_SEASON)]
  return { ...ready, seasonDay: day, seasonId, natureSeason: natureSeasonFor(seasonId) }
}

export function addCustomTradition<T extends SeasonWorld>(world: T, input: Omit<CustomTradition, 'id' | 'custom'>): { world?: T; error?: string } {
  const draft: CustomTradition = {
    id: `trad-${Date.now().toString(36)}`,
    name: cleanText(input.name, 60),
    season: input.season,
    places: cleanText(input.places, 120),
    description: cleanText(input.description, 240),
    meal: cleanText(input.meal, 80),
    decoration: input.decoration,
    activity: cleanText(input.activity, 120),
    custom: true,
  }
  const problem = traditionProblem(draft)
  if (problem) return { error: problem }
  const ready = ensureSeasons(world)
  if ((ready.customTraditions ?? []).length >= 40) return { error: 'The custom tradition list is full.' }
  return { world: { ...ready, customTraditions: [...(ready.customTraditions ?? []), draft] } }
}

export function celebrateTradition<T extends SeasonWorld>(world: T, traditionId: string): { world?: T; error?: string; note?: string } {
  const ready = ensureSeasons(world)
  const tradition = allTraditions(ready).find((item) => item.id === traditionId)
  if (!tradition) return { error: 'Choose a fictional tradition to celebrate.' }
  const seasonId = ready.seasonId ?? 'Summer'
  if (tradition.season !== seasonId) return { error: `Switch the season to ${tradition.season} before celebrating ${tradition.name}.` }
  const settlement = ready.settlements.find((item) => item.id === ready.activeSettlementId)
  const celebration: Celebration = {
    id: `cele-${Date.now().toString(36)}`,
    traditionId: tradition.id,
    name: tradition.name,
    season: tradition.season,
    settlementId: ready.activeSettlementId,
    decoration: tradition.decoration,
    meal: tradition.meal,
    at: Date.now(),
  }
  const residents = ready.residents.map((resident, index) => index < 6 ? {
    ...resident,
    activity: `Gathering for ${tradition.name}`.slice(0, 80),
    why: `Why: ${resident.name} joined a fictional community celebration.`.slice(0, 180),
  } : resident)
  const households = ready.households.map((house, index) => index === 0 ? {
    ...house,
    traditionsNote: `${house.traditionsNote} Memory: ${tradition.name} with ${tradition.meal}.`.slice(0, 240),
  } : house)
  let trips = ready.trips
  const guestTown = ready.settlements.find((item) => item.id !== ready.activeSettlementId && ready.airports.some((airport) => airport.settlementId === item.id))
  const homeAir = ready.airports.find((airport) => airport.settlementId === ready.activeSettlementId)
  const guest = guestTown?.residents[0]
  if (guestTown && homeAir && guest && trips.length < 40 && ready.fleet[0]) {
    trips = [...trips, {
      id: `fest-${celebration.id}`,
      citizenIds: [guest.id],
      citizenNames: [guest.name],
      from: guestTown.id,
      to: ready.activeSettlementId,
      planeId: ready.fleet[0].id,
      status: 'In Transit',
      startedAt: Date.now(),
      minutes: 8,
    }]
  }
  const note = `Celebrated fictional ${tradition.name} in ${settlement?.name ?? 'town'}. ${tradition.activity}. Restaurant special: ${tradition.meal}. Virtual credits only.`
  return {
    world: {
      ...ready,
      celebrations: [celebration, ...(ready.celebrations ?? []).filter((item) => item.settlementId !== ready.activeSettlementId)].slice(0, 20),
      residents,
      households,
      trips,
      communitySpirit: Math.min(100, (ready.communitySpirit ?? 64) + 6),
      stewardship: { ...ready.stewardship, harmony: Math.min(100, ready.stewardship.harmony + 3), food: Math.min(100, ready.stewardship.food + 1) },
      seasonMemories: [{ at: Date.now(), text: note.slice(0, 180) }, ...(ready.seasonMemories ?? [])].slice(0, 30),
    },
    note,
  }
}

export function drawSeasons(
  ctx: CanvasRenderingContext2D,
  world: SeasonWorld,
  cell: number,
  time: number,
  animate: boolean,
  hour: number,
): void {
  const season = world.seasonId ?? seasonFromNature(world.natureSeason)
  const settlement = world.settlements.find((item) => item.id === world.activeSettlementId)
  const celebration = activeCelebration(world)
  const width = ctx.canvas.width
  const mobile = width < 520
  const flakes = mobile ? 18 : 36

  if (season === 'Summer' && hour >= 17 && hour < 21) {
    ctx.fillStyle = 'rgba(240, 140, 70, 0.12)'
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  }
  if (season === 'Spring') {
    ctx.fillStyle = 'rgba(180, 220, 255, 0.06)'
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  }
  if (season === 'Winter') {
    ctx.fillStyle = 'rgba(210, 226, 240, 0.10)'
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  }

  world.tiles.forEach((row, r) => row.forEach((tile, c) => {
    const x = c * cell
    const y = r * cell
    if (season === 'Winter' && (isHouseTile(tile) || tile === 'hall' || tile === 'school' || tile === 'restaurant' || tile === 'market')) {
      ctx.fillStyle = 'rgba(244, 248, 252, 0.78)'
      ctx.fillRect(x + 3, y + 2, cell - 6, Math.max(3, cell * 0.16))
    }
    if (season === 'Winter' && (tile === 'mountain' || tile === 'foothill')) {
      ctx.fillStyle = 'rgba(244, 248, 252, 0.7)'
      ctx.beginPath()
      ctx.moveTo(x + cell * 0.28, y + cell * (tile === 'mountain' ? 0.42 : 0.55))
      ctx.lineTo(x + cell / 2, y + 3)
      ctx.lineTo(x + cell * 0.72, y + cell * (tile === 'mountain' ? 0.42 : 0.55))
      ctx.fill()
    }
    if (season === 'Winter' && (tile === 'water' || tile === 'creek')) {
      ctx.fillStyle = 'rgba(190, 220, 240, 0.35)'
      ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4)
    }
    if ((season === 'Winter' || celebration?.decoration === 'String Lights') && (tile === 'avenue' || tile === 'street' || tile === 'hall' || isBridgeTile(tile))) {
      const twinkle = animate ? (Math.sin(time / 280 + r + c) > 0 ? 1 : 0.45) : 0.8
      ctx.fillStyle = `rgba(255, 214, 120, ${0.55 * twinkle})`
      for (let light = 0; light < 3; light += 1) {
        ctx.beginPath()
        ctx.arc(x + 6 + light * (cell / 3), y + cell * 0.22, Math.max(1.4, cell * 0.06), 0, Math.PI * 2)
        ctx.fill()
      }
    }
    if (season === 'Autumn' && (settlement?.id === 'brambleford' || settlement?.biome === 'River') && (tile === 'orchard' || tile === 'park' || tile === 'garden')) {
      ctx.fillStyle = '#e08a2c'
      ctx.beginPath()
      ctx.arc(x + cell * 0.3, y + cell * 0.7, Math.max(2, cell * 0.1), 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#c46a28'
      ctx.fillRect(x + cell * 0.55, y + cell * 0.62, cell * 0.22, cell * 0.16)
    }
    if (celebration && (tile === 'avenue' || tile === 'park' || tile === 'school' || isHouseTile(tile) || isBridgeTile(tile))) {
      ctx.fillStyle = celebration.decoration === 'Blossoms' ? '#f4c2d7' : celebration.decoration === 'Harvest Garlands' ? '#d08a32' : celebration.decoration === 'Flags/Bunting' ? '#7aa2ff' : '#f0d48a'
      ctx.fillRect(x + cell * 0.15, y + 2, cell * 0.7, Math.max(2, cell * 0.08))
    }
  }))

  if (!animate) return
  for (let index = 0; index < flakes; index += 1) {
    const px = ((index * 47 + time / (season === 'Winter' ? 28 : 18)) % (world.tiles[0]?.length ?? 16)) * cell
    const py = ((index * 31 + time / (season === 'Autumn' ? 22 : 16)) % (world.tiles.length || 12)) * cell
    if (season === 'Spring') {
      ctx.fillStyle = index % 3 === 0 ? 'rgba(244,194,215,0.85)' : 'rgba(190, 220, 255, 0.45)'
      ctx.beginPath()
      ctx.ellipse(px, py, 2.2, 1.2, index, 0, Math.PI * 2)
      ctx.fill()
    } else if (season === 'Autumn') {
      ctx.fillStyle = index % 2 ? '#d08a32' : '#b55232'
      ctx.fillRect(px, py, 3, 2)
    } else if (season === 'Winter') {
      ctx.fillStyle = 'rgba(244,248,252,0.9)'
      ctx.beginPath()
      ctx.arc(px, py, 1.5, 0, Math.PI * 2)
      ctx.fill()
    } else if (season === 'Summer' && hour >= 18 && hour < 23) {
      ctx.fillStyle = `rgba(240, 230, 120, ${0.35 + (Math.sin(time / 200 + index) + 1) * 0.25})`
      ctx.beginPath()
      ctx.arc(px, py, 1.6, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  if (season === 'Spring' && desert(settlement)) {
    ctx.fillStyle = 'rgba(226, 122, 168, 0.55)'
    for (let index = 0; index < (mobile ? 8 : 14); index += 1) {
      const px = ((index * 53) % 16) * cell + cell * 0.4
      const py = ((index * 29) % 12) * cell + cell * 0.5
      ctx.beginPath()
      ctx.arc(px, py, 2, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

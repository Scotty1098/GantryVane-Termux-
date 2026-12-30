import type { SkillLevel } from './careers'
import { isHouseTile } from './houses'
import type { Settlement } from './settlements'
import { WORLD_COLS, WORLD_ROWS, type TileId } from './world'

export const NATURE_BANNER = 'Fictional grass, flowers, and trees. Local landscape simulation only. Not a real park plan, nursery, or land survey.'
export const NATURE_SEASONS = ['Spring Blooms', 'Summer Lush', 'Autumn Gold', 'Winter Crisp'] as const
export type NatureSeason = (typeof NATURE_SEASONS)[number]
export const LANDSCAPE_BRUSHES = ['Grass', 'Meadow', 'Wildflowers', 'Flower Bed', 'Oak/Maple', 'Pine', 'Fruit Tree', 'Palm', 'Willow', 'Erase'] as const
export type LandscapeBrush = (typeof LANDSCAPE_BRUSHES)[number]
export const GRASS_KINDS = ['lawn', 'turf', 'meadow', 'valley', 'dune', 'alpine', 'savanna', 'delta', 'oasis'] as const
export type GrassKind = (typeof GRASS_KINDS)[number]
export const FLOWER_KINDS = ['wildflower', 'bed', 'blossom', 'tropical', 'marigold', 'lupine', 'planter'] as const
export type FlowerKind = (typeof FLOWER_KINDS)[number]
export const TREE_KINDS = ['oak', 'maple', 'pine', 'fruit', 'palm', 'willow', 'acacia', 'bamboo'] as const
export type TreeKind = (typeof TREE_KINDS)[number]

export type NaturePlot = {
  id: string
  settlementId: string
  row: number
  col: number
  grass?: GrassKind
  flower?: FlowerKind
  tree?: TreeKind
  mowed?: boolean
}

export type NatureWorld = {
  settlements: Settlement[]
  activeSettlementId: string
  tiles: TileId[][]
  parks: Settlement['parks']
  residents: Settlement['residents']
  stewardship: { water: number; food: number; harmony: number }
  careerOpenings?: { settlementId: string; title: string; status: string; skill: SkillLevel }[]
  natureReady?: boolean
  natureSeason?: NatureSeason
  naturePlots?: NaturePlot[]
  desertPlots?: { settlementId: string; row: number; col: number; ground?: string }[]
}

const GREEN_TILES: TileId[] = ['empty', 'park', 'dogpark', 'garden', 'orchard', 'trees', 'school', 'foothill', 'trail', 'viewpark', 'pavilion']
const MAX_PLOTS = 8000

function plotId(settlementId: string, row: number, col: number): string {
  return `nature-${settlementId}-${row}-${col}`
}

function nearTile(tiles: TileId[][], row: number, col: number, wanted: TileId[]): boolean {
  for (let r = row - 1; r <= row + 1; r += 1) {
    for (let c = col - 1; c <= col + 1; c += 1) {
      if (r === row && c === col) continue
      if (wanted.includes(tiles[r]?.[c])) return true
    }
  }
  return false
}

export function groundcoverFor(settlement: Settlement): GrassKind {
  if (settlement.id === 'savanna-loom' || settlement.country === 'Kora Plateau') return 'savanna'
  if (settlement.country === 'Mirella Delta') return 'delta'
  if (settlement.biome === 'Desert Oasis' || settlement.country === 'Sunder Steppe' || settlement.id === 'cedarwind-oasis' || settlement.id === 'quarryfen') return 'oasis'
  if (settlement.biome === 'Coastal' || settlement.country === 'Tamarind Republic') return 'dune'
  if (settlement.biome === 'Mountain' || settlement.id === 'cresthollow') return 'alpine'
  return 'valley'
}

function bloomFor(settlement: Settlement): FlowerKind {
  if (settlement.biome === 'Coastal' || settlement.country === 'Tamarind Republic' || settlement.country === 'Mirella Delta') return 'tropical'
  if (settlement.biome === 'High-Desert Solar' || settlement.country === 'Sunder Steppe' || settlement.country === 'Kora Plateau') return 'marigold'
  if (settlement.biome === 'Mountain') return 'lupine'
  if (settlement.id === 'bamboo-terrace' || settlement.biome === 'River') return 'blossom'
  return 'wildflower'
}

function treeFor(settlement: Settlement, tile: TileId, tiles: TileId[][], row: number, col: number): TreeKind | undefined {
  if (nearTile(tiles, row, col, ['water', 'creek', 'falls', 'footbridge', 'bridge'])) return 'willow'
  if (tile === 'orchard' || settlement.id === 'brambleford' || settlement.biome === 'River' && settlement.id !== 'bamboo-terrace') return tile === 'orchard' || settlement.id === 'brambleford' ? 'fruit' : undefined
  if (settlement.id === 'bamboo-terrace') return 'bamboo'
  if (settlement.biome === 'Coastal' || settlement.country === 'Tamarind Republic' || settlement.id === 'reefglass-bend') return 'palm'
  if (settlement.id === 'savanna-loom' || settlement.country === 'Kora Plateau') return 'acacia'
  if (settlement.biome === 'Mountain' || tile === 'foothill' || tile === 'trail' || settlement.id === 'cresthollow') return 'pine'
  if (tile === 'trees' || tile === 'park' || tile === 'dogpark' || tile === 'school') return (row + col) % 2 === 0 ? 'oak' : 'maple'
  return undefined
}

function upsert(plots: NaturePlot[], settlementId: string, row: number, col: number, patch: Partial<NaturePlot>): NaturePlot[] {
  const id = plotId(settlementId, row, col)
  const current = plots.find((item) => item.id === id)
  if (!current) return [...plots, { id, settlementId, row, col, ...patch }]
  return plots.map((item) => item.id === id ? { ...item, ...patch } : item)
}

function seedSettlement(plots: NaturePlot[], settlement: Settlement): NaturePlot[] {
  let next = plots
  const cover = groundcoverFor(settlement)
  const bloom = bloomFor(settlement)
  const tiles = settlement.tiles
  for (let row = 0; row < WORLD_ROWS; row += 1) {
    for (let col = 0; col < WORLD_COLS; col += 1) {
      const tile = tiles[row]?.[col]
      if (!tile || !GREEN_TILES.includes(tile)) continue
      let grass: GrassKind = cover
      if (tile === 'empty' && nearTile(tiles, row, col, ['cottage', 'duplex', 'apartment', 'ecohome', 'courtyard', 'workshop'])) grass = 'lawn'
      if (tile === 'park' || tile === 'dogpark' || tile === 'school' || tile === 'viewpark') grass = 'turf'
      if (tile === 'empty' && nearTile(tiles, row, col, ['creek', 'foothill', 'highway', 'falls'])) grass = 'meadow'
      if (tile === 'foothill' || tile === 'trail') grass = settlement.biome === 'Mountain' ? 'alpine' : 'meadow'
      const patch: Partial<NaturePlot> = { grass }
      if ((tile === 'park' || tile === 'garden' || tile === 'school' || tile === 'pavilion') && (row + col) % 2 === 0) patch.flower = tile === 'park' || tile === 'school' ? 'bed' : bloom
      if (tile === 'empty' && (row * 3 + col) % 7 === 0) patch.flower = bloom
      if (nearTile(tiles, row, col, ['restaurant', 'avenue', 'market']) && tile === 'empty' && (row + col) % 3 === 0) patch.flower = 'planter'
      const tree = treeFor(settlement, tile, tiles, row, col)
      if (tree && (tile !== 'empty' || (row + col) % 3 === 0)) patch.tree = tree
      if (tile === 'orchard') patch.tree = settlement.id === 'brambleford' || settlement.biome !== 'Coastal' ? 'fruit' : 'palm'
      next = upsert(next, settlement.id, row, col, patch)
      if (next.length >= MAX_PLOTS) return next
    }
  }
  return next
}

export function ensureNature<T extends NatureWorld>(world: T): T {
  let plots = Array.isArray(world.naturePlots) ? world.naturePlots.filter((item) => item && typeof item.id === 'string') : []
  const season = NATURE_SEASONS.includes(world.natureSeason as NatureSeason) ? world.natureSeason as NatureSeason : 'Summer Lush'
  if (world.natureReady !== true) {
    plots = []
    for (const settlement of world.settlements) plots = seedSettlement(plots, settlement)
  } else {
    for (const settlement of world.settlements) {
      if (plots.some((item) => item.settlementId === settlement.id)) continue
      plots = seedSettlement(plots, settlement)
    }
  }
  return { ...world, naturePlots: plots.slice(0, MAX_PLOTS), natureSeason: season, natureReady: true }
}

export function natureProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A landscape plot is not valid.'
  const plot = value as Record<string, unknown>
  if (typeof plot.id !== 'string' || !plot.id || plot.id.length > 80) return 'A landscape plot id is not valid.'
  if (typeof plot.settlementId !== 'string' || !plot.settlementId || plot.settlementId.length > 48) return 'A landscape settlement is not valid.'
  if (typeof plot.row !== 'number' || plot.row < 0 || plot.row >= WORLD_ROWS) return 'A landscape row is not valid.'
  if (typeof plot.col !== 'number' || plot.col < 0 || plot.col >= WORLD_COLS) return 'A landscape column is not valid.'
  if (plot.grass !== undefined && !GRASS_KINDS.includes(plot.grass as GrassKind)) return 'A grass type is not valid.'
  if (plot.flower !== undefined && !FLOWER_KINDS.includes(plot.flower as FlowerKind)) return 'A flower type is not valid.'
  if (plot.tree !== undefined && !TREE_KINDS.includes(plot.tree as TreeKind)) return 'A tree type is not valid.'
  if (plot.mowed !== undefined && typeof plot.mowed !== 'boolean') return 'A lawn mowing flag is not valid.'
  return ''
}

export function plotsFor(world: NatureWorld, settlementId: string): NaturePlot[] {
  return (world.naturePlots ?? []).filter((plot) => plot.settlementId === settlementId)
}

export function canopyScore(world: NatureWorld, settlementId: string): number {
  const trees = plotsFor(world, settlementId).filter((plot) => plot.tree).length
  const flowers = plotsFor(world, settlementId).filter((plot) => plot.flower).length
  return Math.min(100, trees * 4 + flowers * 2)
}

export function paintNature<T extends NatureWorld>(world: T, row: number, col: number, brush: LandscapeBrush): { world?: T; error?: string; note?: string } {
  if (!LANDSCAPE_BRUSHES.includes(brush)) return { error: 'Choose a fictional landscape brush.' }
  if (row < 0 || col < 0 || row >= WORLD_ROWS || col >= WORLD_COLS) return { error: 'Choose a map cell.' }
  const settlement = world.settlements.find((item) => item.id === world.activeSettlementId)
  if (!settlement) return { error: 'Choose a fictional settlement.' }
  const plots = [...(world.naturePlots ?? [])]
  const id = plotId(settlement.id, row, col)
  if (brush === 'Erase') {
    return { world: { ...world, naturePlots: plots.filter((item) => item.id !== id) }, note: `Erased fictional landscape paint at map cell ${row + 1}-${col + 1}.` }
  }
  if (!plots.some((item) => item.id === id) && plots.length >= MAX_PLOTS) return { error: 'The fictional world already has the maximum landscape plots.' }
  const cover = groundcoverFor(settlement)
  const patch: Partial<NaturePlot> = {}
  if (brush === 'Grass') patch.grass = nearTile(world.tiles, row, col, ['cottage', 'duplex', 'apartment', 'ecohome', 'courtyard']) ? 'lawn' : cover
  if (brush === 'Meadow') patch.grass = 'meadow'
  if (brush === 'Wildflowers') { patch.grass = patch.grass ?? 'meadow'; patch.flower = bloomFor(settlement) }
  if (brush === 'Flower Bed') { patch.grass = 'lawn'; patch.flower = 'bed' }
  if (brush === 'Oak/Maple') patch.tree = (row + col) % 2 === 0 ? 'oak' : 'maple'
  if (brush === 'Pine') patch.tree = 'pine'
  if (brush === 'Fruit Tree') patch.tree = 'fruit'
  if (brush === 'Palm') patch.tree = 'palm'
  if (brush === 'Willow') patch.tree = 'willow'
  const nextPlots = upsert(plots, settlement.id, row, col, patch)
  const trees = nextPlots.filter((item) => item.settlementId === settlement.id && item.tree).length
  const settlements = world.settlements.map((item) => item.id === settlement.id ? { ...item, livability: Math.min(100, (item.livability ?? 60) + (patch.tree ? 1 : 0)) } : item)
  return { world: { ...world, naturePlots: nextPlots, settlements }, note: `Painted fictional ${brush} at map cell ${row + 1}-${col + 1}. Green canopy ${Math.min(100, trees * 4)}.` }
}

function bumpGardenJobs<T extends NatureWorld>(world: T): T {
  if (!world.careerOpenings) return world
  return {
    ...world,
    careerOpenings: world.careerOpenings.map((job) => job.settlementId === world.activeSettlementId && (job.title === 'Botanical Gardener' || job.title === 'Park Grounds Crew' || job.title === 'Orchard Grower') && job.status === 'filled'
      ? { ...job, skill: job.skill === 'Lead' ? 'Lead' : job.skill === 'Experienced' ? 'Lead' : 'Experienced' }
      : job),
  }
}

export function mowLawns<T extends NatureWorld>(world: T): { world: T; note: string } {
  const naturePlots = (world.naturePlots ?? []).map((plot) => plot.settlementId === world.activeSettlementId && (plot.grass === 'lawn' || plot.grass === 'turf') ? { ...plot, mowed: true } : plot)
  return { world: { ...world, naturePlots }, note: 'Mowed and tended fictional lawns and school turf. Visual detail only.' }
}

export function plantFlowerBed<T extends NatureWorld>(world: T): { world?: T; error?: string; note?: string } {
  const settlement = world.settlements.find((item) => item.id === world.activeSettlementId)
  if (!settlement) return { error: 'Choose a fictional settlement.' }
  for (let row = 0; row < WORLD_ROWS; row += 1) {
    for (let col = 0; col < WORLD_COLS; col += 1) {
      const tile = world.tiles[row]?.[col]
      if (tile !== 'park' && tile !== 'garden' && tile !== 'school' && tile !== 'empty') continue
      const existing = (world.naturePlots ?? []).find((plot) => plot.settlementId === settlement.id && plot.row === row && plot.col === col)
      if (existing?.flower === 'bed') continue
      const painted = paintNature(world, row, col, 'Flower Bed')
      if (!painted.world) return painted
      return { world: bumpGardenJobs(painted.world), note: `Planted a fictional flower bed in ${settlement.name}. Parks and gardener jobs stay in the local simulation.` }
    }
  }
  return { error: 'No open fictional park, garden, school, or lawn cell is free for a flower bed.' }
}

export function communityBloomDay<T extends NatureWorld>(world: T): { world: T; note: string } {
  let plots = [...(world.naturePlots ?? [])]
  const settlement = world.settlements.find((item) => item.id === world.activeSettlementId)
  if (settlement) {
    for (const plot of plotsFor(world, settlement.id)) {
      if (plot.grass === 'meadow' || plot.grass === 'alpine' || plot.grass === 'valley') plots = upsert(plots, settlement.id, plot.row, plot.col, { flower: plot.flower ?? bloomFor(settlement) })
    }
  }
  const residents = world.residents.map((resident) => ({ ...resident, why: 'Why: Community Bloom Day brightened the fictional gardens.' }))
  const settlements = world.settlements.map((item) => item.id === world.activeSettlementId ? { ...item, residents } : item)
  return {
    world: bumpGardenJobs({ ...world, naturePlots: plots.slice(0, MAX_PLOTS), residents, settlements, stewardship: { ...world.stewardship, harmony: Math.min(100, world.stewardship.harmony + 2) } }),
    note: `Community Bloom Day in fictional ${settlement?.name ?? 'settlement'}. Citizen mood notes updated. Parks and gardener jobs stay simulated.`,
  }
}

export function harvestOrchardTrees<T extends NatureWorld>(world: T): { world?: T; error?: string; note?: string } {
  const fruit = plotsFor(world, world.activeSettlementId).filter((plot) => plot.tree === 'fruit').length
  if (!fruit) return { error: 'Plant a fictional fruit tree before harvesting the orchard.' }
  return {
    world: bumpGardenJobs({ ...world, stewardship: { ...world.stewardship, food: Math.min(100, world.stewardship.food + Math.min(6, fruit)) } }),
    note: `Harvested ${fruit} fictional fruit trees. Food and Water rose with the sample orchard. Virtual harvest only.`,
  }
}

export function natureLivabilityBonus(world: NatureWorld, settlementId: string, row0: number, col0: number, row1: number, col1: number): number {
  return plotsFor(world, settlementId).filter((plot) => plot.tree && plot.row >= row0 && plot.row <= row1 && plot.col >= col0 && plot.col <= col1).length
}

function seasonGrass(season: NatureSeason, kind: GrassKind, night: boolean): string {
  const base: Record<GrassKind, string> = {
    lawn: '#3f9a52', turf: '#348a48', meadow: '#4f9a45', valley: '#2f8f4a', dune: '#7d9a55', alpine: '#6f9a62', savanna: '#b0a24a', delta: '#3d7a58', oasis: '#8a9a58',
  }
  let color = base[kind]
  if (season === 'Spring Blooms') color = kind === 'savanna' || kind === 'oasis' ? '#c2b45a' : '#4caf62'
  if (season === 'Autumn Gold') color = kind === 'dune' || kind === 'oasis' ? '#c4a15a' : '#8a9a3e'
  if (season === 'Winter Crisp') color = '#6d8a78'
  if (night) return shade(color, -28)
  return color
}

function shade(hex: string, amount: number): string {
  const value = hex.replace('#', '')
  const next = [0, 2, 4].map((index) => Math.max(0, Math.min(255, parseInt(value.slice(index, index + 2), 16) + amount)))
  return `#${next.map((item) => item.toString(16).padStart(2, '0')).join('')}`
}

function flowerColor(kind: FlowerKind, season: NatureSeason): string {
  if (season === 'Winter Crisp') return '#d7e6ff'
  if (kind === 'bed') return season === 'Autumn Gold' ? '#e0a15a' : '#e27aa8'
  if (kind === 'blossom') return '#f4c2d7'
  if (kind === 'tropical') return '#f0b429'
  if (kind === 'marigold') return '#e0a15a'
  if (kind === 'lupine') return '#7aa2ff'
  if (kind === 'planter') return '#d7a6ff'
  return season === 'Spring Blooms' ? '#f0e0a0' : '#e7f0a0'
}

function canopyColor(kind: TreeKind, season: NatureSeason, night: boolean): string {
  let color = kind === 'pine' ? '#1f6b45' : kind === 'palm' ? '#2f8f55' : kind === 'willow' ? '#6f9a62' : kind === 'fruit' ? '#3f9a52' : kind === 'acacia' ? '#8a9a3e' : kind === 'bamboo' ? '#5fbf7a' : kind === 'maple' ? '#3f8f48' : '#2f7a40'
  if (season === 'Autumn Gold' && (kind === 'oak' || kind === 'maple' || kind === 'fruit')) color = kind === 'maple' ? '#d07a32' : '#c4923a'
  if (season === 'Spring Blooms' && kind === 'fruit') color = '#f4c2d7'
  if (season === 'Winter Crisp' && kind !== 'pine' && kind !== 'palm' && kind !== 'bamboo') color = '#8aa090'
  if (night) color = shade(color, -24)
  return color
}

export function drawNature(
  ctx: CanvasRenderingContext2D,
  world: NatureWorld,
  cell: number,
  time: number,
  animate: boolean,
  night = false,
): void {
  const season = world.natureSeason ?? 'Summer Lush'
  const hourNight = night
  const plots = plotsFor(world, world.activeSettlementId)
  const byCell = new Map(plots.map((plot) => [`${plot.row}-${plot.col}`, plot]))
  const desertGround = new Set((world.desertPlots ?? []).filter((plot) => plot.settlementId === world.activeSettlementId && plot.ground).map((plot) => `${plot.row}-${plot.col}`))
  for (let row = 0; row < world.tiles.length; row += 1) {
    for (let col = 0; col < (world.tiles[row]?.length ?? 0); col += 1) {
      const tile = world.tiles[row][col]
      const plot = byCell.get(`${row}-${col}`)
      const x = col * cell
      const y = row * cell
      if (plot?.grass && !desertGround.has(`${row}-${col}`) && (tile === 'empty' || tile === 'park' || tile === 'dogpark' || tile === 'garden' || tile === 'orchard' || tile === 'trees' || tile === 'school' || tile === 'foothill' || tile === 'trail' || tile === 'viewpark' || tile === 'pavilion' || isHouseTile(tile))) {
        ctx.fillStyle = seasonGrass(season, plot.grass, hourNight)
        ctx.globalAlpha = tile === 'empty' || isHouseTile(tile) ? 0.92 : 0.55
        ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2)
        ctx.globalAlpha = 1
        ctx.strokeStyle = plot.mowed || plot.grass === 'turf' ? 'rgba(215,230,180,0.45)' : 'rgba(20,60,30,0.28)'
        const sway = animate ? Math.sin(time / 700 + row + col) * 1.2 : 0
        for (let blade = 0; blade < 4; blade += 1) {
          const bx = x + 4 + blade * (cell / 5)
          ctx.beginPath()
          ctx.moveTo(bx, y + cell - 3)
          ctx.lineTo(bx + sway, y + cell * 0.45)
          ctx.stroke()
        }
        if (plot.grass === 'turf' || plot.mowed) {
          ctx.fillStyle = 'rgba(255,255,220,0.08)'
          for (let stripe = 0; stripe < 3; stripe += 1) ctx.fillRect(x + 2, y + 3 + stripe * (cell / 3), cell - 4, Math.max(2, cell * 0.08))
        }
      }
      if (plot?.flower) {
        ctx.fillStyle = flowerColor(plot.flower, season)
        const spots = plot.flower === 'wildflower' || plot.flower === 'lupine' ? 4 : 3
        for (let i = 0; i < spots; i += 1) {
          ctx.beginPath()
          ctx.arc(x + 6 + ((i * 7 + col) % Math.max(8, cell - 10)), y + 6 + ((i * 5 + row) % Math.max(8, cell - 12)), Math.max(1.4, cell * 0.06), 0, Math.PI * 2)
          ctx.fill()
        }
      }
      if (plot?.tree) {
        const sway = animate ? Math.sin(time / 900 + row * 0.7 + col) * 1.4 : 0
        ctx.fillStyle = 'rgba(8,16,12,0.28)'
        ctx.beginPath()
        ctx.ellipse(x + cell * 0.55, y + cell * 0.82, cell * 0.22, cell * 0.08, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#6b4a2a'
        ctx.fillRect(x + cell * 0.46, y + cell * 0.48, Math.max(2, cell * 0.08), cell * 0.32)
        ctx.fillStyle = canopyColor(plot.tree, season, hourNight)
        ctx.beginPath()
        if (plot.tree === 'pine' || plot.tree === 'bamboo') {
          ctx.moveTo(x + cell * 0.5 + sway, y + cell * 0.12)
          ctx.lineTo(x + cell * 0.22, y + cell * 0.58)
          ctx.lineTo(x + cell * 0.78, y + cell * 0.58)
        } else if (plot.tree === 'palm') {
          ctx.ellipse(x + cell * 0.5 + sway, y + cell * 0.34, cell * 0.28, cell * 0.12, 0, 0, Math.PI * 2)
        } else {
          ctx.arc(x + cell * 0.5 + sway, y + cell * 0.36, cell * 0.24, 0, Math.PI * 2)
        }
        ctx.fill()
        if (plot.tree === 'fruit' && season !== 'Winter Crisp') {
          ctx.fillStyle = '#e0a15a'
          ctx.fillRect(x + cell * 0.38, y + cell * 0.34, 2, 2)
          ctx.fillRect(x + cell * 0.58, y + cell * 0.4, 2, 2)
        }
      }
    }
  }
  if (!animate) return
  const blooms = plots.filter((plot) => plot.flower).slice(0, 6)
  blooms.forEach((plot, index) => {
    const drift = Math.sin(time / 500 + index) * cell * 0.18
    const lift = Math.cos(time / 420 + index) * cell * 0.12
    ctx.fillStyle = index % 2 === 0 ? '#f0b429' : '#d7a6ff'
    ctx.beginPath()
    ctx.arc((plot.col + 0.5) * cell + drift, (plot.row + 0.35) * cell + lift, Math.max(1.5, cell * 0.05), 0, Math.PI * 2)
    ctx.fill()
  })
}

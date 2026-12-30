import type { NatureSeason } from './nature'
import type { Settlement } from './settlements'
import { WORLD_COLS, WORLD_ROWS, type TileId } from './world'

export const DESERT_BANNER = 'Fictional deserts, dunes, mesas, and oases. Local landscape simulation only. Not a real survey, trail map, or water plan.'
export const DESERT_BRUSHES = ['Sand', 'Dune', 'Red-Rock Mesa', 'Dry Wash', 'Cactus', 'Agave/Sage', 'Oasis Pool', 'Desert Bloom'] as const
export type DesertBrush = (typeof DESERT_BRUSHES)[number]
export const DESERT_GROUNDS = ['sand', 'dune', 'mesa', 'wash', 'oasis', 'solar'] as const
export type DesertGround = (typeof DESERT_GROUNDS)[number]
export const DESERT_FLORA = ['cactus', 'agave', 'sage', 'willow', 'joshua', 'bloom'] as const
export type DesertFlora = (typeof DESERT_FLORA)[number]
export const DESERT_FEATURES = ['trail', 'overlook', 'stargaze', 'footbridge', 'arch', 'canopy'] as const
export type DesertFeature = (typeof DESERT_FEATURES)[number]
export const DESERT_WILDLIFE = ['roadrunner', 'desert tortoise', 'kit fox', 'hawk', 'lizard'] as const

export type DesertPlot = {
  id: string
  settlementId: string
  row: number
  col: number
  ground?: DesertGround
  flora?: DesertFlora
  feature?: DesertFeature
  shade?: boolean
}

export type DesertWorld = {
  settlements: Settlement[]
  activeSettlementId: string
  tiles: TileId[][]
  stewardship: { water: number; food: number; harmony: number }
  natureSeason?: NatureSeason
  desertReady?: boolean
  desertPlots?: DesertPlot[]
  showDesertWildlife?: boolean
}

const MAX_PLOTS = 4000
const OPEN_TILES: TileId[] = ['empty', 'park', 'dogpark', 'school', 'trail', 'overlook', 'foothill', 'viewpark', 'pavilion']

function plotId(settlementId: string, row: number, col: number): string {
  return `desert-${settlementId}-${row}-${col}`
}

export function isDesertSettlement(settlement: Settlement | undefined): boolean {
  if (!settlement) return false
  if (settlement.id === 'savanna-loom') return false
  return settlement.biome === 'High-Desert Solar' || settlement.biome === 'Desert Oasis' || settlement.country === 'Sunder Steppe' || settlement.id === 'quarryfen' || settlement.id === 'cedarwind-oasis'
}

export function desertSunHours(settlement: Settlement | undefined): number {
  if (!isDesertSettlement(settlement)) return 5.4
  if (settlement?.biome === 'Desert Oasis' || settlement?.id === 'cedarwind-oasis' || settlement?.country === 'Sunder Steppe') return 8.6
  return 9.2
}

function oasisTown(settlement: Settlement): boolean {
  return settlement.biome === 'Desert Oasis' || settlement.id === 'cedarwind-oasis' || settlement.id === 'wellspring-crossing' || settlement.country === 'Sunder Steppe'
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

function upsert(plots: DesertPlot[], settlementId: string, row: number, col: number, patch: Partial<DesertPlot>): DesertPlot[] {
  const id = plotId(settlementId, row, col)
  const current = plots.find((item) => item.id === id)
  if (!current) return [...plots, { id, settlementId, row, col, ...patch }]
  return plots.map((item) => item.id === id ? { ...item, ...patch } : item)
}

function seedSettlement(plots: DesertPlot[], settlement: Settlement): DesertPlot[] {
  if (!isDesertSettlement(settlement)) return plots
  let next = plots
  const tiles = settlement.tiles
  const oasis = oasisTown(settlement)
  for (let row = 0; row < WORLD_ROWS; row += 1) {
    for (let col = 0; col < WORLD_COLS; col += 1) {
      const tile = tiles[row]?.[col]
      if (!tile || !OPEN_TILES.includes(tile)) continue
      const patch: Partial<DesertPlot> = { ground: 'sand' }
      if (tile === 'empty' && (row === 0 || col === 0 || row === WORLD_ROWS - 1 || col >= 12)) patch.ground = (row + col) % 2 === 0 ? 'dune' : 'sand'
      if (settlement.id === 'quarryfen' && nearTile(tiles, row, col, ['solar', 'ev'])) patch.ground = 'solar'
      if ((settlement.id === 'mesa-lantern' || settlement.id === 'redrock-wells' || row <= 1) && col >= 10 && tile === 'empty') patch.ground = 'mesa'
      if (tile === 'empty' && (row === 8 || row === 9) && col >= 10) patch.ground = 'wash'
      if (oasis && (tile === 'empty' || tile === 'park') && nearTile(tiles, row, col, ['pump', 'water', 'creek'])) patch.ground = 'oasis'
      if (tile === 'empty' && (row * 5 + col) % 6 === 0) patch.flora = (row + col) % 3 === 0 ? 'cactus' : (row + col) % 3 === 1 ? 'agave' : 'sage'
      if (patch.ground === 'mesa' && (row + col) % 2 === 0) patch.flora = 'joshua'
      if (patch.ground === 'oasis') patch.flora = 'willow'
      if (tile === 'empty' && (row + col) % 8 === 0) patch.flora = patch.flora ?? 'bloom'
      if (patch.ground === 'mesa' && col === 11 && row === 1) patch.feature = 'arch'
      if (tile === 'trail' || (patch.ground === 'mesa' && row === 1 && col === 12)) patch.feature = 'trail'
      if (tile === 'overlook' || (patch.ground === 'mesa' && row === 0 && col === 13)) patch.feature = 'overlook'
      if (patch.ground === 'mesa' && row === 0 && col === 14) patch.feature = 'stargaze'
      if (patch.ground === 'wash' && tiles[row]?.[col] === 'empty' && nearTile(tiles, row, col, ['footbridge', 'bridge'])) patch.feature = 'footbridge'
      if (tile === 'park' || tile === 'school' || tile === 'dogpark') {
        patch.shade = true
        patch.feature = 'canopy'
      }
      next = upsert(next, settlement.id, row, col, patch)
      if (next.length >= MAX_PLOTS) return next
    }
  }
  return next
}

export function ensureDesert<T extends DesertWorld>(world: T): T {
  let plots = Array.isArray(world.desertPlots) ? world.desertPlots.filter((item) => item && typeof item.id === 'string') : []
  if (world.desertReady !== true) {
    plots = []
    for (const settlement of world.settlements) plots = seedSettlement(plots, settlement)
  } else {
    for (const settlement of world.settlements) {
      if (!isDesertSettlement(settlement) || plots.some((item) => item.settlementId === settlement.id)) continue
      plots = seedSettlement(plots, settlement)
    }
  }
  return { ...world, desertPlots: plots.slice(0, MAX_PLOTS), desertReady: true, showDesertWildlife: world.showDesertWildlife !== false }
}

export function desertProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A desert plot is not valid.'
  const plot = value as Record<string, unknown>
  if (typeof plot.id !== 'string' || !plot.id || plot.id.length > 80) return 'A desert plot id is not valid.'
  if (typeof plot.settlementId !== 'string' || !plot.settlementId || plot.settlementId.length > 48) return 'A desert settlement is not valid.'
  if (typeof plot.row !== 'number' || plot.row < 0 || plot.row >= WORLD_ROWS) return 'A desert row is not valid.'
  if (typeof plot.col !== 'number' || plot.col < 0 || plot.col >= WORLD_COLS) return 'A desert column is not valid.'
  if (plot.ground !== undefined && !DESERT_GROUNDS.includes(plot.ground as DesertGround)) return 'A desert ground type is not valid.'
  if (plot.flora !== undefined && !DESERT_FLORA.includes(plot.flora as DesertFlora)) return 'A desert flora type is not valid.'
  if (plot.feature !== undefined && !DESERT_FEATURES.includes(plot.feature as DesertFeature)) return 'A desert feature is not valid.'
  if (plot.shade !== undefined && typeof plot.shade !== 'boolean') return 'A desert shade flag is not valid.'
  return ''
}

export function desertPlotsFor(world: DesertWorld, settlementId: string): DesertPlot[] {
  return (world.desertPlots ?? []).filter((plot) => plot.settlementId === settlementId)
}

export function paintDesert<T extends DesertWorld>(world: T, row: number, col: number, brush: DesertBrush | 'Erase'): { world?: T; error?: string; note?: string } {
  if (brush !== 'Erase' && !DESERT_BRUSHES.includes(brush)) return { error: 'Choose a fictional desert brush.' }
  if (row < 0 || col < 0 || row >= WORLD_ROWS || col >= WORLD_COLS) return { error: 'Choose a map cell.' }
  const settlement = world.settlements.find((item) => item.id === world.activeSettlementId)
  if (!settlement) return { error: 'Choose a fictional settlement.' }
  const plots = [...(world.desertPlots ?? [])]
  const id = plotId(settlement.id, row, col)
  if (brush === 'Erase') {
    return { world: { ...world, desertPlots: plots.filter((item) => item.id !== id) }, note: `Erased fictional desert paint at map cell ${row + 1}-${col + 1}.` }
  }
  if (!plots.some((item) => item.id === id) && plots.length >= MAX_PLOTS) return { error: 'The fictional world already has the maximum desert plots.' }
  const patch: Partial<DesertPlot> = {}
  if (brush === 'Sand') patch.ground = 'sand'
  if (brush === 'Dune') patch.ground = 'dune'
  if (brush === 'Red-Rock Mesa') { patch.ground = 'mesa'; patch.flora = 'joshua' }
  if (brush === 'Dry Wash') patch.ground = 'wash'
  if (brush === 'Cactus') { patch.ground = 'sand'; patch.flora = 'cactus' }
  if (brush === 'Agave/Sage') { patch.ground = 'sand'; patch.flora = (row + col) % 2 === 0 ? 'agave' : 'sage' }
  if (brush === 'Oasis Pool') { patch.ground = 'oasis'; patch.flora = 'willow'; patch.shade = true }
  if (brush === 'Desert Bloom') { patch.ground = 'sand'; patch.flora = 'bloom' }
  return { world: { ...world, desertPlots: upsert(plots, settlement.id, row, col, patch) }, note: `Painted fictional ${brush} at map cell ${row + 1}-${col + 1}.` }
}

export function prioritizeOasisWater<T extends DesertWorld>(world: T): { world?: T; error?: string; note?: string } {
  const settlement = world.settlements.find((item) => item.id === world.activeSettlementId)
  if (!settlement || (settlement.country !== 'Sunder Steppe' && settlement.biome !== 'Desert Oasis' && settlement.id !== 'cedarwind-oasis')) {
    return { error: 'Clean-water priority is for fictional Sunder Steppe and oasis towns.' }
  }
  return {
    world: { ...world, stewardship: { ...world.stewardship, water: Math.min(100, world.stewardship.water + 4) } },
    note: `Clean-water priority in fictional ${settlement.name}. Oasis wells stay a local simulation.`,
  }
}

export function desertSightingNote(world: DesertWorld): string {
  const settlement = world.settlements.find((item) => item.id === world.activeSettlementId)
  const animal = DESERT_WILDLIFE[(settlement?.name.length ?? 0) % DESERT_WILDLIFE.length]
  return `Simulated desert sighting: a fictional ${animal} near ${settlement?.name ?? 'the settlement'}. No real animal was monitored.`
}

function sandColor(ground: DesertGround, night: boolean): string {
  const base = ground === 'dune' ? '#d7a15a' : ground === 'mesa' ? '#b85a3a' : ground === 'wash' ? '#c4a574' : ground === 'oasis' ? '#3aa0a8' : ground === 'solar' ? '#e0b15a' : '#d6a15e'
  if (!night) return base
  return ground === 'oasis' ? '#1d5f68' : '#8a6238'
}

export function drawDesert(
  ctx: CanvasRenderingContext2D,
  world: DesertWorld,
  cell: number,
  time: number,
  animate: boolean,
  night = false,
  layer: 'ground' | 'detail' = 'detail',
): void {
  const season = world.natureSeason ?? 'Summer Lush'
  const plots = desertPlotsFor(world, world.activeSettlementId)
  for (const plot of plots) {
    const tile = world.tiles[plot.row]?.[plot.col]
    if (!tile) continue
    const x = plot.col * cell
    const y = plot.row * cell
    if (layer === 'ground' && plot.ground && (tile === 'empty' || tile === 'foothill' || tile === 'trail' || tile === 'overlook')) {
      ctx.fillStyle = sandColor(plot.ground, night)
      ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2)
      ctx.strokeStyle = plot.ground === 'mesa' ? 'rgba(90,30,20,0.45)' : 'rgba(120,70,30,0.35)'
      const drift = animate ? Math.sin(time / 800 + plot.row + plot.col) * 1.4 : 0
      for (let ripple = 0; ripple < 3; ripple += 1) {
        ctx.beginPath()
        ctx.moveTo(x + 3, y + 6 + ripple * (cell / 4))
        ctx.quadraticCurveTo(x + cell / 2 + drift, y + 4 + ripple * (cell / 4), x + cell - 3, y + 7 + ripple * (cell / 4))
        ctx.stroke()
      }
      if (animate && plot.ground === 'dune') {
        ctx.fillStyle = 'rgba(255,236,190,0.35)'
        ctx.fillRect(x + 4 + ((time / 40) % Math.max(4, cell - 10)), y + cell * 0.35, 3, 2)
      }
      if (plot.ground === 'mesa') {
        ctx.fillStyle = night ? '#6e3428' : '#8d3f2c'
        ctx.fillRect(x + 2, y + cell * 0.55, cell - 4, cell * 0.28)
      }
      if (plot.feature === 'arch') {
        ctx.strokeStyle = '#f0d0b0'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(x + cell / 2, y + cell * 0.62, cell * 0.28, Math.PI, 0)
        ctx.stroke()
        ctx.lineWidth = 1
      }
    }
    if (layer !== 'detail') continue
    if (plot.flora) {
      const bloom = plot.flora === 'bloom' && season === 'Spring Blooms'
      if (plot.flora === 'cactus' || plot.flora === 'joshua') {
        ctx.strokeStyle = plot.flora === 'joshua' ? '#6f8f4a' : '#2f8f55'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(x + cell * 0.5, y + cell * 0.78)
        ctx.lineTo(x + cell * 0.5, y + cell * 0.28)
        ctx.moveTo(x + cell * 0.5, y + cell * 0.48)
        ctx.lineTo(x + cell * 0.32, y + cell * 0.36)
        ctx.moveTo(x + cell * 0.5, y + cell * 0.42)
        ctx.lineTo(x + cell * 0.68, y + cell * 0.3)
        ctx.stroke()
        ctx.lineWidth = 1
      } else if (plot.flora === 'willow') {
        ctx.fillStyle = '#3f8f62'
        ctx.beginPath()
        ctx.ellipse(x + cell * 0.5, y + cell * 0.38, cell * 0.22, cell * 0.16, 0, 0, Math.PI * 2)
        ctx.fill()
      } else if (plot.flora === 'agave' || plot.flora === 'sage') {
        ctx.fillStyle = plot.flora === 'agave' ? '#7aa36a' : '#9aaa78'
        ctx.beginPath()
        ctx.moveTo(x + cell * 0.5, y + cell * 0.7)
        ctx.lineTo(x + cell * 0.28, y + cell * 0.42)
        ctx.lineTo(x + cell * 0.5, y + cell * 0.5)
        ctx.lineTo(x + cell * 0.72, y + cell * 0.4)
        ctx.fill()
      }
      if (bloom || (plot.flora === 'bloom' && season !== 'Winter Crisp')) {
        const colors = season === 'Spring Blooms' ? ['#e0a15a', '#e27a6a', '#b48cff'] : ['#e0a15a']
        colors.forEach((color, index) => {
          ctx.fillStyle = color
          ctx.beginPath()
          ctx.arc(x + 6 + index * 5, y + 8 + (index % 2) * 4, Math.max(1.4, cell * 0.05), 0, Math.PI * 2)
          ctx.fill()
        })
      }
    }
    if (plot.ground === 'oasis') {
      ctx.fillStyle = night ? '#1f6f78' : '#3ec6c8'
      ctx.beginPath()
      ctx.ellipse(x + cell * 0.5, y + cell * 0.62, cell * 0.28, cell * 0.16, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#d7c4a0'
      ctx.fillRect(x + cell * 0.18, y + cell * 0.7, cell * 0.16, 2)
    }
    if (plot.shade || plot.feature === 'canopy') {
      ctx.fillStyle = 'rgba(240, 224, 160, 0.35)'
      ctx.fillRect(x + 3, y + 3, cell - 6, Math.max(3, cell * 0.16))
    }
    if (plot.feature === 'stargaze') {
      ctx.fillStyle = night ? '#f0e0a0' : '#d7e6ff'
      ctx.fillRect(x + cell * 0.3, y + cell * 0.7, cell * 0.4, 3)
      if (night) {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(x + cell * 0.42, y + cell * 0.22, 2, 2)
        ctx.fillRect(x + cell * 0.62, y + cell * 0.3, 2, 2)
      }
    }
    if (plot.feature === 'trail' || plot.feature === 'overlook' || plot.feature === 'footbridge') {
      ctx.fillStyle = '#f0b429'
      ctx.fillRect(x + cell * 0.42, y + 3, 3, 6)
    }
  }
  if (layer === 'detail' && world.showDesertWildlife !== false && isDesertSettlement(world.settlements.find((item) => item.id === world.activeSettlementId))) {
    ctx.fillStyle = '#f0e0a0'
    ctx.font = `${Math.max(7, cell * 0.15)}px sans-serif`
    DESERT_WILDLIFE.forEach((animal, index) => {
      const drift = animate ? Math.sin(time / 900 + index) * 2 : 0
      ctx.fillText(animal, cell * (1.2 + index * 2.4) + drift, cell * (0.7 + (index % 2) * 0.35))
    })
  }
}

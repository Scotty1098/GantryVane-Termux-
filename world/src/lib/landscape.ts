import { findPii } from './pii'
import type { TileId } from './world'
import { WORLD_COLS, WORLD_ROWS } from './world'

export const BRIDGE_TILES = ['footbridge', 'bridge', 'span', 'gorge'] as const
export type BridgeTile = (typeof BRIDGE_TILES)[number]

export const RANGE_TILES = ['mountain', 'foothill', 'trail', 'overlook', 'kiosk', 'creek', 'falls'] as const
export type RangeTile = (typeof RANGE_TILES)[number]

export const RANGE_NAME = 'Highvane Peaks'
export const LANDSCAPE_BANNER = 'Fictional Highvane Peaks, Cedar Creek, and Brightvane bridges. Illustrative terrain only, not real maps, agencies, or structural blueprints.'

export type BridgeKind = 'foot' | 'street' | 'span' | 'gorge'

export type Bridge = {
  id: string
  name: string
  row: number
  col: number
  kind: BridgeKind
  loadRating: string
  clearance: string
  decks: string[]
  maintenance: 'Good' | 'Due'
  lights: boolean
}

export const STARTER_BRIDGES: { name: string; kind: BridgeKind; tile: BridgeTile; row: number; col: number; decks: string[]; loadRating: string; clearance: string }[] = [
  { name: 'Pondside Footbridge', kind: 'foot', tile: 'footbridge', row: 9, col: 10, decks: ['walk', 'bike'], loadRating: 'Light foot traffic', clearance: 'Low creek span' },
  { name: 'Paws Creek Crossing', kind: 'foot', tile: 'footbridge', row: 9, col: 4, decks: ['walk', 'bike'], loadRating: 'Light foot traffic', clearance: 'Low creek span' },
  { name: 'Cedar Creek Arch Bridge', kind: 'street', tile: 'bridge', row: 10, col: 10, decks: ['walk', 'bike', 'road'], loadRating: 'Town street', clearance: 'Pond clearance' },
  { name: 'Brightvane Crossing Span', kind: 'span', tile: 'span', row: 9, col: 14, decks: ['highway'], loadRating: 'Route BV-1', clearance: 'Valley span' },
  { name: 'Highvane Gorge Bridge', kind: 'gorge', tile: 'gorge', row: 4, col: 15, decks: ['walk', 'road'], loadRating: 'Foothill road', clearance: 'Gorge span' },
]

const ADDRESS = /\b\d{1,5}\s+\w+\s+(street|st|avenue|ave|road|rd)\b/i

export function isBridgeTile(tile: TileId): tile is BridgeTile {
  return (BRIDGE_TILES as readonly string[]).includes(tile)
}

export function isRangeTile(tile: TileId): tile is RangeTile {
  return (RANGE_TILES as readonly string[]).includes(tile)
}

export function isWaterway(tile: TileId): boolean {
  return tile === 'water' || tile === 'creek' || tile === 'falls'
}

function firstOpen(tiles: TileId[][], preferred: [number, number][], allowWater = false): [number, number] | null {
  for (const [row, col] of preferred) {
    const tile = tiles[row]?.[col]
    if (tile === 'empty' || (allowWater && tile && isWaterway(tile))) return [row, col]
  }
  return null
}

function paintEmpty(tiles: TileId[][], cells: [number, number, TileId][]) {
  for (const [row, col, tile] of cells) {
    if (tiles[row]?.[col] === 'empty') tiles[row][col] = tile
  }
}

function paintLandmark(tiles: TileId[][], tile: TileId, preferred: [number, number][]) {
  if (tiles.some((row) => row.includes(tile))) return
  const spot = firstOpen(tiles, preferred)
  if (spot) tiles[spot[0]][spot[1]] = tile
}

export function placeLandscape(tiles: TileId[][]): TileId[][] {
  const next = tiles.map((row) => [...row])
  paintEmpty(next, [
    [0, 5, 'mountain'], [0, 6, 'mountain'], [0, 7, 'mountain'], [0, 11, 'foothill'], [0, 12, 'mountain'], [0, 13, 'mountain'], [0, 14, 'foothill'],
    [1, 15, 'mountain'], [2, 14, 'foothill'], [2, 15, 'mountain'], [3, 15, 'foothill'],
    [0, 15, 'falls'], [1, 13, 'creek'], [2, 12, 'creek'], [3, 14, 'creek'], [4, 13, 'creek'], [5, 13, 'creek'], [8, 13, 'creek'], [9, 5, 'creek'],
    [2, 11, 'trail'], [3, 12, 'trail'], [1, 12, 'trail'],
    [1, 9, 'street'], [3, 11, 'street'], [5, 15, 'street'],
  ])
  paintLandmark(next, 'overlook', [[1, 14], [1, 11], [4, 15]])
  paintLandmark(next, 'kiosk', [[2, 10], [1, 6], [1, 7]])
  for (const item of STARTER_BRIDGES) {
    if (next.flat().filter((tile) => tile === item.tile).length >= STARTER_BRIDGES.filter((bridge) => bridge.tile === item.tile).length) continue
    if (next[item.row]?.[item.col] === item.tile) continue
    const spot = firstOpen(next, [[item.row, item.col], [item.row, item.col - 1], [item.row + 1, item.col], [item.row - 1, item.col]], true)
    if (spot) next[spot[0]][spot[1]] = item.tile
  }
  for (let row = 0; row < WORLD_ROWS; row += 1) {
    for (let col = 0; col < WORLD_COLS; col += 1) {
      if (next[row][col] !== 'empty') continue
      const nearHighway = [[row - 1, col], [row + 1, col], [row, col - 1], [row, col + 1]].some(([nr, nc]) => next[nr]?.[nc] === 'highway' || next[nr]?.[nc] === 'ramp')
      if (nearHighway) next[row][col] = 'trees'
    }
  }
  return next
}

export function bridgeKindFor(tile: BridgeTile): BridgeKind {
  if (tile === 'span') return 'span'
  if (tile === 'gorge') return 'gorge'
  if (tile === 'bridge') return 'street'
  return 'foot'
}

export function snapBridgeTile(tiles: TileId[][], row: number, col: number, placed: TileId): TileId {
  const current = tiles[row]?.[col]
  const neighbors = [[row - 1, col], [row + 1, col], [row, col - 1], [row, col + 1]].map(([nr, nc]) => tiles[nr]?.[nc]).filter(Boolean) as TileId[]
  const crossesWater = isWaterway(current) || neighbors.some(isWaterway)
  const crossesGap = neighbors.some((tile) => tile === 'mountain' || tile === 'foothill')
  if (!crossesWater && !crossesGap) return placed
  if (placed === 'highway' || placed === 'ramp') return crossesGap ? 'gorge' : 'span'
  if (placed === 'street' || placed === 'avenue') return 'bridge'
  if (placed === 'trail' || placed === 'lane' || placed === 'road' || placed === 'footbridge') return crossesGap ? 'gorge' : 'footbridge'
  return placed
}

export function syncBridges(tiles: TileId[][], bridges: Bridge[]): Bridge[] {
  const next: Bridge[] = []
  const used = new Set(bridges.map((item) => item.name))
  tiles.forEach((row, r) => row.forEach((tile, c) => {
    if (!isBridgeTile(tile)) return
    const existing = bridges.find((item) => item.row === r && item.col === c)
    const preferred = STARTER_BRIDGES.find((item) => item.row === r && item.col === c && item.tile === tile)
    const starter = preferred ?? STARTER_BRIDGES.find((item) => item.tile === tile && !used.has(item.name)) ?? {
      name: `Town Span ${next.length + 1}`,
      kind: bridgeKindFor(tile),
      tile,
      row: r,
      col: c,
      decks: tile === 'span' ? ['highway'] : tile === 'bridge' ? ['walk', 'bike', 'road'] : ['walk', 'bike'],
      loadRating: 'Simulated local span',
      clearance: 'Illustrated clearance',
    }
    used.add(existing?.name || starter.name)
    next.push(existing ? { ...existing, row: r, col: c, kind: bridgeKindFor(tile) } : {
      id: `bridge-${r}-${c}`,
      name: starter.name,
      row: r,
      col: c,
      kind: starter.kind,
      loadRating: starter.loadRating,
      clearance: starter.clearance,
      decks: starter.decks,
      maintenance: 'Good',
      lights: true,
    })
  }))
  return next.slice(0, 16)
}

export function overlookSpot(tiles: TileId[][]): { name: string; row: number; col: number } | null {
  for (let row = 0; row < tiles.length; row += 1) {
    const col = tiles[row].indexOf('overlook')
    if (col >= 0) return { name: 'Highvane Lookout', row, col }
  }
  return null
}

export function bridgeProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A bridge is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.name !== 'string' || !item.name.trim() || item.name.length > 48 || findPii(item.name).length || ADDRESS.test(item.name)) return 'A bridge name is not valid.'
  if (typeof item.row !== 'number' || typeof item.col !== 'number') return 'A bridge location is not valid.'
  if (!['foot', 'street', 'span', 'gorge'].includes(String(item.kind))) return 'A bridge type is not valid.'
  if (item.lights !== undefined && typeof item.lights !== 'boolean') return 'A bridge lighting toggle is not valid.'
  return ''
}

export function rangeNameProblem(value: unknown): string {
  if (value === undefined) return ''
  if (typeof value !== 'string' || !value.trim() || value.length > 40 || findPii(value).length || ADDRESS.test(value)) return 'Range name is not valid.'
  return ''
}

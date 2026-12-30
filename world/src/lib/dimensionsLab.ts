export const DIMENSIONS_NOTE = 'Educational Dimensions Lab — Established geometry is separated from unproven theories and fictional portals.'

export const DIMENSIONS_HONESTY = 'There is no known real-world physics or technology to open a portal to another dimension, and no confirmed experimental evidence for extra spatial dimensions. This page is an educational visualization only.'

export type DimMode = 'geometry' | 'compact' | 'portal'
export type DimBadge = 'Established Math / Physics' | 'Theoretical / Unproven' | 'Fictional / Sci-Fi'
export type SliceShape = 'sphere' | 'hypersphere' | 'cube'

export type HypercubeRow = {
  n: number
  name: string
  vertices: number
  edges: number
  faces: number
  cells: number
}

const NAMES = ['Point', 'Line', 'Square', 'Cube', 'Tesseract', 'Penteract']

export const THEORY_CARDS = [
  { id: 'spacetime', title: '3+1D Spacetime', badge: 'Established Math / Physics' as DimBadge, says: 'Everyday physics uses three space dimensions plus time. Special and general relativity treat spacetime as a 4D geometry.', evidence: 'This framework matches a vast range of measurements, including time dilation and gravitational waves.' },
  { id: 'math', title: 'Mathematical n-D Spaces', badge: 'Established Math / Physics' as DimBadge, says: 'Linear algebra and data science use n-dimensional vectors as coordinates, even when n is larger than 3.', evidence: 'These spaces are established mathematics. They are not evidence that physical space has extra directions.' },
  { id: 'kk', title: 'Kaluza–Klein / String Theory', badge: 'Theoretical / Unproven' as DimBadge, says: 'Some theories add compact extra dimensions, sometimes pictured as tiny curled loops or Calabi–Yau shapes.', evidence: 'No confirmed experiment has detected extra spatial dimensions.' },
  { id: 'brane', title: 'Brane Cosmology', badge: 'Theoretical / Unproven' as DimBadge, says: 'Brane models imagine our observable universe as a slice inside a higher-dimensional space.', evidence: 'These models remain theoretical and unproven.' },
  { id: 'many', title: 'Many-Worlds / Parallel Universes', badge: 'Theoretical / Unproven' as DimBadge, says: 'Many-Worlds is an interpretation of quantum theory in which outcomes branch. Other-universe ideas are broader and more speculative.', evidence: 'There is no confirmed observation of another universe, and no measurable distance to one.' },
  { id: 'portal', title: 'Sci-Fi Portals', badge: 'Fictional / Sci-Fi' as DimBadge, says: 'Stories use gates and rifts to travel between dimensions or worlds.', evidence: 'No known physics or technology opens a real portal to another dimension.' },
]

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function clampInt(value: number, min: number, max: number): number {
  return Math.round(clamp(value, min, max))
}

function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0
  let result = 1
  for (let i = 1; i <= k; i += 1) result = (result * (n - k + i)) / i
  return Math.round(result)
}

export function hypercubeRow(n: number): HypercubeRow {
  const dim = clampInt(n, 0, 5)
  return {
    n: dim,
    name: NAMES[dim] ?? 'Hypercube',
    vertices: 2 ** dim,
    edges: dim === 0 ? 0 : dim * 2 ** (dim - 1),
    faces: choose(dim, 2) * 2 ** Math.max(0, dim - 2),
    cells: choose(dim, 3) * 2 ** Math.max(0, dim - 3),
  }
}

export const HYPERCUBE_TABLE = [0, 1, 2, 3, 4, 5].map(hypercubeRow)

export function hypercubeVertices(n: number): number[][] {
  const dim = clampInt(n, 0, 5)
  const count = 2 ** dim
  const vertices: number[][] = []
  for (let i = 0; i < count; i += 1) {
    const point: number[] = []
    for (let axis = 0; axis < dim; axis += 1) point.push(i & (1 << axis) ? 1 : -1)
    vertices.push(point)
  }
  return vertices
}

export function hypercubeEdges(n: number): [number, number][] {
  const dim = clampInt(n, 0, 5)
  const edges: [number, number][] = []
  const count = 2 ** dim
  for (let i = 0; i < count; i += 1) {
    for (let axis = 0; axis < dim; axis += 1) {
      const j = i ^ (1 << axis)
      if (i < j) edges.push([i, j])
    }
  }
  return edges
}

export type RotationAngles = {
  xw: number
  yw: number
  zw: number
  xy: number
  xz: number
  yz: number
}

function rotatePair(point: number[], a: number, b: number, angle: number): void {
  if (a >= point.length || b >= point.length) return
  const rad = (clamp(angle, -180, 180) * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const x = point[a]
  const y = point[b]
  point[a] = x * cos - y * sin
  point[b] = x * sin + y * cos
}

export function projectHypercube(n: number, angles: RotationAngles, perspective: boolean): { x: number; y: number }[] {
  const vertices = hypercubeVertices(n).map((point) => [...point])
  for (const point of vertices) {
    rotatePair(point, 0, 1, angles.xy)
    rotatePair(point, 0, 2, angles.xz)
    rotatePair(point, 1, 2, angles.yz)
    rotatePair(point, 0, 3, angles.xw)
    rotatePair(point, 1, 3, angles.yw)
    rotatePair(point, 2, 3, angles.zw)
    if (point.length > 4) rotatePair(point, 3, 4, (angles.xw + angles.yw) / 2)
  }
  return vertices.map((point) => {
    let x = point[0] ?? 0
    let y = point[1] ?? 0
    let z = point[2] ?? 0
    let w = point[3] ?? 0
    const v = point[4] ?? 0
    if (perspective) {
      const depth = 3.2 - w * 0.45 - v * 0.25
      const scale = depth > 0.4 ? 1.6 / depth : 1
      x *= scale
      y *= scale
      z *= scale
    } else {
      x += w * 0.35 + v * 0.18
      y += w * 0.22 - v * 0.16
    }
    const view = 0.55
    const px = x * Math.cos(view) - z * Math.sin(view)
    const py = y + z * 0.35
    return {
      x: Number.isFinite(px) ? px : 0,
      y: Number.isFinite(py) ? py : 0,
    }
  })
}

export function sliceRadius(shape: SliceShape, offset: number): number {
  const s = clamp(offset, -1.2, 1.2)
  if (shape === 'cube') return Math.abs(s) <= 1 ? 1 : 0
  const inside = 1 - s * s
  if (!(inside > 0)) return 0
  const radius = Math.sqrt(inside)
  return Number.isFinite(radius) ? radius : 0
}

export function scenarioSummary(mode: DimMode, dimension: number, slice: SliceShape, zoom: number, aperture: number): string {
  if (mode === 'compact') {
    return `Compactified extra-dimension sketch at zoom ${clamp(zoom, 0, 100).toFixed(0)}. This curled mesh is a conceptual illustration of Kaluza–Klein and Calabi–Yau ideas, not experimental proof.`
  }
  if (mode === 'portal') {
    return `Fictional portal aperture radius ${clamp(aperture, 8, 120).toFixed(0)}. Fictional / Sci-Fi — Not Real Physics. No known technology opens a portal to another dimension.`
  }
  const row = hypercubeRow(dimension)
  return `${row.name} projection, n = ${row.n}. Vertices ${row.vertices}, edges ${row.edges}, faces ${row.faces}, 3-cells ${row.cells}. Cross-section shape ${slice}. Established mathematical geometry.`
}

import { evaluateExpression, formatNumber, sampleExpression, type AngleMode } from './mathParser'

export const MATH_NOTE = 'Browser-side math handles numeric evaluation, plotting, and standard formulas or solvers locally. Advanced symbolic CAS or formal theorem proving requires a backend engine later.'

export type HistoryItem = { id: string; expression: string; result: string; at: number }

export function solveLinear(a: number, b: number, c: number): { steps: string[]; answer: string } {
  const steps = [`Start with ${formatNumber(a)}x + ${formatNumber(b)} = ${formatNumber(c)}.`]
  if (a === 0) {
    steps.push(b === c ? 'The equation is true for every x.' : 'The equation has no solution.')
    return { steps, answer: b === c ? 'Every real x' : 'No solution' }
  }
  steps.push(`Subtract ${formatNumber(b)} from both sides: ${formatNumber(a)}x = ${formatNumber(c - b)}.`)
  const x = (c - b) / a
  steps.push(`Divide by ${formatNumber(a)}: x = ${formatNumber(x)}.`)
  return { steps, answer: `x = ${formatNumber(x)}` }
}

export function solveQuadratic(a: number, b: number, c: number): { steps: string[]; answer: string } {
  if (a === 0) return solveLinear(b, c, 0)
  const disc = b * b - 4 * a * c
  const vertexX = -b / (2 * a)
  const vertexY = a * vertexX * vertexX + b * vertexX + c
  const steps = [
    `Start with ${formatNumber(a)}x² + ${formatNumber(b)}x + ${formatNumber(c)} = 0.`,
    `Discriminant D = b² − 4ac = ${formatNumber(disc)}.`,
    `Vertex x = −b / 2a = ${formatNumber(vertexX)}, y = ${formatNumber(vertexY)}.`,
  ]
  if (disc > 0) {
    const root = Math.sqrt(disc)
    const x1 = (-b + root) / (2 * a)
    const x2 = (-b - root) / (2 * a)
    steps.push(`Two real roots: x = (−b ± √D) / 2a.`)
    steps.push(`x₁ = ${formatNumber(x1)}, x₂ = ${formatNumber(x2)}.`)
    return { steps, answer: `x = ${formatNumber(x1)} or x = ${formatNumber(x2)}` }
  }
  if (disc === 0) {
    const x = -b / (2 * a)
    steps.push(`One repeated real root: x = −b / 2a = ${formatNumber(x)}.`)
    return { steps, answer: `x = ${formatNumber(x)}` }
  }
  const real = -b / (2 * a)
  const imag = Math.sqrt(-disc) / (2 * a)
  steps.push('The discriminant is negative, so the roots are complex.')
  steps.push(`x = ${formatNumber(real)} ± ${formatNumber(Math.abs(imag))}i.`)
  return { steps, answer: `x = ${formatNumber(real)} ± ${formatNumber(Math.abs(imag))}i` }
}

export function solveSystem(matrix: number[][], vector: number[]): { steps: string[]; answer: string; error?: string } {
  const n = matrix.length
  if (n < 2 || n > 3 || matrix.some((row) => row.length !== n) || vector.length !== n) {
    return { steps: [], answer: '', error: 'Enter a 2×2 or 3×3 system.' }
  }
  const a = matrix.map((row, i) => [...row, vector[i]])
  const steps = [`Augmented matrix starts with ${n} equations.`]
  for (let col = 0; col < n; col += 1) {
    let pivot = col
    for (let row = col + 1; row < n; row += 1) if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row
    if (Math.abs(a[pivot][col]) < 1e-12) return { steps, answer: '', error: 'The system is singular or has no unique solution.' }
    if (pivot !== col) {
      const swap = a[col]
      a[col] = a[pivot]
      a[pivot] = swap
      steps.push(`Swap row ${col + 1} with row ${pivot + 1}.`)
    }
    for (let row = col + 1; row < n; row += 1) {
      const factor = a[row][col] / a[col][col]
      for (let k = col; k <= n; k += 1) a[row][k] -= factor * a[col][k]
      steps.push(`Eliminate column ${col + 1} in row ${row + 1} using factor ${formatNumber(factor)}.`)
    }
  }
  const solution = Array(n).fill(0)
  for (let row = n - 1; row >= 0; row -= 1) {
    let sum = a[row][n]
    for (let col = row + 1; col < n; col += 1) sum -= a[row][col] * solution[col]
    if (Math.abs(a[row][row]) < 1e-12) return { steps, answer: '', error: 'The system is singular or has no unique solution.' }
    solution[row] = sum / a[row][row]
    steps.push(`Back-substitute x${row + 1} = ${formatNumber(solution[row])}.`)
  }
  return { steps, answer: solution.map((value, index) => `x${index + 1} = ${formatNumber(value)}`).join(', ') }
}

export function parseDataset(raw: string): number[] | string {
  const parts = raw.split(/[\s,;]+/).map((item) => item.trim()).filter(Boolean)
  if (!parts.length) return 'Enter at least one number.'
  if (parts.length > 400) return 'Use 400 numbers or fewer.'
  const values = parts.map(Number)
  if (values.some((value) => !Number.isFinite(value))) return 'Every entry must be a finite number.'
  return values
}

function quantile(sorted: number[], q: number): number {
  const index = (sorted.length - 1) * q
  const low = Math.floor(index)
  const high = Math.ceil(index)
  if (low === high) return sorted[low]
  return sorted[low] + (sorted[high] - sorted[low]) * (index - low)
}

export function summarize(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  const count = sorted.length
  const sum = sorted.reduce((total, value) => total + value, 0)
  const mean = sum / count
  const median = quantile(sorted, 0.5)
  const freq = new Map<number, number>()
  for (const value of sorted) freq.set(value, (freq.get(value) ?? 0) + 1)
  const top = Math.max(...freq.values())
  const modes = top === 1 ? [] : [...freq.entries()].filter(([, count]) => count === top).map(([value]) => value)
  const variance = (sample: boolean) => {
    if (count < (sample ? 2 : 1)) return null
    const denom = sample ? count - 1 : count
    return sorted.reduce((total, value) => total + (value - mean) ** 2, 0) / denom
  }
  const sampleVar = variance(true)
  const popVar = variance(false)
  const q1 = quantile(sorted, 0.25)
  const q3 = quantile(sorted, 0.75)
  return {
    count,
    sum,
    mean,
    median,
    modes,
    min: sorted[0],
    max: sorted[count - 1],
    range: sorted[count - 1] - sorted[0],
    q1,
    q3,
    iqr: q3 - q1,
    sampleVar,
    popVar,
    sampleSd: sampleVar === null ? null : Math.sqrt(sampleVar),
    popSd: popVar === null ? null : Math.sqrt(popVar),
    sorted,
  }
}

export function combinations(n: number, r: number): number | string {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) return 'n and r must be whole numbers with 0 ≤ r ≤ n.'
  if (n > 170) return 'n is capped at 170.'
  let result = 1
  const k = Math.min(r, n - r)
  for (let i = 1; i <= k; i += 1) {
    result = (result * (n - k + i)) / i
    if (!Number.isFinite(result) || result > 1e100) return 'The combination overflowed the safe range.'
  }
  return result
}

export function permutations(n: number, r: number): number | string {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) return 'n and r must be whole numbers with 0 ≤ r ≤ n.'
  if (n > 170) return 'n is capped at 170.'
  let result = 1
  for (let i = 0; i < r; i += 1) {
    result *= n - i
    if (!Number.isFinite(result) || result > 1e100) return 'The permutation overflowed the safe range.'
  }
  return result
}

export function binomialPmf(n: number, k: number, p: number): number | string {
  if (p < 0 || p > 1) return 'p must be between 0 and 1.'
  const choose = combinations(n, k)
  if (typeof choose === 'string') return choose
  const value = choose * p ** k * (1 - p) ** (n - k)
  return Number.isFinite(value) ? value : 'The binomial probability overflowed.'
}

function erf(x: number): number {
  const sign = x < 0 ? -1 : 1
  const a = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * a)
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)
  return sign * y
}

export function normalCdf(x: number, mean: number, sd: number): number | string {
  if (!(sd > 0) || !Number.isFinite(x) || !Number.isFinite(mean) || !Number.isFinite(sd)) return 'Mean must be finite and standard deviation must be greater than 0.'
  const z = (x - mean) / (sd * Math.SQRT2)
  return 0.5 * (1 + erf(z))
}

export type Matrix = number[][]

export function matrixShape(matrix: Matrix): string {
  if ((matrix.length !== 2 && matrix.length !== 3) || matrix.some((row) => row.length !== matrix.length || row.some((value) => !Number.isFinite(value)))) {
    return 'Use a 2×2 or 3×3 matrix of finite numbers.'
  }
  return ''
}

export function addMatrix(a: Matrix, b: Matrix, sign = 1): Matrix {
  return a.map((row, i) => row.map((value, j) => value + sign * b[i][j]))
}

export function multiplyMatrix(a: Matrix, b: Matrix): Matrix {
  return a.map((row) => b[0].map((_, j) => row.reduce((sum, value, k) => sum + value * b[k][j], 0)))
}

export function transpose(matrix: Matrix): Matrix {
  return matrix[0].map((_, j) => matrix.map((row) => row[j]))
}

export function determinant(matrix: Matrix): number {
  if (matrix.length === 2) return matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0]
  const [a, b, c] = matrix[0]
  const [d, e, f] = matrix[1]
  const [g, h, i] = matrix[2]
  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)
}

export function invertMatrix(matrix: Matrix): Matrix | string {
  const det = determinant(matrix)
  if (Math.abs(det) < 1e-12) return 'The matrix is singular, so it has no inverse.'
  const n = matrix.length
  const aug = matrix.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))])
  for (let col = 0; col < n; col += 1) {
    let pivot = col
    for (let row = col + 1; row < n; row += 1) if (Math.abs(aug[row][col]) > Math.abs(aug[pivot][col])) pivot = row
    if (Math.abs(aug[pivot][col]) < 1e-12) return 'The matrix is singular, so it has no inverse.'
    if (pivot !== col) {
      const swap = aug[col]
      aug[col] = aug[pivot]
      aug[pivot] = swap
    }
    const scale = aug[col][col]
    for (let k = 0; k < 2 * n; k += 1) aug[col][k] /= scale
    for (let row = 0; row < n; row += 1) {
      if (row === col) continue
      const factor = aug[row][col]
      for (let k = 0; k < 2 * n; k += 1) aug[row][k] -= factor * aug[col][k]
    }
  }
  return aug.map((row) => row.slice(n))
}

export function dot(a: number[], b: number[]): number {
  return a.reduce((sum, value, index) => sum + value * b[index], 0)
}

export function magnitude(vector: number[]): number {
  return Math.sqrt(dot(vector, vector))
}

export function cross(a: number[], b: number[]): number[] {
  const left = [a[0] ?? 0, a[1] ?? 0, a[2] ?? 0]
  const right = [b[0] ?? 0, b[1] ?? 0, b[2] ?? 0]
  return [
    left[1] * right[2] - left[2] * right[1],
    left[2] * right[0] - left[0] * right[2],
    left[0] * right[1] - left[1] * right[0],
  ]
}

export function angleBetween(a: number[], b: number[], angle: AngleMode): number | string {
  const mag = magnitude(a) * magnitude(b)
  if (mag === 0) return 'Angle is undefined for a zero vector.'
  const cosine = Math.min(1, Math.max(-1, dot(a, b) / mag))
  const radians = Math.acos(cosine)
  return angle === 'deg' ? (radians * 180) / Math.PI : radians
}

export const UNIT_GROUPS = {
  length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
  mass: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.028349523125 },
  speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, knot: 0.514444 },
  area: { 'm²': 1, 'km²': 1e6, 'cm²': 0.0001, 'ft²': 0.09290304, acre: 4046.8564224 },
  volume: { L: 1, mL: 0.001, 'm³': 1000, gal: 3.785411784, 'ft³': 28.316846592 },
  energy: { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, Wh: 3600, kWh: 3.6e6 },
  power: { W: 1, kW: 1000, hp: 745.6998715822702 },
  pressure: { Pa: 1, kPa: 1000, bar: 100000, atm: 101325, psi: 6894.757293168 },
  angle: { deg: 1, rad: 180 / Math.PI, grad: 0.9 },
} as const

export type UnitGroup = keyof typeof UNIT_GROUPS | 'temperature'

export function convertUnit(group: UnitGroup, value: number, from: string, to: string): number | string {
  if (!Number.isFinite(value)) return 'Enter a finite number.'
  if (group === 'temperature') {
    const celsius = from === 'C' ? value : from === 'F' ? (value - 32) * 5 / 9 : from === 'K' ? value - 273.15 : NaN
    if (!Number.isFinite(celsius)) return 'Choose C, F, or K.'
    if (to === 'C') return celsius
    if (to === 'F') return celsius * 9 / 5 + 32
    if (to === 'K') return celsius + 273.15
    return 'Choose C, F, or K.'
  }
  const table = UNIT_GROUPS[group] as Record<string, number>
  if (!(from in table) || !(to in table)) return 'Choose units from the same category.'
  return (value * table[from]) / table[to]
}

export function numericDerivative(source: string, x: number, angle: AngleMode): number | string {
  const h = 1e-5
  const left = sampleExpression(source, x - h, angle)
  const right = sampleExpression(source, x + h, angle)
  if (left === null || right === null) return 'The derivative is undefined at that x.'
  const value = (right - left) / (2 * h)
  return Number.isFinite(value) ? value : 'The derivative overflowed.'
}

export function integrate(source: string, a: number, b: number, angle: AngleMode, method: 'simpson' | 'trapezoid'): number | string {
  if (!Number.isFinite(a) || !Number.isFinite(b) || a === b) return 'Enter a finite interval with a different from b.'
  const n = method === 'simpson' ? 200 : 240
  const h = (b - a) / n
  let sum = 0
  for (let i = 0; i <= n; i += 1) {
    const y = sampleExpression(source, a + i * h, angle)
    if (y === null) return 'The integral crosses a discontinuity or undefined value.'
    if (method === 'trapezoid') sum += i === 0 || i === n ? y : 2 * y
    else sum += i === 0 || i === n ? y : i % 2 === 0 ? 2 * y : 4 * y
  }
  const value = method === 'trapezoid' ? (h / 2) * sum : (h / 3) * sum
  return Number.isFinite(value) ? value : 'The integral overflowed.'
}

export function histogram(values: number[], bins = 8): { start: number; end: number; count: number }[] {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const width = max === min ? 1 : (max - min) / bins
  const counts = Array.from({ length: bins }, (_, index) => ({ start: min + index * width, end: min + (index + 1) * width, count: 0 }))
  for (const value of values) {
    const index = max === min ? 0 : Math.min(bins - 1, Math.floor((value - min) / width))
    counts[index].count += 1
  }
  return counts
}

export function formatMatrix(matrix: Matrix): string {
  return matrix.map((row) => row.map((value) => formatNumber(value)).join('  ')).join('\n')
}

export { evaluateExpression, formatNumber }

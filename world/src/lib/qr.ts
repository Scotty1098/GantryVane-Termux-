const ECC_M = [
  null,
  { data: [16], ecc: 10 },
  { data: [28], ecc: 16 },
  { data: [44], ecc: 26 },
  { data: [32, 32], ecc: 18 },
  { data: [43, 43], ecc: 24 },
  { data: [27, 27, 27, 27], ecc: 16 },
  { data: [31, 31, 31, 31], ecc: 18 },
  { data: [38, 38, 39, 39], ecc: 22 },
  { data: [36, 36, 36, 37, 37], ecc: 22 },
  { data: [43, 43, 43, 43, 44], ecc: 26 },
]

function eccSpec(version: number): { data: readonly number[]; ecc: number } {
  const spec = ECC_M[version]
  if (!spec) throw new Error('Unsupported QR version.')
  return spec
}

const ALIGN = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
]

const EXP = new Uint8Array(512)
const LOG = new Uint8Array(256)
;(() => {
  let value = 1
  for (let i = 0; i < 255; i += 1) {
    EXP[i] = value
    LOG[value] = i
    value <<= 1
    if (value & 0x100) value ^= 0x11d
  }
  for (let i = 255; i < 512; i += 1) EXP[i] = EXP[i - 255]
})()

function gfMul(a: number, b: number): number {
  if (!a || !b) return 0
  return EXP[LOG[a] + LOG[b]]
}

function rsGenerator(degree: number): number[] {
  let poly = [1]
  for (let i = 0; i < degree; i += 1) {
    const next = new Array(poly.length + 1).fill(0)
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j]
      next[j + 1] ^= gfMul(poly[j], EXP[i])
    }
    poly = next
  }
  return poly
}

function rsEncode(data: number[], eccLen: number): number[] {
  const gen = rsGenerator(eccLen)
  const ecc = new Array(eccLen).fill(0)
  for (const byte of data) {
    const factor = byte ^ ecc[0]
    ecc.shift()
    ecc.push(0)
    if (!factor) continue
    for (let i = 0; i < eccLen; i += 1) ecc[i] ^= gfMul(gen[i + 1], factor)
  }
  return ecc
}

function bitLength(version: number, bytes: number): number {
  const countBits = version < 10 ? 8 : 16
  return 4 + countBits + bytes * 8
}

function chooseVersion(bytes: number): number {
  for (let version = 1; version <= 10; version += 1) {
    const capacity = eccSpec(version).data.reduce((sum, count) => sum + count, 0) * 8
    if (bitLength(version, bytes) + 4 <= capacity) return version
  }
  throw new Error('That link is too long for the local QR encoder.')
}

function encodeData(text: string, version: number): number[] {
  const bytes = [...new TextEncoder().encode(text)]
  const capacity = eccSpec(version).data.reduce((sum, count) => sum + count, 0)
  const bits: number[] = []
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i -= 1) bits.push((value >> i) & 1)
  }
  push(0b0100, 4)
  push(bytes.length, version < 10 ? 8 : 16)
  for (const byte of bytes) push(byte, 8)
  const capacityBits = capacity * 8
  const terminator = Math.min(4, capacityBits - bits.length)
  push(0, terminator)
  while (bits.length % 8 !== 0) bits.push(0)
  const data: number[] = []
  for (let i = 0; i < bits.length; i += 8) {
    data.push(bits.slice(i, i + 8).reduce((sum, bit) => (sum << 1) | bit, 0))
  }
  const pads = [0xec, 0x11]
  let pad = 0
  while (data.length < capacity) {
    data.push(pads[pad % 2])
    pad += 1
  }
  return data
}

function interleave(version: number, data: number[]): number[] {
  const spec = eccSpec(version)
  const blocks: number[][] = []
  const eccBlocks: number[][] = []
  let offset = 0
  for (const size of spec.data) {
    const block = data.slice(offset, offset + size)
    offset += size
    blocks.push(block)
    eccBlocks.push(rsEncode(block, spec.ecc))
  }
  const out: number[] = []
  const maxData = Math.max(...spec.data)
  for (let i = 0; i < maxData; i += 1) {
    for (const block of blocks) if (i < block.length) out.push(block[i])
  }
  for (let i = 0; i < spec.ecc; i += 1) {
    for (const block of eccBlocks) out.push(block[i])
  }
  return out
}

function sizeOf(version: number): number {
  return version * 4 + 17
}

function blank(size: number): { modules: (boolean | null)[][]; reserved: boolean[][] } {
  return {
    modules: Array.from({ length: size }, () => Array<boolean | null>(size).fill(null)),
    reserved: Array.from({ length: size }, () => Array<boolean>(size).fill(false)),
  }
}

function setModule(grid: ReturnType<typeof blank>, row: number, col: number, dark: boolean, reserve = true) {
  if (row < 0 || col < 0 || row >= grid.modules.length || col >= grid.modules.length) return
  grid.modules[row][col] = dark
  if (reserve) grid.reserved[row][col] = true
}

function placeFinder(grid: ReturnType<typeof blank>, row: number, col: number) {
  for (let r = -1; r <= 7; r += 1) {
    for (let c = -1; c <= 7; c += 1) {
      const rr = row + r
      const cc = col + c
      const dark = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4))
      setModule(grid, rr, cc, dark)
    }
  }
}

function placeAlignment(grid: ReturnType<typeof blank>, version: number) {
  const centers = ALIGN[version]
  const size = grid.modules.length
  for (const row of centers) {
    for (const col of centers) {
      if ((row === 6 && col === 6) || (row === 6 && col === size - 7) || (row === size - 7 && col === 6)) continue
      for (let r = -2; r <= 2; r += 1) {
        for (let c = -2; c <= 2; c += 1) {
          const dark = Math.max(Math.abs(r), Math.abs(c)) !== 1
          setModule(grid, row + r, col + c, dark)
        }
      }
    }
  }
}

function placeTiming(grid: ReturnType<typeof blank>) {
  const size = grid.modules.length
  for (let i = 8; i < size - 8; i += 1) {
    if (!grid.reserved[6][i]) setModule(grid, 6, i, i % 2 === 0)
    if (!grid.reserved[i][6]) setModule(grid, i, 6, i % 2 === 0)
  }
}

const VERSION_BITS: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
}

function reserveFormat(grid: ReturnType<typeof blank>, version: number) {
  const size = grid.modules.length
  for (let i = 0; i < 9; i += 1) {
    if (i !== 6) {
      grid.reserved[8][i] = true
      grid.reserved[i][8] = true
    }
  }
  for (let i = 0; i < 8; i += 1) {
    grid.reserved[8][size - 1 - i] = true
    grid.reserved[size - 1 - i][8] = true
  }
  grid.reserved[size - 8][8] = true
  setModule(grid, size - 8, 8, true)
  if (version < 7) return
  for (let i = 0; i < 18; i += 1) {
    const row = Math.floor(i / 3)
    const col = size - 11 + (i % 3)
    grid.reserved[row][col] = true
    grid.reserved[col][row] = true
  }
}

function placeVersion(grid: ReturnType<typeof blank>, version: number) {
  const bits = VERSION_BITS[version]
  if (!bits) return
  const size = grid.modules.length
  for (let i = 0; i < 18; i += 1) {
    const dark = ((bits >> i) & 1) === 1
    const row = Math.floor(i / 3)
    const col = size - 11 + (i % 3)
    grid.modules[row][col] = dark
    grid.modules[col][row] = dark
  }
}

function maskBit(mask: number, row: number, col: number): boolean {
  switch (mask) {
    case 0: return (row + col) % 2 === 0
    case 1: return row % 2 === 0
    case 2: return col % 3 === 0
    case 3: return (row + col) % 3 === 0
    case 4: return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0
    case 5: return ((row * col) % 2) + ((row * col) % 3) === 0
    case 6: return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0
    default: return (((row * col) % 3) + ((row + col) % 2)) % 2 === 0
  }
}

function placeData(grid: ReturnType<typeof blank>, codewords: number[], mask: number) {
  const size = grid.modules.length
  const bits: number[] = []
  for (const byte of codewords) {
    for (let i = 7; i >= 0; i -= 1) bits.push((byte >> i) & 1)
  }
  let index = 0
  let upward = true
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1
    for (let i = 0; i < size; i += 1) {
      const row = upward ? size - 1 - i : i
      for (const c of [col, col - 1]) {
        if (grid.reserved[row][c]) continue
        const bit = index < bits.length ? bits[index] === 1 : false
        index += 1
        grid.modules[row][c] = maskBit(mask, row, c) ? !bit : bit
      }
    }
    upward = !upward
  }
}

function formatBits(mask: number): number {
  const data = (0b00 << 3) | mask
  let bits = data << 10
  for (let i = 14; i >= 10; i -= 1) {
    if ((bits >> i) & 1) bits ^= 0b10100110111 << (i - 10)
  }
  return ((data << 10) | bits) ^ 0b101010000010010
}

function placeFormat(grid: ReturnType<typeof blank>, mask: number) {
  const size = grid.modules.length
  const bits = formatBits(mask)
  for (let i = 0; i < 15; i += 1) {
    const dark = ((bits >> i) & 1) === 1
    if (i < 6) grid.modules[i][8] = dark
    else if (i < 8) grid.modules[i + 1][8] = dark
    else grid.modules[size - 15 + i][8] = dark
  }
  for (let i = 0; i < 15; i += 1) {
    const dark = ((bits >> i) & 1) === 1
    if (i < 8) grid.modules[8][size - i - 1] = dark
    else if (i < 9) grid.modules[8][7] = dark
    else grid.modules[8][14 - i] = dark
  }
  grid.modules[size - 8][8] = true
}

function penalty(modules: boolean[][]): number {
  const size = modules.length
  let score = 0
  const lineScore = (line: boolean[]) => {
    let total = 0
    let run = 1
    for (let i = 1; i < line.length; i += 1) {
      if (line[i] === line[i - 1]) run += 1
      else {
        if (run >= 5) total += run - 2
        run = 1
      }
    }
    if (run >= 5) total += run - 2
    return total
  }
  for (let i = 0; i < size; i += 1) {
    score += lineScore(modules[i])
    score += lineScore(modules.map((row) => row[i]))
  }
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const value = modules[r][c]
      if (value === modules[r][c + 1] && value === modules[r + 1][c] && value === modules[r + 1][c + 1]) score += 3
    }
  }
  const pattern = [true, false, true, true, true, false, true, false, false, false, false]
  const hasPattern = (line: boolean[], start: number) => pattern.every((bit, index) => line[start + index] === bit)
  for (let i = 0; i < size; i += 1) {
    for (let j = 0; j <= size - 11; j += 1) {
      if (hasPattern(modules[i], j)) score += 40
      if (hasPattern(modules.map((row) => row[i]), j)) score += 40
    }
  }
  const dark = modules.flat().filter(Boolean).length
  const percent = (dark * 100) / (size * size)
  score += Math.floor(Math.abs(percent - 50) / 5) * 10
  return score
}

export function qrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text).length
  const version = chooseVersion(bytes)
  const codewords = interleave(version, encodeData(text, version))
  let best: boolean[][] | null = null
  let bestScore = Number.POSITIVE_INFINITY
  for (let mask = 0; mask < 8; mask += 1) {
    const grid = blank(sizeOf(version))
    placeFinder(grid, 0, 0)
    placeFinder(grid, 0, grid.modules.length - 7)
    placeFinder(grid, grid.modules.length - 7, 0)
    placeAlignment(grid, version)
    placeTiming(grid)
    reserveFormat(grid, version)
    placeData(grid, codewords, mask)
    placeFormat(grid, mask)
    placeVersion(grid, version)
    const modules = grid.modules.map((row) => row.map((cell) => Boolean(cell)))
    const score = penalty(modules)
    if (score < bestScore) {
      bestScore = score
      best = modules
    }
  }
  if (!best) throw new Error('QR generation failed.')
  return best
}

export function qrSvg(text: string, label = 'QR code'): string {
  const matrix = qrMatrix(text)
  const quiet = 4
  const size = matrix.length + quiet * 2
  const cells: string[] = []
  matrix.forEach((row, r) => {
    row.forEach((dark, c) => {
      if (dark) cells.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1"/>`)
    })
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="${label}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#ffffff"/> <g fill="#111111">${cells.join('')}</g></svg>`
}

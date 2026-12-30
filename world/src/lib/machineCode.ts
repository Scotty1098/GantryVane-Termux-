export const MACHINE_NOTE = 'Educational Toy ISA (GV-16/GV-32) — Demonstrates how compilers convert source code into IR, Assembly, Hex, and Binary. Does not generate or execute real x86/ARM native binaries on your device.'

export const MAX_CYCLES = 1500
export const MEMORY_WORDS = 64
export const MAX_INSTRUCTIONS = 256
export const MMIO_BASE = 40
export const SENSOR_ADDR = {
  distance: 40,
  proximity: 41,
  shelf: 42,
  weight: 43,
  temperature: 44,
  battery: 45,
  imu: 46,
  estop: 47,
  pressure: 48,
  fluidtemp: 49,
  reservoir: 50,
  stroke: 51,
  valve: 52,
  relief: 53,
  beltspeed: 54,
  photo: 55,
  jam: 56,
  binfull: 57,
  diverter: 58,
  pullcord: 59,
} as const
export type SensorName = keyof typeof SENSOR_ADDR

export const DEFAULT_SENSORS: Record<SensorName, number> = {
  distance: 120,
  proximity: 0,
  shelf: 1,
  weight: 20,
  temperature: 25,
  battery: 80,
  imu: 0,
  estop: 0,
  pressure: 90,
  fluidtemp: 40,
  reservoir: 70,
  stroke: 10,
  valve: 0,
  relief: 0,
  beltspeed: 60,
  photo: 1,
  jam: 0,
  binfull: 0,
  diverter: 0,
  pullcord: 0,
}

export type MachineSuite = 'core' | 'warehouse' | 'hydraulic' | 'conveyor'
export type MachinePreset = { id: string; label: string; source: string; suite: MachineSuite }

export const MACHINE_PRESETS: MachinePreset[] = [
  { id: 'add', label: 'Add Two Numbers', suite: 'core', source: 'let a = 2\nlet b = 3\nlet sum = a + b\nprint sum' },
  { id: 'compare', label: 'If/Else Compare', suite: 'core', source: 'let left = 4\nlet right = 7\nif left < right\n  print 1\nelse\n  print 0\nend' },
  { id: 'countdown', label: 'Countdown Loop', suite: 'core', source: 'let n = 3\nwhile n > 0\n  print n\n  set n = n - 1\nend\nprint 0' },
  { id: 'multiply', label: 'Multiply by Repeated Add', suite: 'core', source: 'let a = 3\nlet b = 4\nlet product = 0\nlet i = 0\nwhile i < b\n  set product = product + a\n  set i = i + 1\nend\nprint product' },
  { id: 'battery', label: 'Battery/Sensor Calc', suite: 'core', source: 'let cells = 4\nlet volts = 3\nlet pack = cells * volts\nprint pack' },
  { id: 'guard', label: 'Bounded Loop', suite: 'core', source: 'let n = 0\nwhile n >= 0\n  set n = n + 1\nend\nprint n' },
  { id: 'amr', label: 'AMR Move & Shelf Pick', suite: 'warehouse', source: 'if estop == 1\n  print 0\n  halt\nend\nif imu == 1\n  print 0\n  halt\nend\nif temperature > 70\n  print 0\n  halt\nend\nif distance < 30\n  print 0\n  halt\nend\nlet steps = 4\nlet picked = 0\nwhile steps > 0\n  print 1\n  set steps = steps - 1\nend\nif shelf == 1\n  set picked = picked + 1\n  print 2\nend\nprint picked' },
  { id: 'estop', label: 'Obstacle / E-Stop Safety Interlock', suite: 'warehouse', source: 'if estop == 1\n  print 0\n  halt\nend\nif imu == 1\n  print 0\n  halt\nend\nif proximity == 1\n  print 0\n  halt\nend\nif distance < 30\n  print 0\n  halt\nend\nif temperature > 70\n  print 6\n  halt\nend\nprint 1' },
  { id: 'dock', label: 'Low-Battery Return-to-Dock', suite: 'warehouse', source: 'if battery < 20\n  print 3\nelse\n  print 1\nend' },
  { id: 'sorter', label: 'Conveyor Box Sorter / Counter', suite: 'warehouse', source: 'let batch = 4\nlet light = 0\nlet heavy = 0\nlet n = 0\nwhile n < batch\n  if weight < 50\n    set light = light + 1\n    print 4\n  else\n    set heavy = heavy + 1\n    print 5\n  end\n  set n = n + 1\nend\nprint light\nprint heavy' },
  { id: 'lift', label: 'Lift Cylinder Extend & Hold', suite: 'hydraulic', source: 'if relief == 1\n  print 11\n  print 15\n  halt\nend\nif pressure > 180\n  print 11\n  print 15\n  halt\nend\nif reservoir < 15\n  print 11\n  halt\nend\nif fluidtemp > 80\n  print 11\n  halt\nend\nprint 10\nprint 12\nif stroke >= 80\n  print 14\nend' },
  { id: 'relief', label: 'Over-Pressure Relief Safety Cutoff', suite: 'hydraulic', source: 'if pressure > 180\n  print 11\n  print 15\n  halt\nend\nprint 10\nprint 12' },
  { id: 'pumpguard', label: 'Low-Fluid / Overheat Pump Protection', suite: 'hydraulic', source: 'if reservoir < 15\n  print 11\n  halt\nend\nif fluidtemp > 80\n  print 11\n  halt\nend\nprint 10' },
  { id: 'scissor', label: 'Pallet Scissor-Lift Cycle', suite: 'hydraulic', source: 'if relief == 1\n  print 11\n  print 15\n  halt\nend\nif pressure > 180\n  print 11\n  print 15\n  halt\nend\nif reservoir < 15\n  print 11\n  halt\nend\nprint 10\nprint 12\nprint 2\nprint 14' },
  { id: 'photocount', label: 'Start/Stop & Photo-Eye Item Counter', suite: 'conveyor', source: 'if pullcord == 1\n  print 22\n  print 25\n  halt\nend\nif jam == 1\n  print 21\n  print 25\n  halt\nend\nif binfull == 1\n  print 21\n  halt\nend\nprint 20\nlet count = 0\nif photo == 1\n  set count = count + 1\nend\nprint count' },
  { id: 'diverter', label: 'Weight-Based Lane Diverter Sorter', suite: 'conveyor', source: 'if pullcord == 1\n  print 22\n  halt\nend\nif jam == 1\n  print 21\n  halt\nend\nif weight >= 50\n  print 24\nelse\n  print 23\nend\nprint 20' },
  { id: 'backpressure', label: 'Jam / Bin-Full Backpressure Pause', suite: 'conveyor', source: 'if jam == 1\n  print 21\n  print 25\n  halt\nend\nif binfull == 1\n  print 21\n  halt\nend\nprint 20' },
  { id: 'pullcord', label: 'Pull-Cord E-Stop Interlock', suite: 'conveyor', source: 'if pullcord == 1\n  print 22\n  print 25\n  halt\nend\nprint 20' },
]

export const REFERENCE_CARDS = [
  { id: 'pipeline', title: 'Compiler Pipeline Stages', body: 'A compiler reads source text, checks grammar, lowers the program to an intermediate representation, selects assembly instructions, and encodes those instructions as machine words. This lab shows that path for a toy language only.' },
  { id: 'cycle', title: 'Fetch-Decode-Execute Cycle', body: 'The toy CPU fetches the word at the program counter, decodes the opcode and register fields, then executes the operation. The program counter advances unless a jump rewrites it.' },
  { id: 'twos', title: "Two's Complement Signed Integers", body: 'A 16-bit two\'s complement value uses the high bit as the sign. Positive numbers match unsigned binary. Negative numbers are formed by inverting the bits and adding one. The range shown here is -32768 through 32767.' },
  { id: 'endian', title: 'Endianness (Little vs Big)', body: 'Endianness is the byte order used when a multi-byte value is stored in memory. Little-endian stores the least significant byte first. Big-endian stores the most significant byte first. This toy CPU displays whole 32-bit words and does not write a real memory image.' },
  { id: 'risc', title: 'RISC vs CISC', body: 'RISC designs favor a smaller set of regular instructions. CISC designs include richer instructions that may do more work in one opcode. The ARM64-style, RISC-V-style, and x86-64-style cards here are simplified classroom notation, not vendor manuals.' },
  { id: 'sandbox', title: 'Why Browsers Sandbox Code', body: 'A browser keeps page scripts away from the operating system, other tabs, and device hardware. This lab follows that boundary: it interprets a toy instruction set in TypeScript and never emits a native executable.' },
  { id: 'warehouse', title: 'Warehouse Robotics Control Note', body: 'Real warehouse robots combine high-level path planning with deterministic safety controllers or PLCs. Sensor readings are debounced, emergency-stop hardware loops stay independent of application software, and watchdog timers halt motion if the controller stops responding. This floor view is a classroom sketch of those ideas. It does not command a real robot, PLC, or vehicle.' },
  { id: 'sensors', title: 'Sensor-to-Binary Reference', body: 'An ADC quantizes an analog voltage into digital bits. Memory-mapped I/O places those integer readings at fixed toy addresses so LOAD can read them like memory. Real systems debounce and filter noisy sensors. Safety-critical designs also vote across redundant sensors and keep a hardware emergency stop independent of software.' },
  { id: 'hydraulic', title: 'Hydraulic Safety Note', body: 'A mechanical pressure-relief valve should open even if software fails. Pressurized fluid stores energy, so a classroom sketch is not a service procedure. Real work uses lock-out/tag-out, depressurization, and hose and seal inspection. This lab does not command a pump, valve, or PLC.' },
  { id: 'conveyor', title: 'Conveyor Safety Note', body: 'Conveyor lines need machine guarding around pinch points. Pull-cord emergency stops are hardwired independently of software. Maintenance uses lock-out/tag-out before anyone reaches into the line. This animation is educational only and does not drive a real belt or diverter.' },
]

type Token = { kind: string; lexeme: string; line: number; col: number }

export type CompileError = { message: string; line: number; col: number }

export type IrLine = { text: string; sourceLine: number }
export type AsmLine = { text: string; sourceLine: number; word: number }
export type EncodedWord = { address: number; hex: string; binary: string; meaning: string; word: number; sourceLine: number }

export type CompileResult = {
  ok: boolean
  error?: CompileError
  sourceLines: string[]
  ir: IrLine[]
  assembly: AsmLine[]
  words: EncodedWord[]
  symbols: Record<string, number>
}

export type CpuState = {
  pc: number
  ir: number
  registers: number[]
  memory: number[]
  zero: boolean
  negative: boolean
  output: number[]
  steps: number
  halted: boolean
  phase: 'Fetch' | 'Decode' | 'Execute' | 'Halted'
  error: string
  sourceLine: number
}

const OPCODES = {
  MOV_IMM: 0x01,
  MOV_REG: 0x02,
  LOAD: 0x03,
  STORE: 0x04,
  ADD: 0x05,
  SUB: 0x06,
  MUL: 0x07,
  CMP: 0x08,
  JMP: 0x09,
  JZ: 0x0a,
  JNZ: 0x0b,
  OUT: 0x0c,
  HALT: 0x0d,
  JN: 0x0e,
} as const

const OP_NAMES: Record<number, string> = {
  0x01: 'MOV',
  0x02: 'MOV',
  0x03: 'LOAD',
  0x04: 'STORE',
  0x05: 'ADD',
  0x06: 'SUB',
  0x07: 'MUL',
  0x08: 'CMP',
  0x09: 'JMP',
  0x0a: 'JZ',
  0x0b: 'JNZ',
  0x0c: 'OUT',
  0x0d: 'HALT',
  0x0e: 'JN',
}

function finiteInt(value: number): boolean {
  return Number.isInteger(value) && Number.isFinite(value)
}

export function wrap32(value: number): number {
  if (!Number.isFinite(value)) return 0
  return value | 0
}

export function toHex32(value: number): string {
  return (value >>> 0).toString(16).toUpperCase().padStart(8, '0')
}

export function toBinary32(value: number): string {
  return (value >>> 0).toString(2).padStart(32, '0')
}

export function groupBinary(binary: string): string {
  return binary.replace(/(.{4})/g, '$1 ').trim()
}

export function encodeWord(opcode: number, rd: number, rs: number, rt: number, imm: number): number {
  const word = ((opcode & 0xff) << 24) | ((rd & 0xf) << 20) | ((rs & 0xf) << 16) | ((rt & 0xf) << 12) | (imm & 0xfff)
  return word >>> 0
}

export function decodeWord(word: number): { opcode: number; rd: number; rs: number; rt: number; imm: number } {
  const value = word >>> 0
  return {
    opcode: (value >>> 24) & 0xff,
    rd: (value >>> 20) & 0xf,
    rs: (value >>> 16) & 0xf,
    rt: (value >>> 12) & 0xf,
    imm: value & 0xfff,
  }
}

function tokenize(source: string): Token[] | CompileError {
  if (source.length > 4000) return { message: 'Keep the source to 4000 characters or fewer.', line: 1, col: 1 }
  const tokens: Token[] = []
  const lines = source.replace(/\r\n/g, '\n').split('\n')
  if (lines.length > 80) return { message: 'Keep the source to 80 lines or fewer.', line: 81, col: 1 }
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const line = lines[lineIndex]
    let col = 0
    while (col < line.length) {
      const ch = line[col]
      if (ch === ' ' || ch === '\t') {
        col += 1
        continue
      }
      if (ch === '#') break
      const start = col
      if (/[A-Za-z_]/.test(ch)) {
        col += 1
        while (col < line.length && /[A-Za-z0-9_]/.test(line[col])) col += 1
        tokens.push({ kind: 'ident', lexeme: line.slice(start, col), line: lineIndex + 1, col: start + 1 })
        continue
      }
      if (/[0-9]/.test(ch) || (ch === '-' && /[0-9]/.test(line[col + 1] ?? ''))) {
        col += 1
        while (col < line.length && /[0-9]/.test(line[col])) col += 1
        tokens.push({ kind: 'number', lexeme: line.slice(start, col), line: lineIndex + 1, col: start + 1 })
        continue
      }
      const two = line.slice(col, col + 2)
      if (['==', '!=', '<=', '>='].includes(two)) {
        tokens.push({ kind: 'op', lexeme: two, line: lineIndex + 1, col: col + 1 })
        col += 2
        continue
      }
      if ('=<>+-*/()'.includes(ch)) {
        tokens.push({ kind: ch === '(' || ch === ')' ? 'paren' : 'op', lexeme: ch, line: lineIndex + 1, col: col + 1 })
        col += 1
        continue
      }
      return { message: `Unexpected character “${ch}”.`, line: lineIndex + 1, col: col + 1 }
    }
    tokens.push({ kind: 'eol', lexeme: '', line: lineIndex + 1, col: line.length + 1 })
  }
  tokens.push({ kind: 'eof', lexeme: '', line: lines.length, col: 1 })
  return tokens
}

class Parser {
  index = 0
  tokens: Token[]
  ir: IrLine[] = []
  symbols: Record<string, number> = {}
  nextAddr = 0
  temp = 0
  label = 0
  loops = 0

  constructor(tokens: Token[]) {
    this.tokens = tokens
  }

  peek(): Token {
    return this.tokens[this.index] ?? this.tokens[this.tokens.length - 1]
  }

  eatEol() {
    while (this.peek().kind === 'eol') this.index += 1
  }

  fail(message: string, token = this.peek()): CompileError {
    return { message, line: token.line, col: token.col }
  }

  alloc(name: string, token: Token): number | CompileError {
    if (name in SENSOR_ADDR) return this.fail(`“${name}” is a sensor input and cannot be assigned.`, token)
    if (this.symbols[name] !== undefined) return this.symbols[name]
    if (this.nextAddr >= 16) return this.fail('This program needs more than 16 variable slots.', token)
    const address = this.nextAddr
    this.nextAddr += 1
    this.symbols[name] = address
    return address
  }

  fresh(): string {
    const name = `t${this.temp}`
    this.temp += 1
    return name
  }

  freshLabel(): string {
    const name = `L${this.label}`
    this.label += 1
    return name
  }

  parseProgram(): CompileError | null {
    this.eatEol()
    while (this.peek().kind !== 'eof') {
      const error = this.parseStatement()
      if (error) return error
      this.eatEol()
    }
    this.ir.push({ text: 'HALT', sourceLine: this.peek().line })
    return null
  }

  parseStatement(): CompileError | null {
    const token = this.peek()
    if (token.kind !== 'ident') return this.fail('Expected a statement.', token)
    if (token.lexeme === 'let') return this.parseLet()
    if (token.lexeme === 'set') return this.parseSet()
    if (token.lexeme === 'print') return this.parsePrint()
    if (token.lexeme === 'if') return this.parseIf()
    if (token.lexeme === 'while') return this.parseWhile()
    if (token.lexeme === 'repeat') return this.parseRepeat()
    if (token.lexeme === 'halt') {
      this.index += 1
      this.ir.push({ text: 'HALT', sourceLine: token.line })
      return null
    }
    if (token.lexeme === 'else' || token.lexeme === 'end') return this.fail(`Unexpected “${token.lexeme}”.`, token)
    return this.fail(`Unknown statement “${token.lexeme}”. Use let, set, print, if, while, repeat, or halt.`, token)
  }

  parseLet(): CompileError | null {
    const start = this.peek()
    this.index += 1
    const name = this.peek()
    if (name.kind !== 'ident') return this.fail('Expected a variable name after let.', name)
    this.index += 1
    if (this.peek().lexeme !== '=') return this.fail('Expected = in a let statement.', this.peek())
    this.index += 1
    const address = this.alloc(name.lexeme, name)
    if (typeof address !== 'number') return address
    const value = this.parseExpr()
    if (typeof value !== 'string') return value
    this.ir.push({ text: `STORE ${value}, [${name.lexeme}]`, sourceLine: start.line })
    return null
  }

  parseSet(): CompileError | null {
    const start = this.peek()
    this.index += 1
    const name = this.peek()
    if (name.kind !== 'ident') return this.fail('Expected a variable name after set.', name)
    this.index += 1
    if (this.symbols[name.lexeme] === undefined) return this.fail(`Variable “${name.lexeme}” was not declared with let.`, name)
    if (this.peek().lexeme !== '=') return this.fail('Expected = in a set statement.', this.peek())
    this.index += 1
    const value = this.parseExpr()
    if (typeof value !== 'string') return value
    this.ir.push({ text: `STORE ${value}, [${name.lexeme}]`, sourceLine: start.line })
    return null
  }

  parsePrint(): CompileError | null {
    const start = this.peek()
    this.index += 1
    const value = this.parseExpr()
    if (typeof value !== 'string') return value
    this.ir.push({ text: `OUT ${value}`, sourceLine: start.line })
    return null
  }

  parseCond(): { left: string; op: string; right: string } | CompileError {
    const left = this.parseExpr()
    if (typeof left !== 'string') return left
    const op = this.peek()
    if (!['==', '!=', '<', '>', '<=', '>='].includes(op.lexeme)) return this.fail('Expected a comparison such as ==, <, or >.', op)
    this.index += 1
    const right = this.parseExpr()
    if (typeof right !== 'string') return right
    return { left, op: op.lexeme, right }
  }

  emitCompare(cond: { left: string; op: string; right: string }, jumpIfFalse: string, line: number) {
    this.ir.push({ text: `CMP ${cond.left}, ${cond.right}`, sourceLine: line })
    if (cond.op === '==') this.ir.push({ text: `JNZ ${jumpIfFalse}`, sourceLine: line })
    else if (cond.op === '!=') this.ir.push({ text: `JZ ${jumpIfFalse}`, sourceLine: line })
    else if (cond.op === '<') {
      const swap = this.freshLabel()
      this.ir.push({ text: `JZ ${jumpIfFalse}`, sourceLine: line })
      this.ir.push({ text: `JN ${swap}`, sourceLine: line })
      this.ir.push({ text: `JMP ${jumpIfFalse}`, sourceLine: line })
      this.ir.push({ text: `${swap}:`, sourceLine: line })
    } else if (cond.op === '>') {
      const ok = this.freshLabel()
      this.ir.push({ text: `JZ ${jumpIfFalse}`, sourceLine: line })
      this.ir.push({ text: `JN ${jumpIfFalse}`, sourceLine: line })
      this.ir.push({ text: `JMP ${ok}`, sourceLine: line })
      this.ir.push({ text: `${ok}:`, sourceLine: line })
    } else if (cond.op === '<=') {
      const ok = this.freshLabel()
      this.ir.push({ text: `JZ ${ok}`, sourceLine: line })
      this.ir.push({ text: `JN ${ok}`, sourceLine: line })
      this.ir.push({ text: `JMP ${jumpIfFalse}`, sourceLine: line })
      this.ir.push({ text: `${ok}:`, sourceLine: line })
    } else {
      this.ir.push({ text: `JN ${jumpIfFalse}`, sourceLine: line })
    }
  }

  parseBlock(stops: string[]): CompileError | null {
    this.eatEol()
    while (this.peek().kind !== 'eof' && !(this.peek().kind === 'ident' && stops.includes(this.peek().lexeme))) {
      const error = this.parseStatement()
      if (error) return error
      this.eatEol()
    }
    return null
  }

  parseIf(): CompileError | null {
    const start = this.peek()
    this.index += 1
    const cond = this.parseCond()
    if ('message' in cond) return cond
    const otherwise = this.freshLabel()
    const done = this.freshLabel()
    this.emitCompare(cond, otherwise, start.line)
    const bodyError = this.parseBlock(['else', 'end'])
    if (bodyError) return bodyError
    if (this.peek().lexeme === 'else') {
      this.ir.push({ text: `JMP ${done}`, sourceLine: start.line })
      this.ir.push({ text: `${otherwise}:`, sourceLine: start.line })
      this.index += 1
      const elseError = this.parseBlock(['end'])
      if (elseError) return elseError
      this.ir.push({ text: `${done}:`, sourceLine: start.line })
    } else {
      this.ir.push({ text: `${otherwise}:`, sourceLine: start.line })
    }
    if (this.peek().lexeme !== 'end') return this.fail('Expected end to close the if statement.', this.peek())
    this.index += 1
    return null
  }

  parseWhile(): CompileError | null {
    const start = this.peek()
    this.index += 1
    this.loops += 1
    if (this.loops > 8) return this.fail('Use at most 8 loops.', start)
    const head = this.freshLabel()
    const done = this.freshLabel()
    this.ir.push({ text: `${head}:`, sourceLine: start.line })
    const cond = this.parseCond()
    if ('message' in cond) return cond
    this.emitCompare(cond, done, start.line)
    const bodyError = this.parseBlock(['end'])
    if (bodyError) return bodyError
    if (this.peek().lexeme !== 'end') return this.fail('Expected end to close the while loop.', this.peek())
    this.index += 1
    this.ir.push({ text: `JMP ${head}`, sourceLine: start.line })
    this.ir.push({ text: `${done}:`, sourceLine: start.line })
    return null
  }

  parseRepeat(): CompileError | null {
    const start = this.peek()
    this.index += 1
    const count = this.parseExpr()
    if (typeof count !== 'string') return count
    const counter = this.fresh()
    const head = this.freshLabel()
    const done = this.freshLabel()
    this.ir.push({ text: `${counter} = ${count}`, sourceLine: start.line })
    this.ir.push({ text: `${head}:`, sourceLine: start.line })
    this.ir.push({ text: `CMP ${counter}, 0`, sourceLine: start.line })
    this.ir.push({ text: `JZ ${done}`, sourceLine: start.line })
    this.ir.push({ text: `JN ${done}`, sourceLine: start.line })
    const bodyError = this.parseBlock(['end'])
    if (bodyError) return bodyError
    if (this.peek().lexeme !== 'end') return this.fail('Expected end to close the repeat block.', this.peek())
    this.index += 1
    const next = this.fresh()
    this.ir.push({ text: `${next} = ${counter} - 1`, sourceLine: start.line })
    this.ir.push({ text: `${counter} = ${next}`, sourceLine: start.line })
    this.ir.push({ text: `JMP ${head}`, sourceLine: start.line })
    this.ir.push({ text: `${done}:`, sourceLine: start.line })
    return null
  }

  parseExpr(): string | CompileError {
    let left = this.parseTerm()
    if (typeof left !== 'string') return left
    while (this.peek().lexeme === '+' || this.peek().lexeme === '-') {
      const op = this.peek().lexeme
      const line = this.peek().line
      this.index += 1
      const right = this.parseTerm()
      if (typeof right !== 'string') return right
      const dest = this.fresh()
      this.ir.push({ text: `${dest} = ${left} ${op} ${right}`, sourceLine: line })
      left = dest
    }
    return left
  }

  parseTerm(): string | CompileError {
    let left = this.parseFactor()
    if (typeof left !== 'string') return left
    while (this.peek().lexeme === '*') {
      const line = this.peek().line
      this.index += 1
      const right = this.parseFactor()
      if (typeof right !== 'string') return right
      const dest = this.fresh()
      this.ir.push({ text: `${dest} = ${left} * ${right}`, sourceLine: line })
      left = dest
    }
    return left
  }

  parseFactor(): string | CompileError {
    const token = this.peek()
    if (token.kind === 'number') {
      const value = Number(token.lexeme)
      if (!finiteInt(value) || value < -2048 || value > 2047) return this.fail('Use an integer from -2048 to 2047.', token)
      this.index += 1
      const dest = this.fresh()
      this.ir.push({ text: `${dest} = ${value}`, sourceLine: token.line })
      return dest
    }
    if (token.kind === 'ident') {
      this.index += 1
      const dest = this.fresh()
      if (token.lexeme in SENSOR_ADDR) {
        this.ir.push({ text: `${dest} = LOAD ${token.lexeme}`, sourceLine: token.line })
        return dest
      }
      if (this.symbols[token.lexeme] === undefined) return this.fail(`Unknown name “${token.lexeme}”. Declare it with let, or read a memory-mapped sensor name.`, token)
      this.ir.push({ text: `${dest} = LOAD ${token.lexeme}`, sourceLine: token.line })
      return dest
    }
    if (token.lexeme === '(') {
      this.index += 1
      const inner = this.parseExpr()
      if (typeof inner !== 'string') return inner
      if (this.peek().lexeme !== ')') return this.fail('Expected ).', this.peek())
      this.index += 1
      return inner
    }
    return this.fail('Expected a number, name, or parenthesized expression.', token)
  }
}

function addressOf(name: string, symbols: Record<string, number>): number | null {
  if (name in SENSOR_ADDR) return SENSOR_ADDR[name as SensorName]
  if (symbols[name] !== undefined) return symbols[name]
  return null
}

function lowerIr(ir: IrLine[], symbols: Record<string, number>): AsmLine[] | CompileError {
  const assembly: AsmLine[] = []
  const spills = new Map<string, number>()
  const freeSlots: number[] = []
  let nextSpill = 16
  const lastUse = new Map<string, number>()
  ir.forEach((item, index) => {
    for (const name of item.text.match(/t\d+/g) ?? []) lastUse.set(name, index)
  })
  const spillOf = (name: string, line: number): number | CompileError => {
    const existing = spills.get(name)
    if (existing !== undefined) return existing
    const recycled = freeSlots.pop()
    const address = recycled ?? nextSpill
    if (address >= MMIO_BASE) return { message: 'The program needs more temporary slots than the toy memory allows.', line, col: 1 }
    if (recycled === undefined) nextSpill += 1
    spills.set(name, address)
    return address
  }

  const labels = new Map<string, number>()
  type Pending = { text: string; sourceLine: number; word: number; jump?: string }
  const pending: Pending[] = []
  const emit = (text: string, sourceLine: number, word: number, jump?: string) => {
    pending.push({ text, sourceLine, word, jump })
  }
  const loadSpill = (name: string, reg: number, line: number): CompileError | null => {
    const address = spillOf(name, line)
    if (typeof address !== 'number') return address
    emit(`LOAD R${reg}, [${address}]`, line, encodeWord(OPCODES.LOAD, reg, 0, 0, address))
    return null
  }
  const storeSpill = (name: string, reg: number, line: number): CompileError | null => {
    const address = spillOf(name, line)
    if (typeof address !== 'number') return address
    emit(`STORE R${reg}, [${address}]`, line, encodeWord(OPCODES.STORE, 0, reg, 0, address))
    return null
  }

  for (let irIndex = 0; irIndex < ir.length; irIndex += 1) {
    const line = ir[irIndex]
    for (const [name, address] of [...spills.entries()]) {
      if ((lastUse.get(name) ?? -1) < irIndex) {
        spills.delete(name)
        freeSlots.push(address)
      }
    }
    const text = line.text.trim()
    if (text.endsWith(':')) {
      labels.set(text.slice(0, -1), pending.length)
      continue
    }
    if (text === 'HALT') {
      emit('HALT', line.sourceLine, encodeWord(OPCODES.HALT, 0, 0, 0, 0))
      continue
    }
    const load = text.match(/^(t\d+) = LOAD ([A-Za-z_][A-Za-z0-9_]*)$/)
    if (load) {
      const address = addressOf(load[2], symbols)
      if (address === null) return { message: `No memory slot for ${load[2]}.`, line: line.sourceLine, col: 1 }
      emit(`LOAD R0, [${address}]`, line.sourceLine, encodeWord(OPCODES.LOAD, 0, 0, 0, address))
      const stored = storeSpill(load[1], 0, line.sourceLine)
      if (stored) return stored
      continue
    }
    const imm = text.match(/^(t\d+) = (-?\d+)$/)
    if (imm) {
      const value = Number(imm[2])
      emit(`MOV R0, ${value}`, line.sourceLine, encodeWord(OPCODES.MOV_IMM, 0, 0, 0, value & 0xfff))
      const stored = storeSpill(imm[1], 0, line.sourceLine)
      if (stored) return stored
      continue
    }
    const copy = text.match(/^(t\d+) = (t\d+)$/)
    if (copy) {
      const loaded = loadSpill(copy[2], 0, line.sourceLine)
      if (loaded) return loaded
      const stored = storeSpill(copy[1], 0, line.sourceLine)
      if (stored) return stored
      continue
    }
    const arith = text.match(/^(t\d+) = (t\d+) ([+\-*]) (t\d+)$/)
    if (arith) {
      const left = loadSpill(arith[2], 0, line.sourceLine)
      if (left) return left
      const right = loadSpill(arith[4], 1, line.sourceLine)
      if (right) return right
      const opcode = arith[3] === '+' ? OPCODES.ADD : arith[3] === '-' ? OPCODES.SUB : OPCODES.MUL
      const name = arith[3] === '+' ? 'ADD' : arith[3] === '-' ? 'SUB' : 'MUL'
      emit(`${name} R2, R0, R1`, line.sourceLine, encodeWord(opcode, 2, 0, 1, 0))
      const stored = storeSpill(arith[1], 2, line.sourceLine)
      if (stored) return stored
      continue
    }
    const store = text.match(/^STORE (t\d+), \[([A-Za-z_][A-Za-z0-9_]*)\]$/)
    if (store) {
      const address = addressOf(store[2], symbols)
      if (address === null) return { message: `No memory slot for ${store[2]}.`, line: line.sourceLine, col: 1 }
      const loaded = loadSpill(store[1], 0, line.sourceLine)
      if (loaded) return loaded
      emit(`STORE R0, [${address}]`, line.sourceLine, encodeWord(OPCODES.STORE, 0, 0, 0, address))
      continue
    }
    const out = text.match(/^OUT (t\d+)$/)
    if (out) {
      const loaded = loadSpill(out[1], 0, line.sourceLine)
      if (loaded) return loaded
      emit('OUT R0', line.sourceLine, encodeWord(OPCODES.OUT, 0, 0, 0, 0))
      continue
    }
    const cmp = text.match(/^CMP (t\d+|-?\d+), (t\d+|-?\d+)$/)
    if (cmp) {
      const leftError = placeOperand(cmp[1], 0, pending, spillOf, line.sourceLine)
      if (leftError) return leftError
      const rightError = placeOperand(cmp[2], 1, pending, spillOf, line.sourceLine)
      if (rightError) return rightError
      emit('CMP R0, R1', line.sourceLine, encodeWord(OPCODES.CMP, 0, 0, 1, 0))
      continue
    }
    const jump = text.match(/^(JMP|JZ|JNZ|JN) (L\d+)$/)
    if (jump) {
      const opcode = jump[1] === 'JMP' ? OPCODES.JMP : jump[1] === 'JZ' ? OPCODES.JZ : jump[1] === 'JNZ' ? OPCODES.JNZ : OPCODES.JN
      emit(`${jump[1]} ${jump[2]}`, line.sourceLine, encodeWord(opcode, 0, 0, 0, 0), jump[2])
      continue
    }
    return { message: `Could not lower IR line “${text}”.`, line: line.sourceLine, col: 1 }
  }

  for (const item of pending) {
    if (!item.jump) {
      assembly.push({ text: item.text, sourceLine: item.sourceLine, word: item.word })
      continue
    }
    const target = labels.get(item.jump)
    if (target === undefined) return { message: `Missing label ${item.jump}.`, line: item.sourceLine, col: 1 }
    const decoded = decodeWord(item.word)
    const word = encodeWord(decoded.opcode, decoded.rd, decoded.rs, decoded.rt, target)
    assembly.push({ text: `${OP_NAMES[decoded.opcode]} ${target}`, sourceLine: item.sourceLine, word })
  }
  return assembly
}

function placeOperand(
  name: string,
  reg: number,
  pending: { text: string; sourceLine: number; word: number; jump?: string }[],
  spillOf: (name: string, line: number) => number | CompileError,
  line: number,
): CompileError | null {
  if (/^-?\d+$/.test(name)) {
    pending.push({ text: `MOV R${reg}, ${name}`, sourceLine: line, word: encodeWord(OPCODES.MOV_IMM, reg, 0, 0, Number(name) & 0xfff) })
    return null
  }
  const address = spillOf(name, line)
  if (typeof address !== 'number') return address
  pending.push({ text: `LOAD R${reg}, [${address}]`, sourceLine: line, word: encodeWord(OPCODES.LOAD, reg, 0, 0, address) })
  return null
}

export function compileSource(source: string): CompileResult {
  const sourceLines = source.replace(/\r\n/g, '\n').split('\n')
  const tokens = tokenize(source)
  if (!Array.isArray(tokens)) return { ok: false, error: tokens, sourceLines, ir: [], assembly: [], words: [], symbols: {} }
  const parser = new Parser(tokens)
  const parseError = parser.parseProgram()
  if (parseError) return { ok: false, error: parseError, sourceLines, ir: parser.ir, assembly: [], words: [], symbols: parser.symbols }
  const assembly = lowerIr(parser.ir, parser.symbols)
  if (!Array.isArray(assembly)) return { ok: false, error: assembly, sourceLines, ir: parser.ir, assembly: [], words: [], symbols: parser.symbols }
  if (assembly.length > MAX_INSTRUCTIONS) {
    return { ok: false, error: { message: 'The compiled program exceeds 256 instruction words.', line: 1, col: 1 }, sourceLines, ir: parser.ir, assembly, words: [], symbols: parser.symbols }
  }
  const words = assembly.map((line, address) => ({
    address,
    hex: toHex32(line.word),
    binary: toBinary32(line.word),
    meaning: line.text,
    word: line.word,
    sourceLine: line.sourceLine,
  }))
  return { ok: true, sourceLines, ir: parser.ir, assembly, words, symbols: parser.symbols }
}

export function createCpu(words: EncodedWord[], sensors?: Partial<Record<SensorName, number>>): CpuState {
  const memory = Array.from({ length: MEMORY_WORDS }, () => 0)
  for (const [name, address] of Object.entries(SENSOR_ADDR)) {
    const value = sensors?.[name as SensorName]
    memory[address] = wrap32(typeof value === 'number' ? value : DEFAULT_SENSORS[name as SensorName])
  }
  return {
    pc: 0,
    ir: 0,
    registers: Array.from({ length: 8 }, () => 0),
    memory,
    zero: false,
    negative: false,
    output: [],
    steps: 0,
    halted: words.length === 0,
    phase: words.length === 0 ? 'Halted' : 'Fetch',
    error: '',
    sourceLine: words[0]?.sourceLine ?? 1,
  }
}

export function writeSensors(state: CpuState, sensors: Partial<Record<SensorName, number>>): CpuState {
  const memory = state.memory.slice()
  for (const [name, address] of Object.entries(SENSOR_ADDR)) {
    const value = sensors[name as SensorName]
    if (typeof value === 'number' && Number.isFinite(value)) memory[address] = wrap32(value)
  }
  return { ...state, memory }
}

export function stepCpu(state: CpuState, program: EncodedWord[]): CpuState {
  if (state.halted) return { ...state, phase: 'Halted' }
  if (state.steps >= MAX_CYCLES) return { ...state, halted: true, phase: 'Halted', error: 'Step limit reached.' }
  if (state.pc < 0 || state.pc >= program.length) return { ...state, halted: true, phase: 'Halted', error: 'Program counter left the compiled program.' }
  const fetched = program[state.pc]
  const decoded = decodeWord(fetched.word)
  const registers = state.registers.slice()
  const memory = state.memory.slice()
  let pc = state.pc + 1
  let zero = state.zero
  let negative = state.negative
  const output = state.output.slice()
  const rd = decoded.rd
  const rs = decoded.rs
  const rt = decoded.rt
  if (rd > 7 || rs > 7 || rt > 7) return { ...state, halted: true, phase: 'Halted', error: 'Register field is outside R0–R7.' }

  const needReg = (index: number) => wrap32(registers[index] ?? 0)

  switch (decoded.opcode) {
    case OPCODES.MOV_IMM: {
      const imm = decoded.imm & 0x800 ? decoded.imm - 0x1000 : decoded.imm
      registers[rd] = wrap32(imm)
      break
    }
    case OPCODES.MOV_REG:
      registers[rd] = needReg(rs)
      break
    case OPCODES.LOAD:
      if (decoded.imm >= MEMORY_WORDS) return { ...state, halted: true, phase: 'Halted', error: 'LOAD address is outside the 64-word memory.' }
      registers[rd] = wrap32(memory[decoded.imm] ?? 0)
      break
    case OPCODES.STORE:
      if (decoded.imm >= MEMORY_WORDS) return { ...state, halted: true, phase: 'Halted', error: 'STORE address is outside the 64-word memory.' }
      if (decoded.imm >= MMIO_BASE) return { ...state, halted: true, phase: 'Halted', error: 'Sensor addresses are read-only.' }
      memory[decoded.imm] = needReg(rs)
      break
    case OPCODES.ADD:
      registers[rd] = wrap32(needReg(rs) + needReg(rt))
      break
    case OPCODES.SUB:
      registers[rd] = wrap32(needReg(rs) - needReg(rt))
      break
    case OPCODES.MUL:
      registers[rd] = wrap32(Math.imul(needReg(rs), needReg(rt)))
      break
    case OPCODES.CMP: {
      const diff = wrap32(needReg(rs) - needReg(rt))
      zero = diff === 0
      negative = diff < 0
      break
    }
    case OPCODES.JMP:
      pc = decoded.imm
      break
    case OPCODES.JZ:
      if (state.zero) pc = decoded.imm
      break
    case OPCODES.JNZ:
      if (!state.zero) pc = decoded.imm
      break
    case OPCODES.JN:
      if (state.negative) pc = decoded.imm
      break
    case OPCODES.OUT:
      output.push(needReg(rs))
      break
    case OPCODES.HALT:
      return {
        ...state,
        ir: fetched.word,
        pc: state.pc,
        registers,
        memory,
        steps: state.steps + 1,
        halted: true,
        phase: 'Halted',
        sourceLine: fetched.sourceLine,
        zero,
        negative,
        output,
      }
    default:
      return { ...state, halted: true, phase: 'Halted', error: `Unknown opcode ${decoded.opcode}.` }
  }

  if (pc < 0 || pc > program.length) return { ...state, halted: true, phase: 'Halted', error: 'Jump target is outside the program.' }
  const done = pc >= program.length
  return {
    pc,
    ir: fetched.word,
    registers,
    memory,
    zero,
    negative,
    output,
    steps: state.steps + 1,
    halted: done,
    phase: done ? 'Halted' : 'Execute',
    error: '',
    sourceLine: fetched.sourceLine,
  }
}

export function runCpu(state: CpuState, program: EncodedWord[], limit = MAX_CYCLES): CpuState {
  let current = state
  const cap = Math.max(1, Math.min(MAX_CYCLES, limit))
  while (!current.halted && current.steps < cap) current = stepCpu(current, program)
  if (!current.halted && current.steps >= cap) return { ...current, halted: true, phase: 'Halted', error: 'Step limit reached.' }
  return current
}

export function illustrationFor(line: string): { arm: string; riscv: string; x86: string } {
  const text = line.trim()
  if (text.startsWith('MOV')) return { arm: 'MOV W0, #imm', riscv: 'li t0, imm', x86: 'mov eax, imm' }
  if (text.startsWith('LOAD')) return { arm: 'LDR W0, [addr]', riscv: 'lw t0, addr(zero)', x86: 'mov eax, [addr]' }
  if (text.startsWith('STORE')) return { arm: 'STR W0, [addr]', riscv: 'sw t0, addr(zero)', x86: 'mov [addr], eax' }
  if (text.startsWith('ADD')) return { arm: 'ADD W0, W1, W2', riscv: 'add t0, t1, t2', x86: 'add eax, ebx' }
  if (text.startsWith('SUB')) return { arm: 'SUB W0, W1, W2', riscv: 'sub t0, t1, t2', x86: 'sub eax, ebx' }
  if (text.startsWith('MUL')) return { arm: 'MUL W0, W1, W2', riscv: 'mul t0, t1, t2', x86: 'imul eax, ebx' }
  if (text.startsWith('CMP')) return { arm: 'CMP W0, W1', riscv: 'sub t0, t1, t2', x86: 'cmp eax, ebx' }
  if (text.startsWith('JMP')) return { arm: 'B label', riscv: 'jal zero, label', x86: 'jmp label' }
  if (text.startsWith('JZ') || text.startsWith('JN')) return { arm: 'B.EQ label', riscv: 'beq t0, zero, label', x86: 'je label' }
  if (text.startsWith('JNZ')) return { arm: 'B.NE label', riscv: 'bne t0, zero, label', x86: 'jne label' }
  if (text.startsWith('OUT')) return { arm: 'classroom output only', riscv: 'classroom output only', x86: 'classroom output only' }
  return { arm: 'classroom halt', riscv: 'classroom halt', x86: 'classroom halt' }
}

export function assemblyText(result: CompileResult): string {
  return ['; Educational GV-32 toy assembly. Not an OS executable.', ...result.assembly.map((line, index) => `${String(index).padStart(2, '0')}  ${line.text}`)].join('\n')
}

export function hexText(result: CompileResult): string {
  return ['; Educational GV-32 toy hex. Not an OS executable.', ...result.words.map((word) => `${String(word.address).padStart(2, '0')}  ${word.hex}  ${word.meaning}`)].join('\n')
}

export function walkthroughMarkdown(source: string, result: CompileResult): string {
  return [
    '# Machine Code Lab walkthrough',
    '',
    MACHINE_NOTE,
    '',
    '## Source',
    '```',
    source,
    '```',
    '',
    '## IR',
    ...result.ir.map((line) => `- ${line.text}`),
    '',
    '## Assembly',
    '```',
    assemblyText(result),
    '```',
    '',
    '## Hex',
    '```',
    hexText(result),
    '```',
    '',
  ].join('\n')
}

export function importForgeSnippet(source: string, keywords: Record<string, string>): { source: string; note: string } {
  const replacements: [string, string][] = [
    [keywords.let, 'let'],
    [keywords.set, 'set'],
    [keywords.print, 'print'],
    [keywords.if, 'if'],
    [keywords.else, 'else'],
    [keywords.while, 'while'],
    [keywords.repeat, 'repeat'],
    [keywords.end, 'end'],
  ]
  let next = source.replace(/\r\n/g, '\n')
  next = next.replace(/[{}]/g, '')
  for (const [from, to] of replacements) {
    if (!from || from === to) continue
    next = next.replace(new RegExp(`\\b${from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g'), to)
  }
  next = next.replace(/"[^"]*"/g, '1')
  const compiled = compileSource(next)
  if (!compiled.ok) return { source: next, note: compiled.error ? `Imported text is not compatible yet: ${compiled.error.message} (line ${compiled.error.line}, column ${compiled.error.col}).` : 'Imported text is not compatible.' }
  return { source: next, note: 'Imported a compatible Language Forge snippet.' }
}

export function convertWord(unsigned: number): { unsigned: number; signed: number; hex: string; binary: string } | { error: string } {
  if (!Number.isInteger(unsigned) || unsigned < 0 || unsigned > 65535) return { error: 'Enter an unsigned integer from 0 to 65535.' }
  const signed = unsigned > 32767 ? unsigned - 65536 : unsigned
  return { unsigned, signed, hex: unsigned.toString(16).toUpperCase().padStart(4, '0'), binary: unsigned.toString(2).padStart(16, '0') }
}

export function pascalForce(pressureBar: number, areaM2: number): { forceN: number; pressurePa: number } | { error: string } {
  if (!Number.isFinite(pressureBar) || !Number.isFinite(areaM2)) return { error: 'Pressure and area must be finite.' }
  if (pressureBar < 0 || pressureBar > 250 || areaM2 <= 0 || areaM2 > 1) return { error: 'Use a pressure from 0 to 250 bar and a small positive piston area.' }
  const pressurePa = pressureBar * 100000
  const forceN = pressurePa * areaM2
  if (!Number.isFinite(pressurePa) || !Number.isFinite(forceN)) return { error: 'The force calculation overflowed.' }
  return { forceN, pressurePa }
}

export function asciiBytes(text: string): { char: string; hex: string; binary: string }[] | { error: string } {
  if (text.length > 32) return { error: 'Keep ASCII text to 32 characters or fewer.' }
  const rows = []
  for (const char of text) {
    const code = char.charCodeAt(0)
    if (code > 127) return { error: 'Use ASCII characters only.' }
    rows.push({ char, hex: code.toString(16).toUpperCase().padStart(2, '0'), binary: code.toString(2).padStart(8, '0') })
  }
  return rows
}

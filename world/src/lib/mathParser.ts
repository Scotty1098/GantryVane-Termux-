export type AngleMode = 'deg' | 'rad'

export type MathResult = { ok: true; value: number } | { ok: false; error: string }

type Token =
  | { kind: 'num'; value: number }
  | { kind: 'id'; value: string }
  | { kind: 'op'; value: string }

const MAX_LEN = 240
const MAX_DEPTH = 32
const MAX_FACT = 170
const MAX_ABS = 1e100
const FUNCS = new Set(['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sqrt', 'cbrt', 'abs', 'log', 'ln', 'exp', 'floor', 'ceil', 'round'])

function fail(error: string): MathResult {
  return { ok: false, error }
}

function finite(value: number): MathResult {
  if (Number.isNaN(value)) return fail('The result is not a real number.')
  if (!Number.isFinite(value)) return fail('The result overflowed the safe numeric range.')
  if (Math.abs(value) > MAX_ABS) return fail('The result overflowed the safe numeric range.')
  return { ok: true, value }
}

function tokenize(source: string): Token[] | string {
  const tokens: Token[] = []
  let i = 0
  while (i < source.length) {
    const ch = source[i]
    if (/\s/.test(ch)) {
      i += 1
      continue
    }
    if (/[0-9.]/.test(ch)) {
      let raw = ''
      let dots = 0
      while (i < source.length && /[0-9.]/.test(source[i])) {
        if (source[i] === '.') dots += 1
        raw += source[i]
        i += 1
      }
      if (dots > 1 || raw === '.') return 'A number is not valid.'
      const value = Number(raw)
      if (!Number.isFinite(value)) return 'A number is outside the safe range.'
      tokens.push({ kind: 'num', value })
      continue
    }
    if (/[A-Za-zπφ]/.test(ch)) {
      let raw = ''
      while (i < source.length && /[A-Za-zπφ]/.test(source[i])) {
        raw += source[i]
        i += 1
      }
      tokens.push({ kind: 'id', value: raw.toLowerCase() })
      continue
    }
    if ('+-*/^!(),'.includes(ch)) {
      tokens.push({ kind: 'op', value: ch === '×' ? '*' : ch })
      i += 1
      continue
    }
    if (ch === '×' || ch === '÷' || ch === '−') {
      tokens.push({ kind: 'op', value: ch === '×' ? '*' : ch === '÷' ? '/' : '-' })
      i += 1
      continue
    }
    return `Unexpected character “${ch}”.`
  }
  return tokens
}

function insertImplicit(tokens: Token[]): Token[] {
  const next: Token[] = []
  for (const token of tokens) {
    const prev = next[next.length - 1]
    const prevEnds = prev && (prev.kind === 'num' || prev.kind === 'id' || (prev.kind === 'op' && (prev.value === ')' || prev.value === '!')))
    const starts = token.kind === 'num' || token.kind === 'id' || (token.kind === 'op' && token.value === '(')
    if (prevEnds && starts) next.push({ kind: 'op', value: '*' })
    next.push(token)
  }
  return next
}

class Parser {
  private index = 0
  private depth = 0
  private tokens: Token[]
  private vars: Record<string, number>
  private angle: AngleMode
  constructor(tokens: Token[], vars: Record<string, number>, angle: AngleMode) {
    this.tokens = tokens
    this.vars = vars
    this.angle = angle
  }

  parse(): MathResult {
    if (!this.tokens.length) return fail('Enter an expression.')
    const value = this.expression()
    if (!value.ok) return value
    if (this.index !== this.tokens.length) return fail('The expression has leftover symbols.')
    return value
  }

  private peek(): Token | undefined {
    return this.tokens[this.index]
  }

  private take(): Token | undefined {
    const token = this.tokens[this.index]
    this.index += 1
    return token
  }

  private expression(): MathResult {
    let left = this.term()
    if (!left.ok) return left
    while (this.peek()?.kind === 'op' && (this.peek()?.value === '+' || this.peek()?.value === '-')) {
      const op = this.take()?.value
      const right = this.term()
      if (!right.ok) return right
      left = finite(op === '+' ? left.value + right.value : left.value - right.value)
      if (!left.ok) return left
    }
    return left
  }

  private term(): MathResult {
    let left = this.power()
    if (!left.ok) return left
    while (this.peek()?.kind === 'op' && (this.peek()?.value === '*' || this.peek()?.value === '/')) {
      const op = this.take()?.value
      const right = this.power()
      if (!right.ok) return right
      if (op === '/' && right.value === 0) return fail('Division by zero is not allowed.')
      left = finite(op === '*' ? left.value * right.value : left.value / right.value)
      if (!left.ok) return left
    }
    return left
  }

  private power(): MathResult {
    const left = this.unary()
    if (!left.ok) return left
    if (this.peek()?.kind === 'op' && this.peek()?.value === '^') {
      this.take()
      const right = this.power()
      if (!right.ok) return right
      if (Math.abs(right.value) > 1000) return fail('The exponent is outside the safe bound.')
      if (left.value < 0 && !Number.isInteger(right.value)) return fail('A negative base needs an integer exponent.')
      return finite(left.value ** right.value)
    }
    return left
  }

  private unary(): MathResult {
    if (this.peek()?.kind === 'op' && (this.peek()?.value === '+' || this.peek()?.value === '-')) {
      const op = this.take()?.value
      const value = this.unary()
      if (!value.ok) return value
      return op === '-' ? finite(-value.value) : value
    }
    return this.postfix()
  }

  private postfix(): MathResult {
    let value = this.primary()
    if (!value.ok) return value
    while (this.peek()?.kind === 'op' && this.peek()?.value === '!') {
      this.take()
      if (!Number.isInteger(value.value) || value.value < 0) return fail('Factorial needs a whole number from 0 upward.')
      if (value.value > MAX_FACT) return fail(`Factorial is capped at ${MAX_FACT} to avoid overflow.`)
      let result = 1
      for (let n = 2; n <= value.value; n += 1) result *= n
      value = finite(result)
      if (!value.ok) return value
    }
    return value
  }

  private primary(): MathResult {
    this.depth += 1
    if (this.depth > MAX_DEPTH) return fail('The expression is nested too deeply.')
    const token = this.take()
    if (!token) return fail('The expression ended too soon.')
    if (token.kind === 'num') {
      this.depth -= 1
      return finite(token.value)
    }
    if (token.kind === 'id') {
      const name = token.value === 'π' ? 'pi' : token.value === 'φ' ? 'phi' : token.value
      if (this.peek()?.kind === 'op' && this.peek()?.value === '(') {
        this.take()
        const arg = this.expression()
        if (!arg.ok) return arg
        if (!(this.peek()?.kind === 'op' && this.peek()?.value === ')')) return fail('A closing parenthesis is missing.')
        this.take()
        this.depth -= 1
        return this.call(name, arg.value)
      }
      this.depth -= 1
      if (name === 'pi') return finite(Math.PI)
      if (name === 'e') return finite(Math.E)
      if (name === 'phi') return finite((1 + Math.sqrt(5)) / 2)
      if (name in this.vars) return finite(this.vars[name])
      return fail(`Unknown name “${token.value}”.`)
    }
    if (token.kind === 'op' && token.value === '(') {
      const value = this.expression()
      if (!value.ok) return value
      if (!(this.peek()?.kind === 'op' && this.peek()?.value === ')')) return fail('A closing parenthesis is missing.')
      this.take()
      this.depth -= 1
      return value
    }
    return fail('The expression syntax is not valid.')
  }

  private call(name: string, arg: number): MathResult {
    if (!FUNCS.has(name)) return fail(`Unknown function “${name}”.`)
    const toRad = (value: number) => (this.angle === 'deg' ? (value * Math.PI) / 180 : value)
    const fromRad = (value: number) => (this.angle === 'deg' ? (value * 180) / Math.PI : value)
    if (name === 'sin') return finite(Math.sin(toRad(arg)))
    if (name === 'cos') return finite(Math.cos(toRad(arg)))
    if (name === 'tan') {
      const radians = toRad(arg)
      if (Math.abs(Math.cos(radians)) < 1e-12) return fail('Tangent is undefined at this angle.')
      return finite(Math.tan(radians))
    }
    if (name === 'asin') {
      if (arg < -1 || arg > 1) return fail('Inverse sine needs a value from -1 to 1.')
      return finite(fromRad(Math.asin(arg)))
    }
    if (name === 'acos') {
      if (arg < -1 || arg > 1) return fail('Inverse cosine needs a value from -1 to 1.')
      return finite(fromRad(Math.acos(arg)))
    }
    if (name === 'atan') return finite(fromRad(Math.atan(arg)))
    if (name === 'sqrt') {
      if (arg < 0) return fail('Square root needs a value of 0 or greater.')
      return finite(Math.sqrt(arg))
    }
    if (name === 'cbrt') return finite(Math.cbrt(arg))
    if (name === 'abs') return finite(Math.abs(arg))
    if (name === 'log') {
      if (arg <= 0) return fail('Log needs a value greater than 0.')
      return finite(Math.log10(arg))
    }
    if (name === 'ln') {
      if (arg <= 0) return fail('Natural log needs a value greater than 0.')
      return finite(Math.log(arg))
    }
    if (name === 'exp') return finite(Math.exp(arg))
    if (name === 'floor') return finite(Math.floor(arg))
    if (name === 'ceil') return finite(Math.ceil(arg))
    return finite(Math.round(arg))
  }
}

export function evaluateExpression(source: string, vars: Record<string, number> = {}, angle: AngleMode = 'rad'): MathResult {
  const text = source.trim()
  if (!text) return fail('Enter an expression.')
  if (text.length > MAX_LEN) return fail('That expression is too long.')
  const tokens = tokenize(text)
  if (typeof tokens === 'string') return fail(tokens)
  return new Parser(insertImplicit(tokens), vars, angle).parse()
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return 'undefined'
  if (Object.is(value, -0)) return '0'
  const abs = Math.abs(value)
  if (abs !== 0 && (abs >= 1e12 || abs < 1e-9)) return value.toExponential(8).replace(/\.?0+e/, 'e')
  return Number(value.toPrecision(12)).toString()
}

export function sampleExpression(source: string, x: number, angle: AngleMode): number | null {
  const result = evaluateExpression(source, { x }, angle)
  return result.ok ? result.value : null
}

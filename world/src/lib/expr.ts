type Tok =
  | { t: 'num'; v: number }
  | { t: 'str'; v: string }
  | { t: 'id'; v: string }
  | { t: 'op'; v: string }

export function tokenizeExpr(source: string): Tok[] {
  const tokens: Tok[] = []
  let i = 0
  while (i < source.length) {
    const ch = source[i]
    if (/\s/.test(ch)) {
      i += 1
      continue
    }
    if (ch === '"' || ch === "'") {
      const quote = ch
      i += 1
      let value = ''
      while (i < source.length && source[i] !== quote) {
        value += source[i]
        i += 1
      }
      if (source[i] !== quote) throw new Error('Unclosed string')
      i += 1
      tokens.push({ t: 'str', v: value })
      continue
    }
    if (/[0-9.]/.test(ch)) {
      let raw = ''
      while (i < source.length && /[0-9.]/.test(source[i])) {
        raw += source[i]
        i += 1
      }
      const value = Number(raw)
      if (!Number.isFinite(value)) throw new Error(`Bad number ${raw}`)
      tokens.push({ t: 'num', v: value })
      continue
    }
    if (/[A-Za-z_]/.test(ch)) {
      let raw = ''
      while (i < source.length && /[A-Za-z0-9_]/.test(source[i])) {
        raw += source[i]
        i += 1
      }
      tokens.push({ t: 'id', v: raw })
      continue
    }
    const two = source.slice(i, i + 2)
    if (['==', '!=', '<=', '>='].includes(two)) {
      tokens.push({ t: 'op', v: two })
      i += 2
      continue
    }
    if ('+-*/()<>'.includes(ch)) {
      tokens.push({ t: 'op', v: ch })
      i += 1
      continue
    }
    throw new Error(`Unexpected character "${ch}"`)
  }
  return tokens
}

export function evalExpr(source: string, vars: Map<string, number | string>, truthyWords = true): number | string | boolean {
  const tokens = tokenizeExpr(source)
  let pos = 0

  const peek = () => tokens[pos]
  const eat = (value?: string) => {
    const tok = tokens[pos]
    if (!tok) throw new Error('Unexpected end of expression')
    if (value && !(tok.t === 'op' && tok.v === value) && !(tok.t === 'id' && tok.v === value)) {
      throw new Error(`Expected ${value}`)
    }
    pos += 1
    return tok
  }

  const parseOr = (): number | string | boolean => {
    let left = parseAnd()
    while (peek()?.t === 'id' && peek()?.v === 'or') {
      eat()
      const right = parseAnd()
      left = Boolean(left) || Boolean(right)
    }
    return left
  }

  const parseAnd = (): number | string | boolean => {
    let left = parseNot()
    while (peek()?.t === 'id' && peek()?.v === 'and') {
      eat()
      const right = parseNot()
      left = Boolean(left) && Boolean(right)
    }
    return left
  }

  const parseNot = (): number | string | boolean => {
    if (peek()?.t === 'id' && peek()?.v === 'not') {
      eat()
      return !parseNot()
    }
    return parseCmp()
  }

  const parseCmp = (): number | string | boolean => {
    const left = parseSum()
    const tok = peek()
    if (tok?.t === 'op' && ['==', '!=', '<', '>', '<=', '>='].includes(tok.v)) {
      eat()
      const right = parseSum()
      if (tok.v === '==') return left === right
      if (tok.v === '!=') return left !== right
      const a = Number(left)
      const b = Number(right)
      if (tok.v === '<') return a < b
      if (tok.v === '>') return a > b
      if (tok.v === '<=') return a <= b
      return a >= b
    }
    return left
  }

  const parseSum = (): number | string | boolean => {
    let left = parseTerm()
    while (peek()?.t === 'op' && (peek()?.v === '+' || peek()?.v === '-')) {
      const op = eat().v
      const right = parseTerm()
      if (op === '+' && (typeof left === 'string' || typeof right === 'string')) {
        left = String(left) + String(right)
      } else {
        left = op === '+' ? Number(left) + Number(right) : Number(left) - Number(right)
      }
    }
    return left
  }

  const parseTerm = (): number | string | boolean => {
    let left = parseFactor()
    while (peek()?.t === 'op' && (peek()?.v === '*' || peek()?.v === '/')) {
      const op = eat().v
      const right = parseFactor()
      if (op === '/' && Number(right) === 0) throw new Error('Division by zero')
      left = op === '*' ? Number(left) * Number(right) : Number(left) / Number(right)
    }
    return left
  }

  const parseFactor = (): number | string | boolean => {
    const tok = peek()
    if (!tok) throw new Error('Unexpected end of expression')
    if (tok.t === 'op' && tok.v === '-') {
      eat()
      return -Number(parseFactor())
    }
    if (tok.t === 'op' && tok.v === '(') {
      eat('(')
      const value = parseOr()
      eat(')')
      return value
    }
    if (tok.t === 'num') {
      eat()
      return tok.v
    }
    if (tok.t === 'str') {
      eat()
      return tok.v
    }
    if (tok.t === 'id') {
      eat()
      if (truthyWords && tok.v === 'true') return true
      if (truthyWords && tok.v === 'false') return false
      if (!vars.has(tok.v)) throw new Error(`Unknown name "${tok.v}"`)
      return vars.get(tok.v) as number | string
    }
    throw new Error('Invalid expression')
  }

  const value = parseOr()
  if (pos !== tokens.length) throw new Error('Unexpected input after expression')
  return value
}

export function isTruthy(value: number | string | boolean): boolean {
  return Boolean(value)
}

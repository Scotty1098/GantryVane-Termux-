import type { KeywordMap } from '../types'
import { uid } from './storage'

export const FORGE_NOTE = 'Local rule- and template-assisted language designer. This is not AGI and it does not train a neural compiler. Programs run only in a step-bounded TypeScript interpreter.'

export const KEYWORD_KEYS = ['let', 'set', 'print', 'if', 'else', 'repeat', 'while', 'fn', 'return', 'true', 'false', 'end'] as const
export type KeywordKey = (typeof KEYWORD_KEYS)[number]
export type ForgeKeywords = Record<KeywordKey, string>

export type SyntaxStyle = 'braces' | 'keyword-end'
export type CommentPrefix = '#' | '//' | '--'
export type Paradigm = 'Friendly / Readable' | 'Minimal Expression' | 'Robot / Command DSL' | 'Space / Telemetry DSL' | 'Math / Formula DSL' | 'Rules / State DSL'

export type LanguageSpec = {
  id: string
  name: string
  extension: string
  paradigm: Paradigm
  style: SyntaxStyle
  comment: CommentPrefix
  keywords: ForgeKeywords
  samples: string[]
}

export type ForgeToken = { type: string; lexeme: string; line: number; col: number }

export type ForgeRun = {
  ok: boolean
  tokens: ForgeToken[]
  ast: unknown
  output: string[]
  steps: number
  error?: string
}

export const PARADIGMS: Paradigm[] = [
  'Friendly / Readable',
  'Minimal Expression',
  'Robot / Command DSL',
  'Space / Telemetry DSL',
  'Math / Formula DSL',
  'Rules / State DSL',
]

export const DEFAULT_KEYWORDS: ForgeKeywords = {
  let: 'let',
  set: 'set',
  print: 'print',
  if: 'if',
  else: 'else',
  repeat: 'repeat',
  while: 'while',
  fn: 'fn',
  return: 'return',
  true: 'true',
  false: 'false',
  end: 'end',
}

const THEMES: Record<Paradigm, ForgeKeywords> = {
  'Friendly / Readable': { let: 'remember', set: 'change', print: 'show', if: 'when', else: 'otherwise', repeat: 'again', while: 'during', fn: 'task', return: 'give', true: 'yes', false: 'no', end: 'done' },
  'Minimal Expression': { let: 'v', set: 's', print: 'p', if: 'q', else: 'e', repeat: 'r', while: 'w', fn: 'f', return: 'ret', true: 't', false: 'n', end: 'z' },
  'Robot / Command DSL': { let: 'store', set: 'move', print: 'say', if: 'check', else: 'fallback', repeat: 'cycle', while: 'hold', fn: 'routine', return: 'yield', true: 'on', false: 'off', end: 'halt' },
  'Space / Telemetry DSL': { let: 'load', set: 'trim', print: 'telem', if: 'gate', else: 'bypass', repeat: 'tick', while: 'coast', fn: 'proc', return: 'send', true: 'lock', false: 'drift', end: 'close' },
  'Math / Formula DSL': { let: 'given', set: 'update', print: 'result', if: 'case', else: 'other', repeat: 'times', while: 'until', fn: 'formula', return: 'equals', true: 'yes', false: 'no', end: 'qed' },
  'Rules / State DSL': { let: 'state', set: 'become', print: 'note', if: 'rule', else: 'fallback', repeat: 'each', while: 'keep', fn: 'policy', return: 'decide', true: 'allow', false: 'deny', end: 'stop' },
}

const MAX_STEPS = 4000
const MAX_LOOP = 1000
const MAX_DEPTH = 40
const MAX_LINES = 80
const MAX_CHARS = 4000
const MAX_SOURCE = 8000

export function keywordProblem(keywords: ForgeKeywords): string {
  const values = KEYWORD_KEYS.map((key) => keywords[key].trim())
  if (values.some((item) => !/^[A-Za-z_][A-Za-z0-9_]*$/.test(item))) return 'Each keyword must be a valid identifier.'
  const seen = new Map<string, string>()
  for (const key of KEYWORD_KEYS) {
    const word = keywords[key].trim().toLowerCase()
    const prior = seen.get(word)
    if (prior) return `Keyword collision: ${prior} and ${key} both use “${keywords[key].trim()}”.`
    seen.set(word, key)
  }
  return ''
}

export function specProblem(spec: LanguageSpec): string {
  if (!spec.name.trim() || spec.name.trim().length > 40) return 'Enter a language name of 1 to 40 characters.'
  if (!/^\.[a-z][a-z0-9]{0,7}$/.test(spec.extension)) return 'Use a file extension such as .orb, .gvn, or .flux.'
  if (!PARADIGMS.includes(spec.paradigm)) return 'Choose a starter paradigm.'
  if (spec.style !== 'braces' && spec.style !== 'keyword-end') return 'Choose Keyword/End or braces.'
  if (spec.comment !== '#' && spec.comment !== '//' && spec.comment !== '--') return 'Choose a comment prefix.'
  const keys = keywordProblem(spec.keywords)
  if (keys) return keys
  if (!Array.isArray(spec.samples) || spec.samples.length > 8 || spec.samples.some((item) => typeof item !== 'string' || item.length > MAX_SOURCE)) {
    return 'Sample programs are not valid.'
  }
  return ''
}

function block(style: SyntaxStyle, open: string, lines: string[], endWord: string): string {
  if (style === 'braces') return `${open} {\n${lines.map((line) => `  ${line}`).join('\n')}\n}`
  return `${open}\n${lines.map((line) => `  ${line}`).join('\n')}\n${endWord}`
}

export function starterSamples(spec: Pick<LanguageSpec, 'style' | 'keywords' | 'comment'>): string[] {
  const k = spec.keywords
  const c = spec.comment
  const hello = `${c} starter\n${k.let} speed = 2\n${block(spec.style, `${k.repeat} 3`, [`${k.print} speed`, `${k.set} speed = speed + 1`], k.end)}\n${block(spec.style, `${k.if} speed > 4`, [`${k.print} "ready"`], k.end)}`
  const branch = `${k.let} ready = ${k.true}\n${spec.style === 'braces' ? `${k.if} ready {\n  ${k.print} "go"\n} ${k.else} {\n  ${k.print} "hold"\n}` : `${k.if} ready\n  ${k.print} "go"\n${k.else}\n  ${k.print} "hold"\n${k.end}`}`
  const fn = `${spec.style === 'braces' ? `${k.fn} add(a, b) {\n  ${k.return} a + b\n}` : `${k.fn} add(a, b)\n  ${k.return} a + b\n${k.end}`}\n${k.print} add(2, 3)`
  return [hello, branch, fn]
}

export function loopPreset(spec: Pick<LanguageSpec, 'style' | 'keywords'>): string {
  const k = spec.keywords
  return `${k.let} n = 0\n${block(spec.style, `${k.while} ${k.true}`, [`${k.set} n = n + 1`], k.end)}\n${k.print} n`
}

export function grammarSummary(spec: LanguageSpec): string {
  const k = spec.keywords
  const blockRule = spec.style === 'braces' ? 'block = "{" statement* "}"' : `block = statement* ${k.end}`
  return [
    `program = statement*`,
    `statement = letStmt | setStmt | printStmt | ifStmt | repeatStmt | whileStmt | fnStmt | returnStmt`,
    `letStmt = "${k.let}" ident "=" expr`,
    `setStmt = "${k.set}" ident "=" expr`,
    `printStmt = "${k.print}" expr`,
    `ifStmt = "${k.if}" expr block ("${k.else}" block)?`,
    `repeatStmt = "${k.repeat}" expr block`,
    `whileStmt = "${k.while}" expr block`,
    `fnStmt = "${k.fn}" ident "(" params? ")" block`,
    `returnStmt = "${k.return}" expr`,
    blockRule,
    `expr = comparison`,
    `comment starts with ${spec.comment}`,
  ].join('\n')
}

export function defaultSpec(): LanguageSpec {
  const spec: LanguageSpec = {
    id: 'forge-default',
    name: 'Gantry',
    extension: '.gvn',
    paradigm: 'Friendly / Readable',
    style: 'braces',
    comment: '#',
    keywords: { ...DEFAULT_KEYWORDS },
    samples: [],
  }
  spec.samples = starterSamples(spec)
  return spec
}

export function themedSpec(paradigm: Paradigm, style: SyntaxStyle, comment: CommentPrefix): LanguageSpec {
  const stamp = Math.random().toString(36).slice(2, 5)
  const keywords = { ...THEMES[paradigm] }
  if (keywordProblem(keywords)) keywords.end = `end${stamp}`
  const extensions = ['.orb', '.gvn', '.flux']
  const spec: LanguageSpec = {
    id: uid('lang'),
    name: `${paradigm.split(' ')[0]} ${stamp}`,
    extension: extensions[Math.floor(Math.random() * extensions.length)],
    paradigm,
    style,
    comment,
    keywords,
    samples: [],
  }
  spec.samples = starterSamples(spec)
  return spec
}

export function miniKeywordsFrom(spec: LanguageSpec): KeywordMap {
  return {
    let: spec.keywords.let,
    set: spec.keywords.set,
    print: spec.keywords.print,
    repeat: spec.keywords.repeat,
    if: spec.keywords.if,
    else: spec.keywords.else,
    while: spec.keywords.while,
  }
}

type Expr =
  | { kind: 'num'; value: number; line: number; col: number }
  | { kind: 'str'; value: string; line: number; col: number }
  | { kind: 'bool'; value: boolean; line: number; col: number }
  | { kind: 'var'; name: string; line: number; col: number }
  | { kind: 'unary'; op: '-'; expr: Expr; line: number; col: number }
  | { kind: 'binary'; op: string; left: Expr; right: Expr; line: number; col: number }
  | { kind: 'call'; name: string; args: Expr[]; line: number; col: number }

type Stmt =
  | { kind: 'let' | 'set'; name: string; expr: Expr; line: number; col: number }
  | { kind: 'print' | 'return'; expr: Expr; line: number; col: number }
  | { kind: 'if'; cond: Expr; body: Stmt[]; other: Stmt[]; line: number; col: number }
  | { kind: 'repeat' | 'while'; head: Expr; body: Stmt[]; line: number; col: number }
  | { kind: 'fn'; name: string; params: string[]; body: Stmt[]; line: number; col: number }

class Fail extends Error {
  line: number
  col: number
  constructor(message: string, line: number, col: number) {
    super(`${message} (line ${line}, column ${col})`)
    this.line = line
    this.col = col
  }
}

function lex(source: string, spec: LanguageSpec): ForgeToken[] {
  const tokens: ForgeToken[] = []
  const words = new Map(KEYWORD_KEYS.map((key) => [spec.keywords[key], key]))
  let i = 0
  let line = 1
  let col = 1
  const push = (type: string, lexeme: string, atLine: number, atCol: number) => tokens.push({ type, lexeme, line: atLine, col: atCol })
  while (i < source.length) {
    const ch = source[i]
    if (ch === '\n') { i += 1; line += 1; col = 1; continue }
    if (ch === ' ' || ch === '\t' || ch === '\r') { i += 1; col += 1; continue }
    if (source.startsWith(spec.comment, i)) {
      while (i < source.length && source[i] !== '\n') { i += 1; col += 1 }
      continue
    }
    const atLine = line
    const atCol = col
    if (ch === '"' ) {
      i += 1
      col += 1
      let value = ''
      while (i < source.length && source[i] !== '"' && source[i] !== '\n') { value += source[i]; i += 1; col += 1 }
      if (source[i] !== '"') throw new Fail('Unclosed string', atLine, atCol)
      i += 1
      col += 1
      push('string', value, atLine, atCol)
      continue
    }
    if (/[0-9]/.test(ch)) {
      let raw = ''
      while (i < source.length && /[0-9.]/.test(source[i])) { raw += source[i]; i += 1; col += 1 }
      if (!/^\d+(?:\.\d+)?$/.test(raw) || !Number.isFinite(Number(raw))) throw new Fail(`Bad number ${raw}`, atLine, atCol)
      push('number', raw, atLine, atCol)
      continue
    }
    if (/[A-Za-z_]/.test(ch)) {
      let raw = ''
      while (i < source.length && /[A-Za-z0-9_]/.test(source[i])) { raw += source[i]; i += 1; col += 1 }
      const key = words.get(raw)
      push(key ? `kw:${key}` : 'ident', raw, atLine, atCol)
      continue
    }
    const two = source.slice(i, i + 2)
    if (['==', '!=', '<=', '>='].includes(two)) {
      push('op', two, atLine, atCol)
      i += 2
      col += 2
      continue
    }
    if ('+-*/=<>(){},'.includes(ch)) {
      push('+-*/=<>'.includes(ch) ? 'op' : 'punct', ch, atLine, atCol)
      i += 1
      col += 1
      continue
    }
    throw new Fail(`Unexpected character ${ch}`, atLine, atCol)
  }
  tokens.push({ type: 'eof', lexeme: '', line, col })
  return tokens
}

class Parser {
  tokens: ForgeToken[]
  spec: LanguageSpec
  index = 0
  constructor(tokens: ForgeToken[], spec: LanguageSpec) {
    this.tokens = tokens
    this.spec = spec
  }
  peek(): ForgeToken { return this.tokens[this.index] }
  eat(type: string, lexeme?: string): ForgeToken {
    const token = this.peek()
    if (token.type !== type || (lexeme !== undefined && token.lexeme !== lexeme)) {
      throw new Fail(`Expected ${lexeme ?? type}`, token.line, token.col)
    }
    this.index += 1
    return token
  }
  match(type: string, lexeme?: string): boolean {
    const token = this.peek()
    if (token.type !== type || (lexeme !== undefined && token.lexeme !== lexeme)) return false
    this.index += 1
    return true
  }
  parseProgram(): Stmt[] {
    const body: Stmt[] = []
    while (this.peek().type !== 'eof') body.push(this.parseStmt())
    return body
  }
  parseBlock(): Stmt[] {
    if (this.spec.style === 'braces') {
      this.eat('punct', '{')
      const body: Stmt[] = []
      while (this.peek().lexeme !== '}') {
        if (this.peek().type === 'eof') throw new Fail('Missing }', this.peek().line, this.peek().col)
        body.push(this.parseStmt())
      }
      this.eat('punct', '}')
      return body
    }
    const body: Stmt[] = []
    while (this.peek().type !== 'kw:end' && this.peek().type !== 'kw:else' && this.peek().type !== 'eof') body.push(this.parseStmt())
    return body
  }
  parseStmt(): Stmt {
    const token = this.peek()
    if (this.match('kw:let') || this.match('kw:set')) {
      const kind = token.type === 'kw:let' ? 'let' : 'set'
      const name = this.eat('ident').lexeme
      this.eat('op', '=')
      return { kind, name, expr: this.parseExpr(), line: token.line, col: token.col }
    }
    if (this.match('kw:print')) return { kind: 'print', expr: this.parseExpr(), line: token.line, col: token.col }
    if (this.match('kw:return')) return { kind: 'return', expr: this.parseExpr(), line: token.line, col: token.col }
    if (this.match('kw:if')) {
      const cond = this.parseExpr()
      const body = this.parseBlock()
      let other: Stmt[] = []
      if (this.match('kw:else')) other = this.parseBlock()
      if (this.spec.style === 'keyword-end') this.eat('kw:end')
      return { kind: 'if', cond, body, other, line: token.line, col: token.col }
    }
    if (this.match('kw:repeat') || this.match('kw:while')) {
      const head = this.parseExpr()
      const body = this.parseBlock()
      if (this.spec.style === 'keyword-end') this.eat('kw:end')
      return { kind: token.type === 'kw:repeat' ? 'repeat' : 'while', head, body, line: token.line, col: token.col }
    }
    if (this.match('kw:fn')) {
      const name = this.eat('ident').lexeme
      this.eat('punct', '(')
      const params: string[] = []
      if (this.peek().lexeme !== ')') {
        params.push(this.eat('ident').lexeme)
        while (this.match('punct', ',')) params.push(this.eat('ident').lexeme)
      }
      this.eat('punct', ')')
      const body = this.parseBlock()
      if (this.spec.style === 'keyword-end') this.eat('kw:end')
      return { kind: 'fn', name, params, body, line: token.line, col: token.col }
    }
    throw new Fail(`Unexpected ${token.lexeme || token.type}`, token.line, token.col)
  }
  parseExpr(): Expr { return this.parseCompare() }
  parseCompare(): Expr {
    let left = this.parseAdd()
    while (['==', '!=', '<', '>', '<=', '>='].includes(this.peek().lexeme)) {
      const op = this.peek()
      this.index += 1
      left = { kind: 'binary', op: op.lexeme, left, right: this.parseAdd(), line: op.line, col: op.col }
    }
    return left
  }
  parseAdd(): Expr {
    let left = this.parseMul()
    while (this.peek().lexeme === '+' || this.peek().lexeme === '-') {
      const op = this.peek()
      this.index += 1
      left = { kind: 'binary', op: op.lexeme, left, right: this.parseMul(), line: op.line, col: op.col }
    }
    return left
  }
  parseMul(): Expr {
    let left = this.parseUnary()
    while (this.peek().lexeme === '*' || this.peek().lexeme === '/') {
      const op = this.peek()
      this.index += 1
      left = { kind: 'binary', op: op.lexeme, left, right: this.parseUnary(), line: op.line, col: op.col }
    }
    return left
  }
  parseUnary(): Expr {
    if (this.peek().lexeme === '-') {
      const op = this.peek()
      this.index += 1
      return { kind: 'unary', op: '-', expr: this.parseUnary(), line: op.line, col: op.col }
    }
    return this.parsePrimary()
  }
  parsePrimary(): Expr {
    const token = this.peek()
    if (this.match('number')) return { kind: 'num', value: Number(token.lexeme), line: token.line, col: token.col }
    if (this.match('string')) return { kind: 'str', value: token.lexeme, line: token.line, col: token.col }
    if (this.match('kw:true')) return { kind: 'bool', value: true, line: token.line, col: token.col }
    if (this.match('kw:false')) return { kind: 'bool', value: false, line: token.line, col: token.col }
    if (this.match('ident')) {
      if (this.peek().lexeme === '(') {
        this.eat('punct', '(')
        const args: Expr[] = []
        if (this.peek().lexeme !== ')') {
          args.push(this.parseExpr())
          while (this.match('punct', ',')) args.push(this.parseExpr())
        }
        this.eat('punct', ')')
        return { kind: 'call', name: token.lexeme, args, line: token.line, col: token.col }
      }
      return { kind: 'var', name: token.lexeme, line: token.line, col: token.col }
    }
    if (this.match('punct', '(')) {
      const expr = this.parseExpr()
      this.eat('punct', ')')
      return expr
    }
    throw new Fail('Expected an expression', token.line, token.col)
  }
}

type Value = number | string | boolean

function truthy(value: Value): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0
  return value.length > 0
}

function finiteNumber(value: number, line: number, col: number): number {
  if (!Number.isFinite(value)) throw new Fail('Result is not a finite number', line, col)
  return value
}

export function runForge(source: string, spec: LanguageSpec): ForgeRun {
  const problem = specProblem(spec)
  if (problem) return { ok: false, tokens: [], ast: null, output: [], steps: 0, error: problem }
  if (source.length > MAX_SOURCE) return { ok: false, tokens: [], ast: null, output: [], steps: 0, error: 'Program is too long.' }
  let tokens: ForgeToken[] = []
  let ast: Stmt[] = []
  try {
    tokens = lex(source, spec)
    ast = new Parser(tokens, spec).parseProgram()
  } catch (error) {
    return { ok: false, tokens, ast, output: [], steps: 0, error: error instanceof Error ? error.message : 'Parse error' }
  }

  const output: string[] = []
  let chars = 0
  let steps = 0
  const functions = new Map<string, Extract<Stmt, { kind: 'fn' }>>()
  const tick = (line: number, col: number) => {
    steps += 1
    if (steps > MAX_STEPS) throw new Fail('Step limit reached. The loop guard stopped this program.', line, col)
  }
  const emit = (text: string, line: number, col: number) => {
    if (output.length >= MAX_LINES || chars + text.length > MAX_CHARS) throw new Fail('Output limit reached', line, col)
    output.push(text)
    chars += text.length
  }

  const evalExpr = (expr: Expr, scope: Map<string, Value>, depth: number): Value => {
    tick(expr.line, expr.col)
    if (depth > MAX_DEPTH) throw new Fail('Call depth limit reached', expr.line, expr.col)
    if (expr.kind === 'num' || expr.kind === 'str' || expr.kind === 'bool') return expr.value
    if (expr.kind === 'var') {
      if (!scope.has(expr.name)) throw new Fail(`Unknown name ${expr.name}`, expr.line, expr.col)
      return scope.get(expr.name) as Value
    }
    if (expr.kind === 'unary') {
      const value = evalExpr(expr.expr, scope, depth)
      if (typeof value !== 'number') throw new Fail('Unary minus needs a number', expr.line, expr.col)
      return finiteNumber(-value, expr.line, expr.col)
    }
    if (expr.kind === 'call') {
      const fn = functions.get(expr.name)
      if (!fn) throw new Fail(`Unknown function ${expr.name}`, expr.line, expr.col)
      if (fn.params.length !== expr.args.length) throw new Fail('Wrong number of arguments', expr.line, expr.col)
      const next = new Map(scope)
      expr.args.forEach((arg, index) => next.set(fn.params[index], evalExpr(arg, scope, depth + 1)))
      try {
        exec(fn.body, next, depth + 1)
      } catch (error) {
        if (error instanceof ReturnSignal) return error.value
        throw error
      }
      return 0
    }
    const left = evalExpr(expr.left, scope, depth)
    const right = evalExpr(expr.right, scope, depth)
    if (expr.op === '+' && typeof left === 'string' && typeof right === 'string') return left + right
    if (['==', '!='].includes(expr.op)) return expr.op === '==' ? left === right : left !== right
    if (typeof left !== 'number' || typeof right !== 'number') throw new Fail('This operator needs numbers', expr.line, expr.col)
    if (expr.op === '+') return finiteNumber(left + right, expr.line, expr.col)
    if (expr.op === '-') return finiteNumber(left - right, expr.line, expr.col)
    if (expr.op === '*') return finiteNumber(left * right, expr.line, expr.col)
    if (expr.op === '/') {
      if (right === 0) throw new Fail('Division by zero', expr.line, expr.col)
      return finiteNumber(left / right, expr.line, expr.col)
    }
    if (expr.op === '<') return left < right
    if (expr.op === '>') return left > right
    if (expr.op === '<=') return left <= right
    if (expr.op === '>=') return left >= right
    throw new Fail('Unknown operator', expr.line, expr.col)
  }

  const exec = (body: Stmt[], scope: Map<string, Value>, depth: number) => {
    if (depth > MAX_DEPTH) throw new Fail('Call depth limit reached', body[0]?.line ?? 1, body[0]?.col ?? 1)
    for (const stmt of body) {
      tick(stmt.line, stmt.col)
      if (stmt.kind === 'fn') functions.set(stmt.name, stmt)
      else if (stmt.kind === 'let' || stmt.kind === 'set') {
        if (stmt.kind === 'set' && !scope.has(stmt.name)) throw new Fail(`Unknown name ${stmt.name}`, stmt.line, stmt.col)
        scope.set(stmt.name, evalExpr(stmt.expr, scope, depth))
      } else if (stmt.kind === 'print') emit(String(evalExpr(stmt.expr, scope, depth)), stmt.line, stmt.col)
      else if (stmt.kind === 'return') throw new ReturnSignal(evalExpr(stmt.expr, scope, depth))
      else if (stmt.kind === 'if') exec(truthy(evalExpr(stmt.cond, scope, depth)) ? stmt.body : stmt.other, scope, depth)
      else if (stmt.kind === 'repeat') {
        const count = evalExpr(stmt.head, scope, depth)
        if (typeof count !== 'number' || !Number.isInteger(count) || count < 0 || count > MAX_LOOP) throw new Fail('repeat count must be an integer from 0 to 1000', stmt.line, stmt.col)
        for (let i = 0; i < count; i += 1) exec(stmt.body, scope, depth)
      } else if (stmt.kind === 'while') {
        let guard = 0
        while (truthy(evalExpr(stmt.head, scope, depth))) {
          guard += 1
          if (guard > MAX_LOOP) throw new Fail('Loop iteration limit reached. The loop guard stopped this program.', stmt.line, stmt.col)
          exec(stmt.body, scope, depth)
        }
      }
    }
  }

  try {
    exec(ast, new Map(), 1)
    return { ok: true, tokens: tokens.filter((token) => token.type !== 'eof'), ast, output, steps }
  } catch (error) {
    return { ok: false, tokens: tokens.filter((token) => token.type !== 'eof'), ast, output, steps, error: error instanceof Error ? error.message : 'Runtime error' }
  }
}

class ReturnSignal {
  value: Value
  constructor(value: Value) { this.value = value }
}

function emitExpr(expr: Expr, target: 'python' | 'javascript' | 'typescript' | 'go'): string {
  if (expr.kind === 'num') return String(expr.value)
  if (expr.kind === 'str') return JSON.stringify(expr.value)
  if (expr.kind === 'bool') return target === 'python' ? (expr.value ? 'True' : 'False') : String(expr.value)
  if (expr.kind === 'var') return expr.name
  if (expr.kind === 'unary') return `(-${emitExpr(expr.expr, target)})`
  if (expr.kind === 'call') return `${expr.name}(${expr.args.map((arg) => emitExpr(arg, target)).join(', ')})`
  return `(${emitExpr(expr.left, target)} ${expr.op} ${emitExpr(expr.right, target)})`
}

function emitStmt(stmt: Stmt, target: 'python' | 'javascript' | 'typescript' | 'go', indent: string): string {
  const next = `${indent}  `
  if (stmt.kind === 'let' || stmt.kind === 'set') {
    const value = emitExpr(stmt.expr, target)
    if (target === 'python') return `${indent}${stmt.name} = ${value}`
    if (target === 'go') return `${indent}${stmt.kind === 'let' ? `${stmt.name} :=` : `${stmt.name} =`} ${value}`
    return `${indent}${stmt.kind === 'let' ? (target === 'typescript' ? 'let ' : 'let ') : ''}${stmt.name} = ${value}`
  }
  if (stmt.kind === 'print') {
    const value = emitExpr(stmt.expr, target)
    if (target === 'python') return `${indent}print(${value})`
    if (target === 'go') return `${indent}fmt.Println(${value})`
    return `${indent}console.log(${value})`
  }
  if (stmt.kind === 'return') return `${indent}return ${emitExpr(stmt.expr, target)}`
  if (stmt.kind === 'fn') {
    const params = target === 'typescript' ? stmt.params.map((name) => `${name}: number`).join(', ') : target === 'go' ? stmt.params.map((name) => `${name} float64`).join(', ') : stmt.params.join(', ')
    const body = stmt.body.map((item) => emitStmt(item, target, next)).join('\n')
    if (target === 'python') return `${indent}def ${stmt.name}(${stmt.params.join(', ')}):\n${body || `${next}pass`}`
    if (target === 'go') return `${indent}func ${stmt.name}(${params}) float64 {\n${body}\n${indent}}`
    return `${indent}function ${stmt.name}(${params})${target === 'typescript' ? ': number' : ''} {\n${body}\n${indent}}`
  }
  if (stmt.kind === 'if') {
    const head = emitExpr(stmt.cond, target)
    const body = stmt.body.map((item) => emitStmt(item, target, next)).join('\n')
    const other = stmt.other.map((item) => emitStmt(item, target, next)).join('\n')
    if (target === 'python') return `${indent}if ${head}:\n${body || `${next}pass`}${stmt.other.length ? `\n${indent}else:\n${other || `${next}pass`}` : ''}`
    return `${indent}if ${head} {\n${body}\n${indent}}${stmt.other.length ? ` else {\n${other}\n${indent}}` : ''}`
  }
  if (stmt.kind !== 'repeat' && stmt.kind !== 'while') return ''
  const head = emitExpr(stmt.head, target)
  const body = stmt.body.map((item) => emitStmt(item, target, next)).join('\n')
  if (stmt.kind === 'repeat') {
    if (target === 'python') return `${indent}for _ in range(int(${head})):\n${body || `${next}pass`}`
    return `${indent}for (let i = 0; i < ${head}; i += 1) {\n${body}\n${indent}}`.replace('let i', target === 'go' ? 'i' : 'let i')
  }
  if (target === 'python') return `${indent}while ${head}:\n${body || `${next}pass`}`
  if (target === 'go') return `${indent}for ${head} {\n${body}\n${indent}}`
  return `${indent}while (${head}) {\n${body}\n${indent}}`
}

export function transpileForge(source: string, spec: LanguageSpec, target: 'python' | 'javascript' | 'typescript' | 'go'): { ok: boolean; text: string } {
  const ran = runForge(source, spec)
  if (!ran.ast || !Array.isArray(ran.ast)) return { ok: false, text: ran.error || 'Could not parse this program.' }
  const header = target === 'python'
    ? '# Read-only starter preview. This browser did not run Python.'
    : target === 'go'
      ? '// Read-only starter preview. This browser did not run Go.\npackage main\n\nimport "fmt"\n\nfunc main() {'
      : `// Read-only starter preview. This browser did not run ${target === 'typescript' ? 'TypeScript' : 'JavaScript'}.`
  const body = (ran.ast as Stmt[]).map((stmt) => emitStmt(stmt, target, target === 'go' ? '  ' : '')).join('\n')
  const text = target === 'go' ? `${header}\n${body}\n}` : `${header}\n${body}`
  return { ok: ran.ok || Boolean(ran.ast), text }
}

export function exportSpecJson(spec: LanguageSpec): string {
  return JSON.stringify({ format: 'gantryvane-language-spec', version: 1, spec }, null, 2)
}

export function importSpecJson(raw: string): LanguageSpec | string {
  if (raw.length > 40000) return 'That language file is too large.'
  let parsed: unknown
  try { parsed = JSON.parse(raw) } catch { return 'That file is not valid JSON.' }
  if (!parsed || typeof parsed !== 'object') return 'The language schema is not valid.'
  const pack = parsed as { format?: string; version?: number; spec?: LanguageSpec }
  if (pack.format !== 'gantryvane-language-spec' || pack.version !== 1 || !pack.spec) return 'The language schema is not valid.'
  const problem = specProblem(pack.spec)
  if (problem) return problem
  return { ...pack.spec, id: pack.spec.id || uid('lang'), name: pack.spec.name.trim() }
}

export function referenceMarkdown(spec: LanguageSpec): string {
  return [`# ${spec.name}`, '', FORGE_NOTE, '', `Extension: ${spec.extension}`, `Style: ${spec.style}`, `Comments: ${spec.comment}`, '', '## Keywords', '', ...KEYWORD_KEYS.map((key) => `- ${key}: ${spec.keywords[key]}`), '', '## Grammar', '', '```', grammarSummary(spec), '```'].join('\n')
}

export const DESIGN_CARDS = [
  { id: 'lexing', title: 'Lexing', body: 'A lexer turns source text into tokens such as keywords, names, numbers, and operators, and records line and column for errors.' },
  { id: 'parsing', title: 'Parsing & BNF/EBNF', body: 'A parser checks token order against a grammar. BNF and EBNF are compact ways to write those rules, including optional parts and repetition.' },
  { id: 'ast', title: 'ASTs', body: 'An abstract syntax tree stores program structure after parsing, without the original punctuation. Interpreters and transpilers walk that tree.' },
  { id: 'types', title: 'Type Systems', body: 'Types describe which values an operation accepts. This teaching language keeps numbers, strings, and booleans separate and rejects mixed arithmetic.' },
  { id: 'interp', title: 'Interpreters vs Compilers', body: 'An interpreter executes a program directly. A compiler translates it to another form first. Language Forge interprets locally and only previews translations.' },
  { id: 'ir', title: 'IR / Bytecode', body: 'Intermediate representation and bytecode are lower-level forms between source and machine code. This prototype stops at tokens, an AST, and a read-only source preview.' },
  { id: 'safe', title: 'Safe Language Design', body: 'Safe designs bound loops, recursion, and output, reject divide-by-zero and non-finite numbers, and avoid eval or live shell execution.' },
]

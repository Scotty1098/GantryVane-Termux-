import type { KeywordMap } from '../types'
import { evalExpr, isTruthy } from './expr'

export const DEFAULT_KEYWORDS: KeywordMap = {
  let: 'let',
  set: 'set',
  print: 'print',
  repeat: 'repeat',
  if: 'if',
  else: 'else',
  while: 'while',
}

export const SAMPLE_MINI = `let speed = 2
repeat 3 {
  print speed
  set speed = speed + 1
}
if speed > 4 {
  print "ready"
} else {
  print "hold"
}`

type Stmt =
  | { kind: 'let'; name: string; expr: string }
  | { kind: 'set'; name: string; expr: string }
  | { kind: 'print'; expr: string }
  | { kind: 'repeat'; count: string; body: Stmt[] }
  | { kind: 'while'; cond: string; body: Stmt[] }
  | { kind: 'if'; cond: string; body: Stmt[]; other: Stmt[] }

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function validateKeywords(map: KeywordMap): string | null {
  const values = Object.values(map).map((item) => item.trim())
  if (values.some((item) => !/^[A-Za-z_][A-Za-z0-9_]*$/.test(item))) {
    return 'Keywords must be simple identifiers.'
  }
  if (new Set(values.map((item) => item.toLowerCase())).size !== values.length) {
    return 'Each keyword alias must be unique.'
  }
  return null
}

export function transpileMini(source: string, map: KeywordMap): string {
  let output = source
  const entries = Object.entries(map) as [keyof KeywordMap, string][]
  for (const [canonical, alias] of entries) {
    const word = alias.trim()
    if (!word || word === canonical) continue
    output = output.replace(new RegExp(`\\b${escapeRegExp(word)}\\b`, 'g'), canonical)
  }
  return output
}

function splitBlocks(source: string): string[] {
  const lines: string[] = []
  let current = ''
  let depth = 0
  for (const ch of source) {
    if (ch === '{') depth += 1
    if (ch === '}') depth -= 1
    if (ch === '\n' && depth === 0) {
      if (current.trim()) lines.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  if (current.trim()) lines.push(current.trim())
  return lines
}

function parseBlock(source: string): Stmt[] {
  const stmts: Stmt[] = []
  for (const line of splitBlocks(source)) {
    stmts.push(parseStmt(line))
  }
  return stmts
}

function parseStmt(line: string): Stmt {
  const letMatch = line.match(/^let\s+([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/)
  if (letMatch) return { kind: 'let', name: letMatch[1], expr: letMatch[2] }
  const setMatch = line.match(/^set\s+([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/)
  if (setMatch) return { kind: 'set', name: setMatch[1], expr: setMatch[2] }
  const printMatch = line.match(/^print\s+(.+)$/)
  if (printMatch) return { kind: 'print', expr: printMatch[1] }

  const repeatMatch = line.match(/^repeat\s+(.+?)\s*\{([\s\S]*)\}$/)
  if (repeatMatch) return { kind: 'repeat', count: repeatMatch[1], body: parseBlock(repeatMatch[2]) }

  const whileMatch = line.match(/^while\s+(.+?)\s*\{([\s\S]*)\}$/)
  if (whileMatch) return { kind: 'while', cond: whileMatch[1], body: parseBlock(whileMatch[2]) }

  const ifMatch = line.match(/^if\s+(.+?)\s*\{([\s\S]*?)\}(?:\s*else\s*\{([\s\S]*)\})?$/)
  if (ifMatch) {
    return {
      kind: 'if',
      cond: ifMatch[1],
      body: parseBlock(ifMatch[2]),
      other: ifMatch[3] ? parseBlock(ifMatch[3]) : [],
    }
  }

  throw new Error(`Could not parse: ${line}`)
}

export type MiniResult = {
  ok: boolean
  output: string[]
  transpiled: string
  error?: string
}

export function runMini(source: string, map: KeywordMap): MiniResult {
  const keywordError = validateKeywords(map)
  const transpiled = transpileMini(source, map)
  if (keywordError) return { ok: false, output: [], transpiled, error: keywordError }

  const vars = new Map<string, number | string>()
  const output: string[] = []
  let steps = 0
  const limit = 5000

  const tick = () => {
    steps += 1
    if (steps > limit) throw new Error('Step limit reached. Check for a loop that never ends.')
  }

  const exec = (stmts: Stmt[]) => {
    for (const stmt of stmts) {
      tick()
      if (stmt.kind === 'let' || stmt.kind === 'set') {
        vars.set(stmt.name, evalExpr(stmt.expr, vars) as number | string)
      } else if (stmt.kind === 'print') {
        output.push(String(evalExpr(stmt.expr, vars)))
      } else if (stmt.kind === 'repeat') {
        const count = Number(evalExpr(stmt.count, vars))
        if (!Number.isFinite(count) || count < 0 || count > 1000) throw new Error('repeat count must be 0..1000')
        for (let i = 0; i < count; i += 1) exec(stmt.body)
      } else if (stmt.kind === 'while') {
        let guard = 0
        while (isTruthy(evalExpr(stmt.cond, vars))) {
          guard += 1
          if (guard > 1000) throw new Error('while loop exceeded 1000 iterations')
          exec(stmt.body)
        }
      } else if (stmt.kind === 'if') {
        exec(isTruthy(evalExpr(stmt.cond, vars)) ? stmt.body : stmt.other)
      }
    }
  }

  try {
    exec(parseBlock(transpiled))
    return { ok: true, output, transpiled }
  } catch (error) {
    return {
      ok: false,
      output,
      transpiled,
      error: error instanceof Error ? error.message : 'Mini-language error',
    }
  }
}

export type TsTemplate = {
  id: string
  name: string
  kind: 'ts' | 'tsx' | 'json'
  script: string
}

export type TsFinding = {
  id: string
  line: number
  severity: 'high' | 'medium' | 'low'
  title: string
  tip: string
}

export type TsBuilderOptions = {
  strictNote: boolean
  readonlyProps: boolean
  returnTypes: boolean
  jsdoc: boolean
}

export const STRICT_TSCONFIG = `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true
  }
}
`

export const TS_TEMPLATES: TsTemplate[] = [
  {
    id: 'models',
    name: 'Strict models',
    kind: 'ts',
    script: `export interface TelemetrySample {
  readonly speedMph: number
  readonly batteryPercent: number
}

export type BatteryState = 'ok' | 'low' | 'critical'

export function batteryState(sample: TelemetrySample): BatteryState {
  if (sample.batteryPercent < 10) return 'critical'
  if (sample.batteryPercent < 20) return 'low'
  return 'ok'
}
`,
  },
  {
    id: 'union',
    name: 'Discriminated union',
    kind: 'ts',
    script: `export type RelayState =
  | { status: 'idle' }
  | { status: 'running'; hop: number }
  | { status: 'failed'; reason: string }

export function describeState(state: RelayState): string {
  switch (state.status) {
    case 'idle':
      return 'Waiting'
    case 'running':
      return \`Hop \${state.hop}\`
    case 'failed':
      return state.reason
  }
}
`,
  },
  {
    id: 'fetch',
    name: 'Typed fetch client',
    kind: 'ts',
    script: `export type Result<T, E> =
  | { ok: true; value: T }
  | { ok: false; error: E }

export async function loadJson<T>(url: string): Promise<Result<T, string>> {
  try {
    const response = await fetch(url)
    if (!response.ok) return { ok: false, error: \`Request failed: \${response.status}\` }
    const value = (await response.json()) as T
    return { ok: true, value }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown fetch error'
    return { ok: false, error: message }
  }
}
`,
  },
  {
    id: 'react',
    name: 'React props component',
    kind: 'tsx',
    script: `type StatusCardProps = {
  title: string
  detail: string
}

export function StatusCard({ title, detail }: StatusCardProps) {
  return (
    <article>
      <h2>{title}</h2>
      <p>{detail}</p>
    </article>
  )
}
`,
  },
  {
    id: 'express',
    name: 'Typed route handler',
    kind: 'ts',
    script: `type HealthBody = {
  status: 'ok'
  source: 'sample'
}

type JsonResponse = {
  json: (body: HealthBody) => void
}

export function healthHandler(_request: unknown, response: JsonResponse): void {
  response.json({ status: 'ok', source: 'sample' })
}
`,
  },
  {
    id: 'generic',
    name: 'Generic helper',
    kind: 'ts',
    script: `export function firstItem<T>(items: readonly T[]): T | undefined {
  return items[0]
}

export function mapValues<T, U>(items: readonly T[], convert: (item: T) => U): U[] {
  return items.map(convert)
}
`,
  },
  {
    id: 'tsconfig',
    name: 'Strict tsconfig.json',
    kind: 'json',
    script: STRICT_TSCONFIG,
  },
]

export const TS_CHEATSHEET = [
  { title: 'Types and interfaces', body: 'interface Sample { id: string } names an object shape. type Id = string names any type, including unions.' },
  { title: 'Unions and narrowing', body: 'A discriminated union uses a shared field such as status. switch (state.status) narrows each branch.' },
  { title: 'Generics', body: 'function firstItem<T>(items: readonly T[]): T | undefined keeps the item type instead of widening to any.' },
  { title: 'Utility types', body: 'Partial<T> makes fields optional, Pick<T, K> keeps some fields, Omit<T, K> drops fields, Record<K, V> maps keys to values, and Readonly<T> blocks reassignment.' },
  { title: 'unknown vs any', body: 'unknown must be narrowed before use. any turns checking off and should be avoided.' },
  { title: 'Strict compiler flags', body: '"strict": true enables the main safety checks. Also consider noUncheckedIndexedAccess and exactOptionalPropertyTypes.' },
]

function lineNumber(script: string, index: number): number {
  return script.slice(0, index).split('\n').length
}

export function checkTsScript(script: string): TsFinding[] {
  const findings: TsFinding[] = []
  const rules: { id: string; severity: TsFinding['severity']; title: string; tip: string; pattern: RegExp }[] = [
    { id: 'any', severity: 'high', title: ': any or as any', tip: 'any disables type checking. Use a specific type, or unknown plus a narrowing check.', pattern: /:\s*any\b|\bas\s+any\b/ },
    { id: 'ignore', severity: 'high', title: '@ts-ignore or @ts-nocheck', tip: 'These comments hide type errors. Fix the type, or use @ts-expect-error only with a short reason.', pattern: /@ts-ignore|@ts-nocheck/ },
    { id: 'double-cast', severity: 'high', title: 'as unknown as', tip: 'A double assertion bypasses the type checker. Narrow the value or fix the source type.', pattern: /\bas\s+unknown\s+as\b/ },
    { id: 'eval', severity: 'high', title: 'eval(', tip: 'eval runs text as code. Parse data instead of evaluating it.', pattern: /\beval\s*\(/ },
    { id: 'function', severity: 'high', title: 'new Function', tip: 'new Function compiles text into code. Keep logic in reviewed functions.', pattern: /\bnew\s+Function\b/ },
    { id: 'innerhtml', severity: 'high', title: 'innerHTML', tip: 'innerHTML can inject markup. Use textContent or a safe renderer.', pattern: /\.innerHTML\b/ },
    { id: 'dangerous', severity: 'high', title: 'dangerouslySetInnerHTML', tip: 'This injects HTML into React. Render text, or sanitize on a server with a reviewed library.', pattern: /dangerouslySetInnerHTML/ },
    { id: 'secret', severity: 'high', title: 'Hardcoded secret or API key', tip: 'Remove keys and passwords from the script. Load them from server environment variables.', pattern: /(api[_-]?key|secret|password|token)\s*[:=]\s*['"][^'"]{6,}['"]|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{16,}/i },
  ]

  for (const rule of rules) {
    const match = rule.pattern.exec(script)
    if (!match || match.index === undefined) continue
    findings.push({
      id: rule.id,
      line: lineNumber(script, match.index),
      severity: rule.severity,
      title: rule.title,
      tip: rule.tip,
    })
  }

  const bangs = [...script.matchAll(/!\./g)]
  if (bangs.length >= 2) {
    findings.push({
      id: 'non-null',
      line: lineNumber(script, bangs[0].index ?? 0),
      severity: 'medium',
      title: 'Excessive non-null assertions',
      tip: '!. tells TypeScript a value is present without checking. Narrow with if (value) or optional chaining.',
    })
  } else if (bangs.length === 1) {
    findings.push({
      id: 'non-null',
      line: lineNumber(script, bangs[0].index ?? 0),
      severity: 'low',
      title: 'Non-null assertion',
      tip: '!. skips a null check. Prefer a guard or optional chaining unless the value is proven.',
    })
  }

  return findings
}

export function applyTsBuilder(script: string, options: TsBuilderOptions): string {
  let next = script.trimEnd() + '\n'
  if (options.jsdoc && !next.includes('Sample TypeScript drafted in GantryVane.') && !next.trimStart().startsWith('{')) {
    next = `/**\n * Sample TypeScript drafted in GantryVane.\n */\n${next}`
  }
  if (options.strictNote && !next.includes('strict')) {
    next = `// Compile with "strict": true.\n${next}`
  }
  if (options.readonlyProps && next.includes('interface ') && !next.includes('readonly ')) {
    next = next.replace(/interface (\w+) \{\n/, 'interface $1 {\n  readonly id: string\n')
  }
  if (options.returnTypes && /export function \w+\([^)]*\) \{/.test(next) && !next.includes('explicit return type')) {
    next = `// Add an explicit return type to each function that does not already declare one.\n${next}`
  }
  return next
}

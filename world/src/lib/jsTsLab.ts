export type JsTemplate = {
  id: string
  name: string
  script: string
}

export type JsFinding = {
  id: string
  line: number
  severity: 'high' | 'medium' | 'low'
  title: string
  tip: string
}

export type JsBuilderOptions = {
  strictEsm: boolean
  tryCatch: boolean
  jsdoc: boolean
}

export const JS_TEMPLATES: JsTemplate[] = [
  {
    id: 'esm',
    name: 'ES module utility',
    script: `export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function formatMiles(miles) {
  return \`\${miles.toFixed(1)} mi\`
}
`,
  },
  {
    id: 'node',
    name: 'Node CLI file script',
    script: `import { readFile } from 'node:fs/promises'

const path = process.argv[2] ?? 'sample.txt'
const text = await readFile(path, 'utf8')
console.log(\`Lines: \${text.split(/\\r?\\n/).length}\`)
`,
  },
  {
    id: 'fetch',
    name: 'Async fetch helper',
    script: `export async function loadJson(url) {
  try {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(\`Request failed: \${response.status}\`)
    }
    return await response.json()
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown fetch error'
    throw new Error(message)
  }
}
`,
  },
  {
    id: 'react',
    name: 'React component starter',
    script: `export function StatusCard({ title, detail }) {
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
    name: 'Express JSON sketch',
    script: `import express from 'express'

const app = express()

app.get('/health', (_request, response) => {
  response.json({ status: 'ok', source: 'sample' })
})

// Sketch only. This prototype does not start a server.
export default app
`,
  },
  {
    id: 'three',
    name: 'Three.js scene starter',
    script: `// Starter sketch for a later 3D or VR view. This prototype does not load Three.js.
export function createSceneNotes() {
  return {
    goal: 'Draw a simple WebGL scene, then consider a WebXR session later',
    camera: 'Perspective camera looking at the origin',
    next: 'Add lighting, a ground plane, and a user-controlled object',
  }
}
`,
  },
  {
    id: 'ev',
    name: 'EV range helper',
    script: `export function rangeMiles(kwh, whPerMile) {
  if (kwh <= 0 || whPerMile <= 0) {
    throw new Error('Capacity and consumption must be positive')
  }
  return (kwh * 1000) / whPerMile
}

export function telemetryLine(speedMph, batteryPercent) {
  return \`speed=\${speedMph} mph battery=\${batteryPercent}%\`
}
`,
  },
]

export const JS_ECOSYSTEM = [
  { title: 'Vanilla JS / ESNext', body: 'Modern JavaScript modules, async functions, and DOM APIs. This tab drafts the source; it does not eval it.' },
  { title: 'TypeScript', body: 'Typed JavaScript has its own Code Lab tab, with strict templates, a tsconfig starter, and a type-hygiene checker.' },
  { title: 'Node.js / Deno / Bun', body: 'Server and CLI runtimes for file scripts and APIs. Run those on your machine or a future backend.' },
  { title: 'React / Vue / Svelte', body: 'UI libraries for component apps. GantryVane itself is a React prototype; this tab only drafts starter components.' },
  { title: 'Express / Fastify', body: 'HTTP frameworks for JSON endpoints. A sketch here does not start a server.' },
  { title: 'Three.js / WebXR', body: '3D and VR scene libraries. The starter points toward a later VR view and does not load a 3D runtime here.' },
  { title: 'Vitest / Playwright', body: 'Unit and browser test tools. Keep tests on your machine and review failures before shipping.' },
]

export const JS_CHEATSHEET = [
  { title: 'Bindings', body: 'Use const by default and let when a value changes. Avoid var.' },
  { title: 'Functions', body: 'function add(a, b) { return a + b } or const add = (a, b) => a + b.' },
  { title: 'Modules', body: 'export function name() {} and import { name } from "./file.js".' },
  { title: 'Async', body: 'await fetch(url) inside try/catch, then check response.ok before reading JSON.' },
  { title: 'Types', body: 'interface Sample { id: string } and function read(sample: Sample): string.' },
  { title: 'DOM safety', body: 'Prefer textContent over innerHTML when showing untrusted text.' },
]

function lineNumber(script: string, index: number): number {
  return script.slice(0, index).split('\n').length
}

export function checkJsScript(script: string): JsFinding[] {
  const findings: JsFinding[] = []
  const rules: { id: string; severity: JsFinding['severity']; title: string; tip: string; pattern: RegExp }[] = [
    { id: 'eval', severity: 'high', title: 'eval(', tip: 'eval runs text as code. Parse data with JSON.parse or a small allowlist instead.', pattern: /\beval\s*\(/ },
    { id: 'function', severity: 'high', title: 'new Function', tip: 'new Function compiles text into code. Keep logic in reviewed functions.', pattern: /\bnew\s+Function\b/ },
    { id: 'innerhtml', severity: 'high', title: 'innerHTML', tip: 'innerHTML can inject markup. Use textContent or a safe renderer for untrusted text.', pattern: /\.innerHTML\b/ },
    { id: 'outerhtml', severity: 'high', title: 'outerHTML', tip: 'outerHTML replaces an element from a string. Prefer DOM methods that do not parse HTML.', pattern: /\.outerHTML\b/ },
    { id: 'write', severity: 'high', title: 'document.write', tip: 'document.write can overwrite the page. Build DOM nodes or set textContent instead.', pattern: /\bdocument\.write\s*\(/ },
    { id: 'dangerous', severity: 'high', title: 'dangerouslySetInnerHTML', tip: 'This React escape hatch injects HTML. Render text, or sanitize with a reviewed library on a server.', pattern: /dangerouslySetInnerHTML/ },
    { id: 'timer', severity: 'high', title: 'String-based timer', tip: 'setTimeout or setInterval with a string evaluates code. Pass a function instead.', pattern: /\bset(?:Timeout|Interval)\s*\(\s*['"`]/ },
    { id: 'child', severity: 'high', title: 'child_process or exec(', tip: 'Do not shell out from untrusted input. If a local script must run a program, use an argument list and review it first.', pattern: /child_process|\bexec\s*\(/ },
    { id: 'proto', severity: 'high', title: '__proto__', tip: 'Writing __proto__ can pollute object prototypes. Use Object.create or a Map.', pattern: /__proto__/ },
    { id: 'secret', severity: 'high', title: 'Hardcoded secret or API key', tip: 'Remove keys and passwords from the script. Load them from server environment variables.', pattern: /(api[_-]?key|secret|password|token)\s*[:=]\s*['"][^'"]{6,}['"]|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{16,}/i },
    { id: 'var', severity: 'low', title: 'var instead of const or let', tip: 'var is function-scoped and easy to leak. Use const or let.', pattern: /\bvar\s+[A-Za-z_$]/ },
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

  if (/\bfetch\s*\(/.test(script) && !/\.ok\b/.test(script) && !/\bcatch\b/.test(script)) {
    const index = script.search(/\bfetch\s*\(/)
    findings.push({
      id: 'fetch',
      line: lineNumber(script, Math.max(0, index)),
      severity: 'medium',
      title: 'fetch without an error check',
      tip: 'Check response.ok and wrap the call in try/catch so a failed request is handled.',
    })
  }

  return findings
}

export function applyJsBuilder(script: string, options: JsBuilderOptions): string {
  let next = script.trimEnd() + '\n'
  if (options.jsdoc && !next.includes('Sample script drafted in GantryVane.')) {
    next = `/**\n * Sample script drafted in GantryVane.\n */\n${next}`
  }
  if (options.strictEsm) {
    if (!next.includes("'use strict'") && !next.includes('"use strict"')) next = `'use strict'\n${next}`
    if (!/\bexport\b/.test(next)) next += `\nexport {}\n`
  }
  if (options.tryCatch && !next.includes('try {')) {
    next += `\ntry {\n  // Review this block before running it on your machine.\n} catch (error) {\n  const message = error instanceof Error ? error.message : 'Unknown error'\n  console.error(message)\n}\n`
  }
  return next
}

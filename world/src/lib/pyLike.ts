import { evalExpr, isTruthy } from './expr'

type Line = { indent: number; text: string; no: number }

type Node =
  | { kind: 'assign'; name: string; expr: string }
  | { kind: 'print'; expr: string }
  | { kind: 'if'; cond: string; body: Node[]; other: Node[] }
  | { kind: 'while'; cond: string; body: Node[] }
  | { kind: 'for'; name: string; count: string; body: Node[] }

function readLines(source: string): Line[] {
  return source.split('\n').flatMap((raw, index) => {
    const stripped = raw.replace(/#.*$/, '')
    if (!stripped.trim()) return []
    const indent = stripped.match(/^ */)?.[0].length ?? 0
    if (indent % 4 !== 0) throw new Error(`Line ${index + 1}: indent with multiples of 4 spaces`)
    return [{ indent, text: stripped.trim(), no: index + 1 }]
  })
}

function parseSuite(lines: Line[], start: number, indent: number): { nodes: Node[]; next: number } {
  const nodes: Node[] = []
  let i = start
  while (i < lines.length && lines[i].indent === indent) {
    const line = lines[i]
    const printMatch = line.text.match(/^print\((.*)\)$/)
    if (printMatch) {
      nodes.push({ kind: 'print', expr: printMatch[1] })
      i += 1
      continue
    }
    const assignMatch = line.text.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/)
    if (assignMatch && !line.text.startsWith('if ') && !line.text.startsWith('while ') && !line.text.startsWith('for ')) {
      nodes.push({ kind: 'assign', name: assignMatch[1], expr: assignMatch[2] })
      i += 1
      continue
    }
    const ifMatch = line.text.match(/^if\s+(.+):$/)
    if (ifMatch) {
      const body = parseSuite(lines, i + 1, indent + 4)
      let other: Node[] = []
      let next = body.next
      if (next < lines.length && lines[next].indent === indent && lines[next].text === 'else:') {
        const elseBody = parseSuite(lines, next + 1, indent + 4)
        other = elseBody.nodes
        next = elseBody.next
      }
      nodes.push({ kind: 'if', cond: ifMatch[1], body: body.nodes, other })
      i = next
      continue
    }
    const whileMatch = line.text.match(/^while\s+(.+):$/)
    if (whileMatch) {
      const body = parseSuite(lines, i + 1, indent + 4)
      nodes.push({ kind: 'while', cond: whileMatch[1], body: body.nodes })
      i = body.next
      continue
    }
    const forMatch = line.text.match(/^for\s+([A-Za-z_][A-Za-z0-9_]*)\s+in\s+range\((.+)\):$/)
    if (forMatch) {
      const body = parseSuite(lines, i + 1, indent + 4)
      nodes.push({ kind: 'for', name: forMatch[1], count: forMatch[2], body: body.nodes })
      i = body.next
      continue
    }
    throw new Error(`Line ${line.no}: unsupported statement "${line.text}"`)
  }
  if (i < lines.length && lines[i].indent > indent) {
    throw new Error(`Line ${lines[i].no}: unexpected indent`)
  }
  return { nodes, next: i }
}

export function runPyLike(source: string): { ok: boolean; output: string[]; error?: string } {
  const output: string[] = []
  const vars = new Map<string, number | string>()
  let steps = 0
  const tick = () => {
    steps += 1
    if (steps > 5000) throw new Error('Step limit reached')
  }

  const exec = (nodes: Node[]) => {
    for (const node of nodes) {
      tick()
      if (node.kind === 'assign') {
        vars.set(node.name, evalExpr(node.expr, vars) as number | string)
      } else if (node.kind === 'print') {
        output.push(String(evalExpr(node.expr, vars)))
      } else if (node.kind === 'if') {
        exec(isTruthy(evalExpr(node.cond, vars)) ? node.body : node.other)
      } else if (node.kind === 'while') {
        let guard = 0
        while (isTruthy(evalExpr(node.cond, vars))) {
          guard += 1
          if (guard > 1000) throw new Error('while loop exceeded 1000 iterations')
          exec(node.body)
        }
      } else if (node.kind === 'for') {
        const count = Number(evalExpr(node.count, vars))
        if (!Number.isInteger(count) || count < 0 || count > 1000) throw new Error('range() must be an integer 0..1000')
        for (let i = 0; i < count; i += 1) {
          vars.set(node.name, i)
          exec(node.body)
        }
      }
    }
  }

  try {
    const lines = readLines(source)
    const parsed = parseSuite(lines, 0, 0)
    if (parsed.next !== lines.length) throw new Error('Could not parse the whole program')
    exec(parsed.nodes)
    return { ok: true, output }
  } catch (error) {
    return { ok: false, output, error: error instanceof Error ? error.message : 'Runtime error' }
  }
}

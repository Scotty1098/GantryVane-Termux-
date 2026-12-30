export type Token = { text: string; kind: 'plain' | 'comment' | 'string' | 'number' | 'keyword' }

const KEYWORDS = new Set([
  'const',
  'let',
  'var',
  'function',
  'return',
  'if',
  'else',
  'for',
  'while',
  'in',
  'range',
  'print',
  'true',
  'false',
  'and',
  'or',
  'not',
  'repeat',
  'set',
  'console',
  'log',
])

export function tokenizeHighlight(source: string): Token[] {
  const tokens: Token[] = []
  const pattern = /(\/\/.*$|#.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_][A-Za-z0-9_]*)\b/gm
  let last = 0
  for (const match of source.matchAll(pattern)) {
    const index = match.index ?? 0
    if (index > last) tokens.push({ text: source.slice(last, index), kind: 'plain' })
    if (match[1]) tokens.push({ text: match[1], kind: 'comment' })
    else if (match[2]) tokens.push({ text: match[2], kind: 'string' })
    else if (match[3]) tokens.push({ text: match[3], kind: 'number' })
    else if (match[4] && KEYWORDS.has(match[4])) tokens.push({ text: match[4], kind: 'keyword' })
    else tokens.push({ text: match[0], kind: 'plain' })
    last = index + match[0].length
  }
  if (last < source.length) tokens.push({ text: source.slice(last), kind: 'plain' })
  return tokens
}

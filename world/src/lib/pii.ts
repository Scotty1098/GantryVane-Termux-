export type PiiHit = {
  kind: 'SSN' | 'payment card' | 'password' | 'bank number'
  sample: string
}

const PATTERNS: { kind: PiiHit['kind']; pattern: RegExp }[] = [
  { kind: 'SSN', pattern: /\b\d{3}-\d{2}-\d{4}\b/g },
  { kind: 'SSN', pattern: /\b(?:ssn|social security)\b[^.\n]{0,24}\d{9}\b/gi },
  { kind: 'payment card', pattern: /\b(?:\d[ -]*?){13,19}\b/g },
  { kind: 'password', pattern: /\b(?:password|passwd|passcode)\b\s*(?:is|:|=)\s*\S+/gi },
  { kind: 'bank number', pattern: /\b(?:routing|account)\s*(?:number|no\.?|#)?\s*(?:is|:|=)?\s*\d{6,17}\b/gi },
]

function luhnOk(digits: string): boolean {
  let sum = 0
  let alt = false
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = Number(digits[i])
    if (alt) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
    alt = !alt
  }
  return sum % 10 === 0
}

export function findPii(text: string): PiiHit[] {
  const hits: PiiHit[] = []
  for (const rule of PATTERNS) {
    rule.pattern.lastIndex = 0
    for (const match of text.matchAll(rule.pattern)) {
      const sample = match[0]
      if (rule.kind === 'payment card') {
        const digits = sample.replace(/\D/g, '')
        if (digits.length < 13 || digits.length > 19 || !luhnOk(digits)) continue
      }
      hits.push({ kind: rule.kind, sample })
    }
  }
  return hits
}

export function redactPii(text: string): string {
  let next = text
  for (const hit of findPii(text)) {
    next = next.split(hit.sample).join(`[redacted ${hit.kind}]`)
  }
  return next
}

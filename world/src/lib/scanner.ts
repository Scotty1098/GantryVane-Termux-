export type ScanFinding = {
  id: string
  severity: 'high' | 'medium' | 'low'
  title: string
  detail: string
  line: number
}

type Rule = {
  id: string
  severity: ScanFinding['severity']
  title: string
  detail: string
  pattern: RegExp
}

const RULES: Rule[] = [
  {
    id: 'secret',
    severity: 'high',
    title: 'Possible hardcoded secret',
    detail: 'Move API keys, tokens, and passwords to server-side secrets. Do not commit them.',
    pattern: /(api[_-]?key|secret|password|token)\s*[:=]\s*['"][^'"]{6,}['"]/i,
  },
  {
    id: 'aws',
    severity: 'high',
    title: 'Cloud access key pattern',
    detail: 'This looks like a long-lived cloud key. Rotate it if it was real, and keep keys off the client.',
    pattern: /AKIA[0-9A-Z]{16}/,
  },
  {
    id: 'eval',
    severity: 'high',
    title: 'eval or Function constructor',
    detail: 'Dynamic code execution can run untrusted input. Prefer a parser or a strict allowlist.',
    pattern: /\beval\s*\(|new\s+Function\s*\(/,
  },
  {
    id: 'innerhtml',
    severity: 'high',
    title: 'innerHTML assignment',
    detail: 'Writing HTML from untrusted strings can cause XSS. Use textContent or a sanitizer.',
    pattern: /\.innerHTML\s*=/,
  },
  {
    id: 'sql',
    severity: 'high',
    title: 'SQL string interpolation',
    detail: 'Build queries with bound parameters, not string concatenation or template interpolation.',
    pattern: /(select|insert|update|delete).{0,40}(\+|\$\{)/i,
  },
  {
    id: 'http',
    severity: 'medium',
    title: 'Insecure HTTP URL',
    detail: 'Prefer HTTPS for network calls so credentials and data are not sent in clear text.',
    pattern: /http:\/\/[^\s'"]+/i,
  },
  {
    id: 'random',
    severity: 'medium',
    title: 'Weak randomness',
    detail: 'Math.random is not suitable for tokens, session IDs, or password-reset secrets.',
    pattern: /Math\.random\s*\(/,
  },
  {
    id: 'docwrite',
    severity: 'medium',
    title: 'document.write',
    detail: 'document.write can inject markup and break pages. Update the DOM with safe APIs.',
    pattern: /document\.write\s*\(/,
  },
]

export const SAMPLE_SCAN = `const apiKey = "demo_live_key_12345"
const query = "SELECT * FROM users WHERE id = " + userId
node.innerHTML = location.hash
fetch("http://example.test/data")
const token = Math.random().toString(16)
eval(userCode)
`

export function scanCode(source: string): ScanFinding[] {
  const findings: ScanFinding[] = []
  const lines = source.split('\n')
  lines.forEach((line, index) => {
    for (const rule of RULES) {
      rule.pattern.lastIndex = 0
      if (rule.pattern.test(line)) {
        findings.push({
          id: `${rule.id}-${index}`,
          severity: rule.severity,
          title: rule.title,
          detail: rule.detail,
          line: index + 1,
        })
      }
    }
  })
  return findings
}

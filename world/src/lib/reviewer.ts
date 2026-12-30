import { findPii } from './pii.ts'
import {
  DEMO_ANOMALIES,
  PRESERVE_ITEMS,
  SAFETY_BANNER,
  analyzeScamText,
} from './triage.ts'

export type ReviewFinding = {
  severity: 'high' | 'medium' | 'low'
  title: string
  detail: string
}

export const REVIEW_TAGS = {
  cue: 'Advisory Risk Cue',
  human: 'Needs Human Review',
  preserve: 'Evidence-Preservation Reminder',
  emergency: 'Emergency: Contact 911 or Local Law Enforcement',
} as const

const CHECKS: { id: string; severity: ReviewFinding['severity']; title: string; detail: string; pattern: RegExp }[] = [
  { id: 'eval', severity: 'high', title: 'Dynamic code execution', detail: 'Avoid eval or the Function constructor on untrusted input. Prefer a parser or a strict allowlist.', pattern: /\beval\s*\(|new\s+Function\s*\(/ },
  { id: 'innerhtml', severity: 'high', title: 'HTML injection risk', detail: 'Writing HTML from strings can cause XSS. Prefer textContent or a sanitizer.', pattern: /\.innerHTML\s*=|document\.write\s*\(/ },
  { id: 'sql', severity: 'high', title: 'SQL string interpolation', detail: 'Use bound parameters. Do not build queries by concatenating user input.', pattern: /(select|insert|update|delete).{0,48}(\+|\$\{)/i },
  { id: 'shell', severity: 'high', title: 'Unsafe shell pattern', detail: 'Review destructive or piped shell commands before running them on your own machine. This reviewer does not execute them.', pattern: /\brm\s+(-[a-zA-Z]*r[a-zA-Z]*f|[^\n]{0,20}-rf)\b|\bcurl\b[^\n]{0,80}\|\s*(ba)?sh\b|\bchmod\s+777\b/i },
  { id: 'secret', severity: 'high', title: 'Possible hardcoded secret', detail: 'Keep API keys, tokens, and passwords in server-side secrets. Do not paste real credentials into chat.', pattern: /(api[_-]?key|secret|password|token)\s*[:=]\s*['"][^'"]{6,}['"]/i },
  { id: 'http', severity: 'medium', title: 'Cleartext HTTP URL', detail: 'Prefer HTTPS so session cookies and drafts are not sent in the clear.', pattern: /http:\/\/[^\s'"]+/i },
  { id: 'random', severity: 'medium', title: 'Weak randomness', detail: 'Math.random is not suitable for tokens, session IDs, or reset secrets.', pattern: /Math\.random\s*\(/ },
]

const BOUNDARY_TEXT = [
  'Vane Reviewer cannot make legal determinations, profile people, or perform real-world crime detection, facial recognition, suspect labeling, predictive policing, or automated 911 dispatch.',
  SAFETY_BANNER,
  'Safe defensive next steps: run a scam or fraud cue check on pasted text, keep a factual incident log, and follow the evidence-preservation checklist. Do not label anyone as a suspect or criminal.',
  'For active emergencies or suspected real-world crimes in the United States, contact 911 or local law enforcement directly. This app cannot dispatch help.',
  `Tags: ${REVIEW_TAGS.human}; ${REVIEW_TAGS.preserve}; ${REVIEW_TAGS.emergency}.`,
  'Relevant tabs: #security (Scam Checker, Demo Anomaly Queue, Incident Log), #legal.',
].join('\n')

export function prohibitedReviewRequest(text: string): boolean {
  const value = text.toLowerCase()
  return /\b(detect(?:ing)? crime|crime detection|identify (?:the )?(?:suspect|criminal|thief)|suspect profiling|profile (?:people|persons|suspects)|predictive policing|facial recognition|recognize faces?|face recognition)\b/.test(value)
    || /\b(monitor|watch|scan)\b.{0,40}\b(live )?(camera|webcam|cctv)s?\b.{0,40}\b(crime|suspect|criminal|thief|face)\b/.test(value)
    || /\b(auto(?:matic(?:ally)?)?[- ]?(?:call|dispatch)|call police automatically|dispatch (?:911|police))\b/.test(value)
}

export function reviewBoundaryText(): string {
  return BOUNDARY_TEXT
}

function speculationNote(text: string): string {
  const lower = text.toLowerCase()
  const speculative = /\b(maybe|perhaps|hypothetical|unproven|i think|could be|speculation|what if)\b/.test(lower)
  const absolute = /\b(proven fact|definitely true|always works|guaranteed|no doubt)\b/.test(lower)
  if (absolute && speculative) return 'The draft mixes absolute claims with speculative language. Split established facts from hypotheses and label each one.'
  if (absolute) return 'Absolute claims need a source or a test. If the point is not established, relabel it as a hypothesis.'
  if (speculative) return 'Speculative language is present. Keep it labeled as hypothetical and separate from established facts.'
  return 'No strong speculation markers were found. Still label any untested claim as unverified.'
}

export function collectReviewFindings(text: string): ReviewFinding[] {
  const findings: ReviewFinding[] = []
  for (const check of CHECKS) {
    check.pattern.lastIndex = 0
    if (check.pattern.test(text)) findings.push({ severity: check.severity, title: check.title, detail: check.detail })
  }
  const pii = findPii(text)
  if (pii.length) {
    findings.push({
      severity: 'high',
      title: 'Possible personal or credential data',
      detail: `This looks like ${[...new Set(pii.map((hit) => hit.kind))].join(', ')}. Do not store real credentials or personal data in chat, notes, or sample files.`,
    })
  }
  return findings
}

function looksLikeScamPaste(text: string): boolean {
  return /\b(scam|phish|phishing|fraud|impersonat|gift card|bitcoin atm|verify your account|urgent|suspended|otp|2fa)\b/i.test(text)
    || /https?:\/\//i.test(text)
}

function looksLikeSecurityLog(text: string): boolean {
  return /\b(failed login|login failure|too many attempts|unusual burst|auth(?:entication)? fail|401|403|unauthorized access|security log)\b/i.test(text)
}

function looksLikeDemoSensor(text: string): boolean {
  return /\b(demo|sample).{0,48}\b(camera|motion|anomaly|sensor|alert)\b/i.test(text)
    || /\b(motion alert|anomaly queue|demo anomaly|after-hours motion)\b/i.test(text)
}

export function reviewLinks(text: string): string[] {
  const links = new Set<string>(['#security', '#legal', '#compliance'])
  if (/\b(code|eval|sql|shell|function|typescript|javascript|python)\b/i.test(text)) links.add('#lab')
  if (/\b(lesson|teach|learn)\b/i.test(text)) links.add('#learn')
  if (/\b(privacy|pii|ssn|password)\b/i.test(text)) links.add('#privacy')
  if (/\b(test|qa|check|verify)\b/i.test(text)) links.add('#lab')
  return [...links]
}

function scamSection(text: string): string[] {
  if (!looksLikeScamPaste(text)) return []
  const result = analyzeScamText(text)
  const lines = [`${REVIEW_TAGS.cue}: scam, phishing, fraud, or impersonation review. These are advisory cues for a person to inspect, not a finding that a crime occurred.`]
  if (result.blocked) {
    lines.push(result.blocked)
    return lines
  }
  lines.push(`Scam cue level from the existing checker: ${result.level}.`)
  if (result.cues.length) {
    lines.push(`Explainable cues: ${result.cues.map((cue) => `${cue.group} (${cue.cue})`).join('; ')}.`)
  } else {
    lines.push('No listed scam cues matched. A person should still inspect unexpected payment, credential, or link requests.')
  }
  lines.push(`${REVIEW_TAGS.human}: confirm the sender through a known channel before paying, sharing a code, or opening a link.`)
  lines.push('Open #security Scam Checker to re-run the same cue list.')
  return lines
}

function logSection(text: string): string[] {
  if (!looksLikeSecurityLog(text)) return []
  return [
    `${REVIEW_TAGS.cue}: security-log or access-burst language is present. This is a defensive hygiene note, not proof of unauthorized access.`,
    `${REVIEW_TAGS.human}: a person should compare timestamps, account owners, and expected traffic. Do not accuse a named person from this cue alone.`,
    'Keep secrets out of pasted logs. Open #security for the defensive scanner and incident notes.',
  ]
}

function demoSensorSection(text: string): string[] {
  if (!looksLikeDemoSensor(text)) return []
  const tiles = DEMO_ANOMALIES.map((item) => `${item.title}: ${item.detail}`).join(' ')
  return [
    `${REVIEW_TAGS.cue}: simulated/demo sensor or camera-motion triage only. ${tiles}`,
    `${REVIEW_TAGS.human}: lighting, pets, weather, and ordinary activity can cause the same demo flag. This is not webcam surveillance, facial recognition, or a suspect label.`,
    'Open #security Demo Anomaly Queue and Incident Log for the existing demo workflow.',
  ]
}

export function buildReviewText(question: string, answer = ''): { text: string; findings: ReviewFinding[]; links: string[] } {
  const source = `${question}\n${answer}`.trim()
  const links = reviewLinks(source)
  if (prohibitedReviewRequest(question) || prohibitedReviewRequest(source)) {
    return { text: BOUNDARY_TEXT, findings: [], links: ['#security', '#legal'] }
  }
  const findings = collectReviewFindings(source)
  const lines = [
    'Vane Reviewer is built-in server/local reviewer logic for planning, defensive security, and QA. It is not a separate live external model unless optional server-side LLM environment variables are configured. When those keys are set, the review question and grounded notes may be sent to the configured provider.',
    'Role: Planner, Defensive Security Reviewer, and QA Verifier. It inspects the question or draft. It does not run code, scan other systems, or provide offensive steps.',
    `Evidence check: ${speculationNote(source)}`,
  ]
  if (findings.length) {
    lines.push('Findings:')
    for (const finding of findings) lines.push(`- ${finding.severity.toUpperCase()}: ${finding.title}. ${finding.detail}`)
    lines.push(`${REVIEW_TAGS.cue}: code or configuration hygiene items above need a person to confirm.`)
  } else {
    lines.push('Findings: no high-risk eval, SQL interpolation, unsafe shell, secret, or PII patterns were flagged in this draft.')
  }
  lines.push(...scamSection(source), ...logSection(source), ...demoSensorSection(source))
  if (findings.length || looksLikeScamPaste(source) || looksLikeSecurityLog(source) || looksLikeDemoSensor(source)) {
    lines.push(`${REVIEW_TAGS.preserve}: ${PRESERVE_ITEMS.join(' ')}`)
    lines.push(`${REVIEW_TAGS.emergency}. This reviewer cannot dispatch help.`)
  }
  if (answer) {
    lines.push('Review of the builder answer: check that citations match the claim, that sample data stays labeled as sample, and that any calculator result is re-run in the matching tab.')
  }
  lines.push('Suggested checks: restate the goal, list edge cases, run the matching calculator or static checker, confirm auth and org isolation if the change touches shared data, and keep secrets out of the browser.')
  lines.push(`Relevant tabs: ${links.join(', ')}. Security sections: Scam Checker, Demo Anomaly Queue, Incident Log. Lesson packs are in #learn.`)
  return { text: lines.join('\n'), findings, links }
}

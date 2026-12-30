import { findPii, redactPii } from './pii'
import { piiNudge } from './messages'

export const GROK_BANNER = 'Independent Prototype — Local chat + copy-ready handoff only. Not affiliated with xAI/Grok and NOT connected to a live Grok API yet.'

export const GROK_CONTEXTS = [
  { id: 'math', label: 'Mathematics', text: 'GantryVane Mathematics is a local calculator, grapher, solver, statistics lab, and formula library. Results are educational estimates.' },
  { id: 'construction', label: 'Construction', text: 'GantryVane Construction is an educational estimating prototype, not stamped engineering or a permit.' },
  { id: 'rockets', label: 'Rockets & Boosters', text: 'GantryVane Rockets & Boosters is a civilian 2D launch sketch with generic vehicle concepts.' },
  { id: 'space', label: 'Space / Space GPS', text: 'GantryVane Space and Space GPS are simulated educational maps. They do not read device location or claim agency affiliation.' },
  { id: 'measurements', label: 'Measurements', text: 'GantryVane Measurements compares approximate planet, star, and galaxy distances. Other-universe ideas are labeled hypothetical and not measurable.' },
  { id: 'satellites', label: 'Satellites', text: 'GantryVane Satellites is a civilian orbit and coverage sketch with generic presets.' },
  { id: 'lab', label: 'Coding Lab', text: 'GantryVane Programming (Coding Lab) builds and checks source locally. Most language tabs do not compile or run in the browser.' },
  { id: 'security', label: 'Security checklist', text: 'GantryVane Security is defensive only: secret scanning, phishing hygiene, MFA guidance, and incident checklists. No offensive tools.' },
  { id: 'custom', label: 'Custom note', text: '' },
] as const

export type GrokDraft = {
  contextId: string
  customNote: string
  goal: string
}

export const EMPTY_GROK_DRAFT: GrokDraft = { contextId: 'math', customNote: '', goal: '' }

export function grokPiiWarning(text: string): string {
  const nudge = piiNudge(text)
  if (nudge) return nudge
  const hits = findPii(text)
  if (hits.length) return `This looks like ${hits.map((hit) => hit.kind).join(', ')}. Remove private details before generating a handoff.`
  return ''
}

export function buildGrokMarkdown(draft: GrokDraft, redact = false): string {
  const context = GROK_CONTEXTS.find((item) => item.id === draft.contextId) ?? GROK_CONTEXTS[0]
  const note = draft.contextId === 'custom' ? draft.customNote : context.text
  const goal = redact ? redactPii(draft.goal) : draft.goal.trim()
  const safeNote = redact ? redactPii(note) : note.trim()
  return [
    '# GantryVane handoff prompt',
    '',
    GROK_BANNER,
    'This text was generated locally. Nothing was sent to an external AI.',
    '',
    '## Context',
    safeNote || '(no context selected)',
    '',
    '## Goal',
    goal || '(goal not entered)',
    '',
    '## Safety',
    '- Do not paste secrets, passwords, or personal data.',
    '- Treat any reply as unverified until a person reviews it.',
  ].join('\n')
}

export function buildGrokJson(draft: GrokDraft, redact = false): string {
  const context = GROK_CONTEXTS.find((item) => item.id === draft.contextId) ?? GROK_CONTEXTS[0]
  return JSON.stringify({
    protocol: 'local-handoff-draft',
    connected: false,
    affiliated: false,
    sender: 'GantryVane',
    receiver: 'external browser session started by the user (not connected)',
    context: redact ? redactPii(draft.contextId === 'custom' ? draft.customNote : context.text) : (draft.contextId === 'custom' ? draft.customNote : context.text),
    goal: redact ? redactPii(draft.goal) : draft.goal.trim(),
    status: 'draft-not-sent',
  }, null, 2)
}

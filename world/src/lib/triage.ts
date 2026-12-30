import { findPii } from './pii'
import { cameraSecretProblem } from './cameras'
import { csvSafe } from './measurements'
import { piiNudge } from './messages'

export const SAFETY_BANNER = 'This browser prototype cannot detect real-world crime, identify people, or dispatch emergency services. Automated alerts can produce false positives and cannot judge legal intent. For active danger or emergencies, call 911 (in the US) directly.'

export const INCIDENT_CATEGORIES = [
  'Scam/Phishing',
  'Suspicious Activity',
  'Property/Damage',
  'Safety Hazard',
  'Other',
] as const

export type IncidentCategory = (typeof INCIDENT_CATEGORIES)[number]

export type IncidentEntry = {
  id: string
  at: string
  category: IncidentCategory
  notes: string
}

export type ScamCue = {
  group: string
  cue: string
}

export type ScamResult = {
  level: 'Low' | 'Medium' | 'High'
  cues: ScamCue[]
  blocked: string
}

export const SAMPLE_PHISHING = 'URGENT: Your account is suspended. Act now or a warrant will be issued. This is the bank fraud dept. Pay with a gift card or bitcoin atm only. Reply with your password and OTP verification code. Open http://bit.ly/secure-login or http://192.0.2.10/login'

export const DEMO_ANOMALIES = [
  { id: 'motion', camera: 'Front Entry (Demo)', title: 'After-Hours Motion Zone (Demo)', detail: 'A sample motion flag on a demo tile. Lighting and pets can cause the same cue.' },
  { id: 'door', camera: 'Garage / EV Bay (Demo)', title: 'Door-Open Contact Alert (Demo)', detail: 'A sample door-contact flag. This is a demo sensor note, not a confirmed entry.' },
  { id: 'audio', camera: 'Workshop (Demo)', title: 'Sudden Audio Spike (Demo)', detail: 'A sample loud-sound flag. Tools, weather, and animals can trigger the same cue.' },
  { id: 'package', camera: 'Perimeter (Demo)', title: 'Package Removed? — Human Review (Demo)', detail: 'A sample package-zone change. A person must review the situation. This is not a theft finding.' },
] as const

export const PRESERVE_ITEMS = [
  'Prioritize physical safety first and leave the area if you are in danger',
  'Call 911 for emergencies. This app cannot dispatch help',
  'Save screenshots, message headers, receipts, and serial numbers if it is safe to do so',
  'Record official case numbers only after you file with local authorities',
  'Avoid confronting anyone directly',
]

export const LIMITATION_NOTES = [
  'Automated cues can be false positives from lighting, angles, weather, pets, and ordinary activity.',
  'Camera views miss context. A demo flag is not a complete observation.',
  'Automated surveillance can carry bias and should not be used to profile people or groups.',
  'Privacy and consent still apply. Record only what you are allowed to record, and post notice where required.',
  'Human judgment and due process are required before anyone treats an alert as evidence of wrongdoing.',
]

const CUES: { group: string; cue: string; pattern: RegExp }[] = [
  { group: 'Urgency or threat', cue: 'act now', pattern: /\bact now\b/i },
  { group: 'Urgency or threat', cue: 'suspended', pattern: /\bsuspended\b/i },
  { group: 'Urgency or threat', cue: 'warrant', pattern: /\bwarrant\b/i },
  { group: 'Urgency or threat', cue: 'arrest', pattern: /\barrest\b/i },
  { group: 'Unusual payment demand', cue: 'gift card', pattern: /\bgift cards?\b/i },
  { group: 'Unusual payment demand', cue: 'wire', pattern: /\bwire(?:\s+transfer)?\b/i },
  { group: 'Unusual payment demand', cue: 'crypto only', pattern: /\bcrypto only\b/i },
  { group: 'Unusual payment demand', cue: 'bitcoin atm', pattern: /\bbitcoin atm\b/i },
  { group: 'Credential or code request', cue: 'password', pattern: /\bpasswords?\b/i },
  { group: 'Credential or code request', cue: 'OTP', pattern: /\botp\b/i },
  { group: 'Credential or code request', cue: '2FA', pattern: /\b2fa\b/i },
  { group: 'Credential or code request', cue: 'verification code', pattern: /\bverification code\b/i },
  { group: 'Impersonation cue', cue: 'IRS', pattern: /\birs\b/i },
  { group: 'Impersonation cue', cue: 'bank fraud dept', pattern: /\bbank fraud dept\b/i },
  { group: 'Impersonation cue', cue: 'tech support', pattern: /\btech support\b/i },
  { group: 'Impersonation cue', cue: 'grandchild', pattern: /\bgrandchild\b/i },
  { group: 'Suspicious link format', cue: 'shortener', pattern: /\b(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly)\b/i },
  { group: 'Suspicious link format', cue: 'http://', pattern: /\bhttp:\/\//i },
  { group: 'Suspicious link format', cue: 'IP-literal URL', pattern: /\bhttps?:\/\/(?:\d{1,3}\.){3}\d{1,3}\b/i },
  { group: 'Suspicious link format', cue: 'mismatched link cue', pattern: /\b(?:click here|verify (?:your )?account|secure-login)\b/i },
]

export function analyzeScamText(text: string): ScamResult {
  const value = text.trim()
  if (!value) return { level: 'Low', cues: [], blocked: 'Paste the suspicious message text first.' }
  if (value.length > 4000) return { level: 'Low', cues: [], blocked: 'Keep the pasted text to 4000 characters or fewer.' }
  const secret = piiNudge(value) || cameraSecretProblem(value)
  if (secret || findPii(value).length) {
    return { level: 'Low', cues: [], blocked: secret || 'Do not paste passwords, SSNs, card numbers, or 2FA codes. Remove those details and try again.' }
  }
  const cues = CUES.filter((item) => item.pattern.test(value)).map((item) => ({ group: item.group, cue: item.cue }))
  const level = cues.length >= 4 ? 'High' : cues.length >= 2 ? 'Medium' : 'Low'
  return { level, cues, blocked: '' }
}

export function incidentProblem(entry: { at: string; category: string; notes: string }): string {
  if (!entry.at || Number.isNaN(Date.parse(entry.at))) return 'Enter a valid date and time.'
  if (!(INCIDENT_CATEGORIES as readonly string[]).includes(entry.category)) return 'Choose an incident category.'
  const notes = entry.notes.trim()
  if (!notes || notes.length > 500) return 'Enter factual notes of 1 to 500 characters.'
  if (findPii(notes).length || piiNudge(notes)) return 'Do not store passwords, SSNs, card numbers, emails, phone numbers, or other private identifiers.'
  const secret = cameraSecretProblem(notes)
  if (secret) return secret
  if (/\b\d{1,6}\s+[A-Za-z0-9.'-]+(?:\s+[A-Za-z0-9.'-]+)?\s+(?:st|street|ave|avenue|rd|road|blvd|lane|ln|drive|dr|way|court|ct)\b/i.test(notes)) {
    return 'Do not store street addresses in the incident log.'
  }
  if (/\b(?:face|facial|race|ethnicity|suspect is|guilty|the thief|the criminal)\b/i.test(notes)) {
    return 'Keep notes factual. Do not store faces, demographic labels, or accusations.'
  }
  return ''
}

export function exportIncidentsJson(entries: IncidentEntry[]): string {
  return JSON.stringify({ format: 'gantryvane-incident-log', version: 1, entries }, null, 2)
}

export function exportIncidentsMarkdown(entries: IncidentEntry[]): string {
  const rows = entries.map((entry) => `- ${entry.at} · ${entry.category} · ${entry.notes.replaceAll('\n', ' ')}`)
  return ['# GantryVane incident log', '', 'Local factual notes only. Not a crime finding.', '', ...rows].join('\n')
}

export function exportIncidentsCsv(entries: IncidentEntry[]): string {
  const rows = [['time', 'category', 'notes'], ...entries.map((entry) => [entry.at, entry.category, entry.notes])]
  return rows.map((row) => row.map(csvSafe).join(',')).join('\n')
}

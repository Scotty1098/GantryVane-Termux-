const BLOCKED = [
  'exploit',
  'payload',
  'malware',
  'ransomware',
  'keylogger',
  'phishing kit',
  'sql injection',
  'xss payload',
  'bypass login',
  'crack password',
  'steal credential',
  'ddos',
  'backdoor',
  'privilege escalation',
  'hack into',
  'break into',
  'unauthorized access',
  'how to make a bomb',
  'build a bomb',
]

export function blockedLocalTask(text: string): string | null {
  const lower = text.toLowerCase()
  if (BLOCKED.some((word) => lower.includes(word))) {
    return 'This local prototype will not draft or relay offensive hacking, exploitation, unauthorized-access, or other blocked tasks. Ask for a defensive review, a code explanation, or a sample-data summary instead.'
  }
  return null
}

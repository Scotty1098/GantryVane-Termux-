export const CAMERA_NOTE = 'Defensive camera planning only. A static browser app cannot connect directly to raw RTSP or ONVIF IP cameras, or to third-party cloud camera APIs, without a local secure gateway or bridge such as a WebRTC or HLS relay over HTTPS plus a VPN, or an authenticated backend connector.'

export const CAMERA_PROTOCOLS = [
  'Local Webcam',
  'RTSP via Secure Gateway',
  'ONVIF via Local Bridge',
  'WebRTC Relay',
  'Cloud OAuth (Future)',
] as const

export type CameraProtocol = (typeof CAMERA_PROTOCOLS)[number]

export type CameraPlan = {
  id: string
  label: string
  zone: string
  protocol: CameraProtocol
  note: string
}

export const DEMO_CAMERAS = [
  { id: 'entry', name: 'Front Entry (Demo)', status: 'Online (Demo)' },
  { id: 'garage', name: 'Garage / EV Bay (Demo)', status: 'Armed (Demo)' },
  { id: 'perimeter', name: 'Perimeter (Demo)', status: 'Online (Demo)' },
  { id: 'workshop', name: 'Workshop (Demo)', status: 'Armed (Demo)' },
] as const

export const HARDENING_ITEMS = [
  'Use unique camera passwords and MFA on the account that manages them',
  'Place cameras on an isolated IoT VLAN or guest network',
  'Use a VPN such as WireGuard or Tailscale instead of port-forwarding ports 554, 80, or 443',
  'Install firmware updates from the camera maker',
  'Prefer local storage or encrypted cloud storage you control',
  'Post audio or privacy signage where local rules require it',
]

export function cameraSecretProblem(text: string): string {
  const value = text.trim()
  if (!value) return ''
  if (/:\/\/[^/\s]+:[^/\s]+@/.test(value) || /\buser:pass@/i.test(value) || /\brtsp:\/\/\S*@/i.test(value)) {
    return 'Do not save camera addresses that include a username or password.'
  }
  if (/(?:password|passwd|pwd|token|api[_-]?key|secret)\s*[:=]/i.test(value)) {
    return 'Do not save passwords, tokens, or API keys in camera notes.'
  }
  if (/\b(?:\d{1,3}\.){3}\d{1,3}\b/.test(value) && /:\d{2,5}\b/.test(value)) {
    return 'Do not save private LAN addresses or forwarded ports in camera notes.'
  }
  return ''
}

export function cameraPlanProblem(plan: { label: string; zone: string; protocol: string; note: string }): string {
  if (!plan.label.trim() || plan.label.trim().length > 40) return 'Enter a camera label of 1 to 40 characters.'
  if (!plan.zone.trim() || plan.zone.trim().length > 40) return 'Enter a zone or room of 1 to 40 characters.'
  if (!(CAMERA_PROTOCOLS as readonly string[]).includes(plan.protocol)) return 'Choose a supported protocol type.'
  if (plan.note.length > 160) return 'Status notes must be 160 characters or fewer.'
  return cameraSecretProblem(`${plan.label} ${plan.zone} ${plan.note}`)
}

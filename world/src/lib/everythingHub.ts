import { TAB_REGISTRY, searchTabs, type TabEntry } from './tabRegistry'

export const EVERYTHING_NOTE = 'Conceptual Educational Simulations — one directory and one sandbox, not a pile of duplicate tabs.'

export type EverythingGroup = 'Science & Cosmos' | 'Space & Flight' | 'Energy & Engineering' | 'Coding & Automation' | 'World & Society' | 'Security & Comms' | 'Study & Reference'
export type StatusBadge = 'Live Sim' | 'Calculator' | 'Builder' | 'Study Guide' | 'Local Prototype'
export type SimMode = 'wind' | 'weather' | 'waves' | 'airflow' | 'ecosystem' | 'circuit' | 'gas' | 'plates' | 'sir'

export const EVERYTHING_GROUPS: EverythingGroup[] = ['Science & Cosmos', 'Space & Flight', 'Energy & Engineering', 'Coding & Automation', 'World & Society', 'Security & Comms', 'Study & Reference']

export const SIM_MODES: { id: SimMode; label: string; keywords: string[]; sliders: [string, string, string] }[] = [
  { id: 'wind', label: 'Wind & Clean Grid Balance', keywords: ['wind', 'grid', 'storage'], sliders: ['Wind speed', 'Solar share', 'Load'] },
  { id: 'weather', label: 'Weather & Water Cycle', keywords: ['weather', 'water', 'rain'], sliders: ['Heat', 'Moisture', 'Wind'] },
  { id: 'waves', label: 'Waves, Sound & Light', keywords: ['waves', 'sound', 'light'], sliders: ['Frequency', 'Amplitude', 'Speed'] },
  { id: 'airflow', label: 'Airflow / Simple Drag', keywords: ['airflow', 'drag', 'fluid'], sliders: ['Speed', 'Size', 'Shape'] },
  { id: 'ecosystem', label: 'Ecosystem Balance', keywords: ['ecosystem', 'predator', 'prey'], sliders: ['Prey growth', 'Predation', 'Predator loss'] },
  { id: 'circuit', label: 'Simple Circuit', keywords: ['circuit', 'voltage', 'ohm'], sliders: ['Voltage', 'Resistance', ''] },
  { id: 'gas', label: 'Ideal Gas Box', keywords: ['gas', 'pressure', 'temperature'], sliders: ['Temperature', 'Volume', 'Particles'] },
  { id: 'plates', label: 'Earth Plates & Quakes', keywords: ['tectonic', 'quake', 'plates'], sliders: ['Stress', 'Friction', 'Depth'] },
  { id: 'sir', label: 'Abstract Spread Curve', keywords: ['sir', 'spread', 'curve'], sliders: ['Contact', 'Recovery', 'Start share'] },
]

const GROUP_BY_ID: Record<string, EverythingGroup> = {
  dimensions: 'Science & Cosmos',
  'cosmic-origins': 'Science & Cosmos',
  'origins-of-life': 'Science & Cosmos',
  'time-travel': 'Science & Cosmos',
  measurements: 'Science & Cosmos',
  math: 'Science & Cosmos',
  space: 'Space & Flight',
  rockets: 'Space & Flight',
  satellites: 'Space & Flight',
  'space-gps': 'Space & Flight',
  spacecraft: 'Space & Flight',
  'hover-vehicles': 'Space & Flight',
  terraforming: 'Space & Flight',
  'life-support': 'Space & Flight',
  'solar-power': 'Energy & Engineering',
  'battery-lab': 'Energy & Engineering',
  hub: 'Energy & Engineering',
  construction: 'Energy & Engineering',
  sim: 'Energy & Engineering',
  lab: 'Coding & Automation',
  'watch-ai-code': 'Coding & Automation',
  'language-lab': 'Coding & Automation',
  'machine-code': 'Coding & Automation',
  world: 'World & Society',
  'village-gov': 'World & Society',
  business: 'World & Society',
  security: 'Security & Comms',
  messages: 'Security & Comms',
  connections: 'Security & Comms',
  brokerage: 'Security & Comms',
  finance: 'Security & Comms',
  devices: 'Security & Comms',
  knowledge: 'Study & Reference',
  learn: 'Study & Reference',
  study: 'Study & Reference',
  library: 'Study & Reference',
  notes: 'Study & Reference',
  'tab-library': 'Study & Reference',
  everything: 'Study & Reference',
  home: 'Study & Reference',
  projects: 'World & Society',
  reports: 'Study & Reference',
  files: 'Study & Reference',
  legal: 'World & Society',
  account: 'Security & Comms',
}

export function groupFor(tab: TabEntry): EverythingGroup {
  return GROUP_BY_ID[tab.id] ?? (tab.category === 'STEM & Space' ? 'Science & Cosmos' : tab.category === 'Build & Code' ? 'Coding & Automation' : tab.category === 'World & Civic' ? 'World & Society' : tab.category === 'Connections & Security' ? 'Security & Comms' : tab.category === 'Learning & Study' ? 'Study & Reference' : 'Study & Reference')
}

export function statusFor(tab: TabEntry): StatusBadge {
  if (['sim', 'dimensions', 'hover-vehicles', 'spacecraft', 'life-support', 'solar-power', 'everything', 'rockets', 'satellites', 'space-gps', 'terraforming', 'cosmic-origins', 'time-travel', 'world'].includes(tab.id)) return 'Live Sim'
  if (['math', 'measurements', 'construction', 'battery-lab', 'hub', 'finance'].includes(tab.id)) return 'Calculator'
  if (['lab', 'language-lab', 'machine-code', 'spacecraft'].includes(tab.id)) return 'Builder'
  if (['knowledge', 'study', 'learn', 'library', 'origins-of-life'].includes(tab.id)) return 'Study Guide'
  return 'Local Prototype'
}

export function directoryRows(query: string, group: EverythingGroup | 'All') {
  const hits = searchTabs(query, 'All').map((item) => item.tab)
  return hits.filter((tab) => group === 'All' || groupFor(tab) === group).map((tab) => ({
    tab,
    group: groupFor(tab),
    status: statusFor(tab),
  }))
}

export function findSim(query: string) {
  const needle = query.trim().toLowerCase()
  if (!needle) return undefined
  return SIM_MODES.find((mode) => mode.label.toLowerCase().includes(needle) || mode.keywords.some((word) => word.includes(needle) || needle.includes(word)))
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export type SimState = {
  t: number
  a: number
  b: number
  c: number
  hud: string
}

export function freshSim(mode: SimMode): SimState {
  if (mode === 'ecosystem') return { t: 0, a: 40, b: 12, c: 0, hud: 'Prey 40 · Predators 12' }
  if (mode === 'sir') return { t: 0, a: 0.98, b: 0.02, c: 0, hud: 'S 0.98 · I 0.02 · R 0.00' }
  if (mode === 'gas') return { t: 0, a: 101, b: 0, c: 0, hud: 'Pressure sketch' }
  if (mode === 'circuit') return { t: 0, a: 12, b: 6, c: 2, hud: 'V = I·R' }
  return { t: 0, a: 0, b: 0, c: 0, hud: 'Ready' }
}

export function stepSim(mode: SimMode, state: SimState, sliders: [number, number, number], dtRaw: number): SimState {
  const dt = clamp(dtRaw, 0.001, 0.05)
  const s0 = clamp(sliders[0], 0, 100)
  const s1 = clamp(sliders[1], 0, 100)
  const s2 = clamp(sliders[2], 0, 100)
  const next = { ...state, t: state.t + dt }
  if (mode === 'wind') {
    const wind = (s0 / 100) * 12
    const solar = (s1 / 100) * 8
    const load = 2 + (s2 / 100) * 10
    const supply = wind * 0.4 + solar
    next.a = supply
    next.b = load
    next.c = clamp(state.c + (supply - load) * dt * 0.4, 0, 20)
    next.hud = `Supply ${supply.toFixed(1)} · Load ${load.toFixed(1)} · Storage ${next.c.toFixed(1)}`
  } else if (mode === 'weather') {
    next.a = clamp(state.a + (s0 / 100) * dt * 0.4 - (s1 / 200) * dt, 0, 1)
    next.b = clamp(state.b + next.a * dt * 0.3 - (s2 / 100) * dt * 0.2, 0, 1)
    next.c = clamp(state.c + next.b * dt * 0.25, 0, 1)
    next.hud = `Vapor ${next.a.toFixed(2)} · Cloud ${next.b.toFixed(2)} · Runoff ${next.c.toFixed(2)}`
  } else if (mode === 'waves') {
    const freq = 0.4 + (s0 / 100) * 4
    const amp = 8 + (s1 / 100) * 40
    next.a = freq
    next.b = amp
    next.c = 20 + (s2 / 100) * 80
    next.hud = `f ${freq.toFixed(2)} · A ${amp.toFixed(0)} · λ ${(next.c / freq).toFixed(1)}`
  } else if (mode === 'airflow') {
    next.a = 1 + (s0 / 100) * 8
    next.b = 8 + (s1 / 100) * 28
    next.c = s2
    next.hud = `Speed ${next.a.toFixed(1)} · Drag cue ${(0.5 * next.a * next.a * next.b / 40).toFixed(1)}`
  } else if (mode === 'ecosystem') {
    const prey = Math.max(0.1, state.a)
    const pred = Math.max(0.1, state.b)
    const growth = 0.4 + (s0 / 100) * 0.8
    const eat = 0.01 + (s1 / 100) * 0.04
    const loss = 0.2 + (s2 / 100) * 0.6
    next.a = clamp(prey + (growth * prey - eat * prey * pred) * dt, 0.1, 200)
    next.b = clamp(pred + (eat * 0.4 * prey * pred - loss * pred) * dt, 0.1, 120)
    next.hud = `Prey ${next.a.toFixed(1)} · Predators ${next.b.toFixed(1)}`
  } else if (mode === 'circuit') {
    const voltage = 1 + (s0 / 100) * 24
    const resistance = 0.5 + (s1 / 100) * 20
    const current = resistance > 0 ? voltage / resistance : 0
    next.a = voltage
    next.b = resistance
    next.c = current
    next.hud = `V ${voltage.toFixed(1)} · R ${resistance.toFixed(1)} · I ${current.toFixed(2)} · P ${(voltage * current).toFixed(1)}`
  } else if (mode === 'gas') {
    const temp = 200 + (s0 / 100) * 400
    const volume = 0.4 + (s1 / 100) * 1.6
    const particles = 10 + Math.round((s2 / 100) * 40)
    const pressure = volume > 0 ? (particles * 8.314 * temp) / (volume * 1000) : 0
    next.a = Number.isFinite(pressure) ? pressure : 0
    next.b = particles
    next.c = temp
    next.hud = `P ${next.a.toFixed(1)} · n ${particles} · T ${temp.toFixed(0)} · V ${volume.toFixed(2)}`
  } else if (mode === 'plates') {
    next.a = clamp(state.a + (s0 / 100) * dt * 8 - (state.a > 40 + s1 / 3 ? 30 : 0), 0, 100)
    next.b = state.a > 40 + s1 / 3 ? 1 : 0
    next.c = 5 + (s2 / 100) * 40
    next.hud = next.b ? `Release · depth ${next.c.toFixed(0)} km` : `Stress ${next.a.toFixed(0)}`
  } else {
    const contact = 0.2 + (s0 / 100) * 0.8
    const recovery = 0.05 + (s1 / 100) * 0.4
    let susceptible = state.t === 0 ? 1 - (0.01 + s2 / 500) : state.a
    let infected = state.t === 0 ? 0.01 + s2 / 500 : state.b
    let recovered = state.t === 0 ? 0 : state.c
    const dS = -contact * susceptible * infected
    const dI = contact * susceptible * infected - recovery * infected
    const dR = recovery * infected
    susceptible = clamp(susceptible + dS * dt, 0, 1)
    infected = clamp(infected + dI * dt, 0, 1)
    recovered = clamp(recovered + dR * dt, 0, 1)
    next.a = susceptible
    next.b = infected
    next.c = recovered
    next.hud = `S ${susceptible.toFixed(2)} · I ${infected.toFixed(2)} · R ${recovered.toFixed(2)} · educational math, not medical advice`
  }
  if (![next.a, next.b, next.c, next.t].every(Number.isFinite)) return freshSim(mode)
  return next
}

export function everythingCount(): number {
  return TAB_REGISTRY.length
}

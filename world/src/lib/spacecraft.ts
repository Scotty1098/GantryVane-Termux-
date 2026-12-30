import { G0, tsiolkovsky, twr } from './rockets'

export const SPACECRAFT_NOTE = 'Conceptual Spacecraft Design & Simulation — Not Certified Aerospace Engineering'

export const SPACECRAFT_SAFETY = 'Civilian educational designer only. No weapons, no targeting guidance, no controlled hardware blueprints, and no propellant mixing or synthesis recipes.'

export type CraftSlot = 'command' | 'power' | 'thermal' | 'avionics' | 'propulsion' | 'landing'
export type TestScenario = 'orbit' | 'docking' | 'reentry' | 'cruise'

export type CraftModule = {
  id: string
  slot: CraftSlot
  name: string
  dryKg: number
  propKg: number
  powerGenW: number
  powerLoadW: number
  isp: number
  thrustN: number
  shield: number
  thermal: number
  docking: boolean
  heatShield: boolean
  parachute: boolean
  legs: boolean
  solar: boolean
  rtg: boolean
}

export type CraftBuild = Record<CraftSlot, string>

export type CraftBudget = {
  dryKg: number
  propKg: number
  wetKg: number
  massRatio: number
  deltaV: number
  twrEarth: number
  twrMoon: number
  twrMars: number
  powerGenW: number
  powerLoadW: number
  powerDeficit: boolean
  shield: number
  thermal: number
  reach: string
  isp: number
  thrustN: number
  docking: boolean
  heatShield: boolean
  parachute: boolean
}

export type SavedCraft = { id: string; name: string; build: CraftBuild }

export const CRAFT_SLOTS: { id: CraftSlot; label: string }[] = [
  { id: 'command', label: 'Command / Payload' },
  { id: 'power', label: 'Power' },
  { id: 'thermal', label: 'Thermal / Shielding' },
  { id: 'avionics', label: 'Avionics & Comms' },
  { id: 'propulsion', label: 'Propulsion' },
  { id: 'landing', label: 'Landing / Docking' },
]

export const CRAFT_MODULES: CraftModule[] = [
  { id: 'capsule', slot: 'command', name: 'Crewed Capsule', dryKg: 4200, propKg: 0, powerGenW: 0, powerLoadW: 1800, isp: 0, thrustN: 0, shield: 2, thermal: 2, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'probe', slot: 'command', name: 'Deep-Space Science Probe', dryKg: 680, propKg: 0, powerGenW: 0, powerLoadW: 420, isp: 0, thrustN: 0, shield: 1, thermal: 1, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'cargo', slot: 'command', name: 'Cargo Module', dryKg: 3100, propKg: 0, powerGenW: 0, powerLoadW: 600, isp: 0, thrustN: 0, shield: 1, thermal: 1, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'habitat', slot: 'command', name: 'Habitat Ring Concept', dryKg: 8600, propKg: 0, powerGenW: 0, powerLoadW: 3200, isp: 0, thrustN: 0, shield: 2, thermal: 2, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'solar', slot: 'power', name: 'Solar Arrays', dryKg: 180, propKg: 0, powerGenW: 4200, powerLoadW: 40, isp: 0, thrustN: 0, shield: 0, thermal: 0, docking: false, heatShield: false, parachute: false, legs: false, solar: true, rtg: false },
  { id: 'wings', slot: 'power', name: 'High-Efficiency Deployable Wings', dryKg: 260, propKg: 0, powerGenW: 6800, powerLoadW: 60, isp: 0, thrustN: 0, shield: 0, thermal: 0, docking: false, heatShield: false, parachute: false, legs: false, solar: true, rtg: false },
  { id: 'fuelcell', slot: 'power', name: 'Fuel Cell Concept', dryKg: 340, propKg: 0, powerGenW: 2500, powerLoadW: 80, isp: 0, thrustN: 0, shield: 0, thermal: 1, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'rtg', slot: 'power', name: 'RTG Concept', dryKg: 56, propKg: 0, powerGenW: 110, powerLoadW: 5, isp: 0, thrustN: 0, shield: 1, thermal: 1, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: true },
  { id: 'heatshield', slot: 'thermal', name: 'Heat Shield', dryKg: 420, propKg: 0, powerGenW: 0, powerLoadW: 0, isp: 0, thrustN: 0, shield: 1, thermal: 5, docking: false, heatShield: true, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'radiator', slot: 'thermal', name: 'Radiator Panels', dryKg: 150, propKg: 0, powerGenW: 0, powerLoadW: 30, isp: 0, thrustN: 0, shield: 0, thermal: 3, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'whipple', slot: 'thermal', name: 'Whipple Micrometeoroid Shield', dryKg: 210, propKg: 0, powerGenW: 0, powerLoadW: 0, isp: 0, thrustN: 0, shield: 4, thermal: 1, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'shelter', slot: 'thermal', name: 'Radiation Shelter Concept', dryKg: 900, propKg: 0, powerGenW: 0, powerLoadW: 40, isp: 0, thrustN: 0, shield: 5, thermal: 2, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'tracker', slot: 'avionics', name: 'Star Tracker & Reaction Wheels', dryKg: 48, propKg: 0, powerGenW: 0, powerLoadW: 90, isp: 0, thrustN: 0, shield: 0, thermal: 0, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'dish', slot: 'avionics', name: 'High-Gain Dish', dryKg: 36, propKg: 0, powerGenW: 0, powerLoadW: 70, isp: 0, thrustN: 0, shield: 0, thermal: 0, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'laser', slot: 'avionics', name: 'Optical Laser Comms Concept', dryKg: 28, propKg: 0, powerGenW: 0, powerLoadW: 120, isp: 0, thrustN: 0, shield: 0, thermal: 1, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'autonomy', slot: 'avionics', name: 'Autonomous Guidance', dryKg: 22, propKg: 0, powerGenW: 0, powerLoadW: 55, isp: 0, thrustN: 0, shield: 0, thermal: 0, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'chemical', slot: 'propulsion', name: 'Generic Chemical Stage', dryKg: 900, propKg: 6400, powerGenW: 0, powerLoadW: 40, isp: 320, thrustN: 45000, shield: 0, thermal: 1, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'mono', slot: 'propulsion', name: 'Generic Monopropellant Thrusters', dryKg: 80, propKg: 220, powerGenW: 0, powerLoadW: 25, isp: 220, thrustN: 400, shield: 0, thermal: 0, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'ion', slot: 'propulsion', name: 'Ion / Hall-Effect Electric Drive', dryKg: 120, propKg: 180, powerGenW: 0, powerLoadW: 2300, isp: 2800, thrustN: 0.25, shield: 0, thermal: 1, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'dock', slot: 'landing', name: 'Docking Adapter', dryKg: 140, propKg: 0, powerGenW: 0, powerLoadW: 20, isp: 0, thrustN: 0, shield: 0, thermal: 0, docking: true, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
  { id: 'legs', slot: 'landing', name: 'Landing Legs', dryKg: 260, propKg: 0, powerGenW: 0, powerLoadW: 10, isp: 0, thrustN: 0, shield: 0, thermal: 0, docking: false, heatShield: false, parachute: false, legs: true, solar: false, rtg: false },
  { id: 'chute', slot: 'landing', name: 'Parachute Pack', dryKg: 190, propKg: 0, powerGenW: 0, powerLoadW: 5, isp: 0, thrustN: 0, shield: 0, thermal: 1, docking: false, heatShield: false, parachute: true, legs: false, solar: false, rtg: false },
  { id: 'orbital', slot: 'landing', name: 'Orbital Only', dryKg: 20, propKg: 0, powerGenW: 0, powerLoadW: 0, isp: 0, thrustN: 0, shield: 0, thermal: 0, docking: false, heatShield: false, parachute: false, legs: false, solar: false, rtg: false },
]

export const CRAFT_PRESETS: { id: string; name: string; build: CraftBuild }[] = [
  { id: 'leo', name: 'LEO Crew Capsule', build: { command: 'capsule', power: 'solar', thermal: 'heatshield', avionics: 'tracker', propulsion: 'mono', landing: 'chute' } },
  { id: 'lunar', name: 'Lunar Lander Concept', build: { command: 'capsule', power: 'fuelcell', thermal: 'radiator', avionics: 'autonomy', propulsion: 'chemical', landing: 'legs' } },
  { id: 'mars', name: 'Mars Cargo Ship', build: { command: 'cargo', power: 'wings', thermal: 'shelter', avionics: 'dish', propulsion: 'chemical', landing: 'legs' } },
  { id: 'ion', name: 'Deep-Space Ion Probe', build: { command: 'probe', power: 'wings', thermal: 'radiator', avionics: 'laser', propulsion: 'ion', landing: 'orbital' } },
  { id: 'station', name: 'Orbital Research Module', build: { command: 'habitat', power: 'solar', thermal: 'whipple', avionics: 'dish', propulsion: 'mono', landing: 'dock' } },
]

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function moduleById(id: string): CraftModule | undefined {
  return CRAFT_MODULES.find((item) => item.id === id)
}

export function modulesFor(slot: CraftSlot): CraftModule[] {
  return CRAFT_MODULES.filter((item) => item.slot === slot)
}

export function defaultBuild(): CraftBuild {
  return { ...CRAFT_PRESETS[0].build }
}

export function sanitizeBuild(input: Partial<CraftBuild> | null | undefined): CraftBuild {
  const base = defaultBuild()
  const next = { ...base }
  for (const slot of CRAFT_SLOTS) {
    const id = input?.[slot.id]
    const found = typeof id === 'string' ? moduleById(id) : undefined
    next[slot.id] = found && found.slot === slot.id ? found.id : base[slot.id]
  }
  return next
}

export function selectedModules(build: CraftBuild): CraftModule[] {
  const safe = sanitizeBuild(build)
  return CRAFT_SLOTS.map((slot) => moduleById(safe[slot.id])).filter((item): item is CraftModule => Boolean(item))
}

function finiteOr(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback
}

export function craftBudget(build: CraftBuild): CraftBudget {
  const parts = selectedModules(build)
  const dryKg = parts.reduce((sum, part) => sum + part.dryKg, 0)
  const propKg = parts.reduce((sum, part) => sum + part.propKg, 0)
  const wetKg = dryKg + propKg
  const massRatio = dryKg > 0 ? wetKg / dryKg : Number.NaN
  const prop = parts.find((part) => part.slot === 'propulsion')
  const isp = prop?.isp ?? 0
  const thrustN = prop?.thrustN ?? 0
  const rocket = tsiolkovsky(isp, wetKg, dryKg)
  const deltaV = 'dv' in rocket ? rocket.dv : 0
  const earth = twr(Math.max(thrustN, 0.001), wetKg, 'earth')
  const moon = twr(Math.max(thrustN, 0.001), wetKg, 'moon')
  const mars = twr(Math.max(thrustN, 0.001), wetKg, 'mars')
  const powerGenW = parts.reduce((sum, part) => sum + part.powerGenW, 0)
  const powerLoadW = parts.reduce((sum, part) => sum + part.powerLoadW, 0)
  const shield = parts.reduce((sum, part) => sum + part.shield, 0)
  const thermal = parts.reduce((sum, part) => sum + part.thermal, 0)
  let reach = 'Suborbital'
  if (deltaV >= 3200) reach = 'Mars Transfer Concept'
  else if (deltaV >= 1800) reach = 'Cislunar'
  else if (deltaV >= 400) reach = 'LEO'
  return {
    dryKg: finiteOr(dryKg),
    propKg: finiteOr(propKg),
    wetKg: finiteOr(wetKg),
    massRatio: finiteOr(massRatio),
    deltaV: finiteOr(deltaV),
    twrEarth: typeof earth === 'number' ? earth : 0,
    twrMoon: typeof moon === 'number' ? moon : 0,
    twrMars: typeof mars === 'number' ? mars : 0,
    powerGenW: finiteOr(powerGenW),
    powerLoadW: finiteOr(powerLoadW),
    powerDeficit: powerLoadW > powerGenW,
    shield: finiteOr(shield),
    thermal: finiteOr(thermal),
    reach,
    isp: finiteOr(isp),
    thrustN: finiteOr(thrustN),
    docking: parts.some((part) => part.docking),
    heatShield: parts.some((part) => part.heatShield),
    parachute: parts.some((part) => part.parachute),
  }
}

export function solarPowerAtAu(baseW: number, au: number, solar: boolean, rtgW: number): number {
  const distance = clamp(au, 0.3, 40)
  const solarW = solar && distance > 0 ? baseW / (distance * distance) : 0
  const total = solarW + Math.max(0, rtgW)
  return Number.isFinite(total) ? total : 0
}

export type FlightState = {
  t: number
  altitudeKm: number
  distance: number
  velocity: number
  deltaVLeft: number
  propPct: number
  powerGenW: number
  powerLoadW: number
  thermal: number
  done: boolean
  debrief: string
}

export function freshFlight(build: CraftBuild, scenario: TestScenario): FlightState {
  const budget = craftBudget(build)
  return {
    t: 0,
    altitudeKm: scenario === 'reentry' ? 120 : scenario === 'cruise' ? 0 : 400,
    distance: scenario === 'docking' ? 120 : scenario === 'cruise' ? 1 : 0,
    velocity: scenario === 'orbit' ? 7.66 : scenario === 'docking' ? 0.4 : scenario === 'reentry' ? 7.8 : 12,
    deltaVLeft: budget.deltaV,
    propPct: 100,
    powerGenW: budget.powerGenW,
    powerLoadW: budget.powerLoadW,
    thermal: 0.1,
    done: false,
    debrief: 'Ready',
  }
}

export function stepFlight(state: FlightState, build: CraftBuild, scenario: TestScenario, dtRaw: number): FlightState {
  if (state.done) return state
  const budget = craftBudget(build)
  const parts = selectedModules(build)
  const dt = clamp(dtRaw, 0.001, 0.05)
  const next = { ...state, t: state.t + dt }
  const burn = Math.min(next.deltaVLeft, (budget.thrustN / Math.max(budget.wetKg, 1)) * dt * (scenario === 'cruise' ? 8 : 18))
  next.deltaVLeft = clamp(next.deltaVLeft - (Number.isFinite(burn) ? burn : 0), 0, budget.deltaV)
  next.propPct = budget.deltaV > 0 ? clamp((next.deltaVLeft / budget.deltaV) * 100, 0, 100) : 0
  if (scenario === 'orbit') {
    next.velocity = clamp(next.velocity + burn * 0.001, 0, 12)
    next.altitudeKm = clamp(400 + (next.velocity - 7.66) * 80 + Math.sin(next.t * 0.7) * 8, 160, 900)
    next.distance = next.t * next.velocity
    next.thermal = 0.15
    if (next.t > 8) {
      next.done = true
      next.debrief = next.deltaVLeft > 50 && budget.deltaV >= 400 ? 'Pass — illustrative transfer arc completed with remaining delta-v.' : 'Warning — delta-v budget is thin for this transfer sketch.'
    }
  } else if (scenario === 'docking') {
    const closing = budget.docking ? 8 : 3
    next.distance = clamp(next.distance - closing * dt * 4, 0, 120)
    next.velocity = clamp(next.distance / 40, 0, 2)
    next.altitudeKm = 400
    next.thermal = 0.12
    if (next.distance <= 0.4 || next.t > 10) {
      next.done = true
      next.debrief = budget.docking ? 'Pass — docking adapter aligned in this proximity sketch.' : 'Warning — no docking adapter is equipped.'
    }
  } else if (scenario === 'reentry') {
    next.altitudeKm = clamp(120 - next.t * 12, 0, 120)
    next.velocity = clamp(7.8 - next.t * 0.4, 0.2, 8)
    const pulse = next.altitudeKm < 80 && next.altitudeKm > 30 ? 0.85 : 0.25
    next.thermal = budget.heatShield ? pulse * 0.45 : pulse
    if (budget.parachute && next.altitudeKm < 12) next.velocity = Math.min(next.velocity, 0.4)
    if (next.altitudeKm <= 0.2 || next.t > 11) {
      next.done = true
      next.debrief = budget.heatShield && budget.parachute ? 'Pass — heat shield and parachute stayed inside this teaching envelope.' : 'Warning — re-entry sketch needs a heat shield and parachute pack.'
    }
  } else {
    next.distance = clamp(1 + next.t * 0.35, 1, 6)
    const solar = parts.some((part) => part.solar)
    const rtg = parts.filter((part) => part.rtg).reduce((sum, part) => sum + part.powerGenW, 0)
    const solarBase = parts.filter((part) => part.solar).reduce((sum, part) => sum + part.powerGenW, 0)
    next.powerGenW = solarPowerAtAu(solarBase, next.distance, solar, rtg) + parts.filter((part) => !part.solar && !part.rtg).reduce((sum, part) => sum + part.powerGenW, 0)
    next.velocity = 12
    next.altitudeKm = 0
    next.thermal = clamp(0.2 + (next.powerLoadW > next.powerGenW ? 0.3 : 0), 0, 1)
    if (next.t > 9) {
      next.done = true
      next.debrief = next.powerGenW >= next.powerLoadW ? 'Pass — power stayed non-negative in this inverse-square cruise sketch.' : 'Warning — solar power fell below load as distance increased.'
    }
  }
  next.powerLoadW = budget.powerLoadW
  if (scenario !== 'cruise') next.powerGenW = budget.powerGenW
  if (![next.altitudeKm, next.velocity, next.deltaVLeft, next.propPct, next.powerGenW, next.thermal].every(Number.isFinite)) return freshFlight(build, scenario)
  return next
}

export function craftProblem(name: string, build: CraftBuild): string {
  const trimmed = name.trim()
  if (trimmed.length < 2 || trimmed.length > 60) return 'Use a craft name of 2 to 60 characters.'
  const safe = sanitizeBuild(build)
  if (CRAFT_SLOTS.some((slot) => !moduleById(safe[slot.id]))) return 'Each slot needs a known civilian module.'
  return ''
}

export function parseCraftImport(raw: string): { ok: true; name: string; build: CraftBuild } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as { format?: string; version?: number; name?: string; build?: Partial<CraftBuild> }
    if (parsed.format !== 'gantryvane-spacecraft' || parsed.version !== 1) return { ok: false, error: 'Use a GantryVane spacecraft JSON file.' }
    const name = typeof parsed.name === 'string' ? parsed.name.trim() : ''
    const build = sanitizeBuild(parsed.build)
    const problem = craftProblem(name, build)
    if (problem) return { ok: false, error: problem }
    return { ok: true, name, build }
  } catch {
    return { ok: false, error: 'That JSON could not be read.' }
  }
}

export function craftSummary(name: string, build: CraftBuild): string {
  const budget = craftBudget(build)
  const parts = selectedModules(build).map((part) => part.name).join(', ')
  return `${name}: ${parts}. Dry ${budget.dryKg.toFixed(0)} kg, propellant ${budget.propKg.toFixed(0)} kg, delta-v ${budget.deltaV.toFixed(0)} m/s, reach ${budget.reach}. ${SPACECRAFT_NOTE}`
}

export function craftMarkdown(name: string, build: CraftBuild): string {
  const budget = craftBudget(build)
  return [
    `# ${name}`,
    '',
    SPACECRAFT_NOTE,
    '',
    SPACECRAFT_SAFETY,
    '',
    ...selectedModules(build).map((part) => `- ${part.slot}: ${part.name}`),
    '',
    `- Dry mass: ${budget.dryKg.toFixed(0)} kg`,
    `- Propellant: ${budget.propKg.toFixed(0)} kg`,
    `- Wet mass: ${budget.wetKg.toFixed(0)} kg`,
    `- Mass ratio: ${budget.massRatio.toFixed(3)}`,
    `- Delta-v: ${budget.deltaV.toFixed(0)} m/s`,
    `- TWR Earth / Moon / Mars: ${budget.twrEarth.toFixed(2)} / ${budget.twrMoon.toFixed(2)} / ${budget.twrMars.toFixed(2)}`,
    `- Power: ${budget.powerGenW.toFixed(0)} W generated, ${budget.powerLoadW.toFixed(0)} W load`,
    `- Mission reach badge: ${budget.reach}`,
    '',
    `Reference gravity used by the shared rocket helper: ${G0} m/s².`,
  ].join('\n')
}

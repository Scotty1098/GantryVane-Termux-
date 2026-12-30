export const ROCKET_NOTE = 'Civilian spaceflight education and a 2D browser simulation only. Vehicles are generic educational concepts in this independent prototype. This is not a flight plan, hardware design, or affiliation with any company or agency.'

export const G0 = 9.80665
export const MU_EARTH = 3.986004418e14
export const R_EARTH = 6_371_000

export type LandingMode = 'expendable' | 'pad' | 'tower'

export type SimConfig = {
  thrustScale: number
  stageMass: number
  fuelFraction: number
  landing: LandingMode
}

export type SimState = {
  t: number
  x: number
  y: number
  vx: number
  vy: number
  mass: number
  fuel: number
  fuel0: number
  dry: number
  thrustN: number
  phase: string
  staged: boolean
  done: boolean
  maxQ: number
  gLoad: number
  twr: number
  boosterX: number
  boosterY: number
  boosterVx: number
  boosterVy: number
  boosterAngle: number
  boosterFuel: number
  upperY: number
  upperVy: number
}

function finite(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, finite(value, min)))
}

export function density(altitudeM: number): number {
  const h = Math.max(0, finite(altitudeM))
  return 1.225 * Math.exp(-h / 8500)
}

export function dynamicPressure(altitudeM: number, speed: number): number {
  const v = finite(speed)
  return 0.5 * density(altitudeM) * v * v
}

export function createMission(config: SimConfig): SimState {
  const stageMass = clamp(config.stageMass, 20_000, 400_000)
  const fuelFraction = clamp(config.fuelFraction, 0.55, 0.92)
  const fuel = stageMass * fuelFraction
  const dry = stageMass - fuel
  const upper = 18_000
  const payload = 4_000
  const mass = stageMass + upper + payload
  const thrustN = mass * G0 * 1.35 * clamp(config.thrustScale, 0.6, 1.4)
  return {
    t: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    mass,
    fuel,
    fuel0: fuel,
    dry,
    thrustN,
    phase: 'Ready',
    staged: false,
    done: false,
    maxQ: 0,
    gLoad: 1,
    twr: thrustN / (mass * G0),
    boosterX: 0,
    boosterY: 0,
    boosterVx: 0,
    boosterVy: 0,
    boosterAngle: 0,
    boosterFuel: fuel * 0.18,
    upperY: 0,
    upperVy: 0,
  }
}

export function stepMission(state: SimState, dtRaw: number, config: SimConfig): SimState {
  if (state.done) return state
  const dt = clamp(dtRaw, 0, 0.05)
  const next = { ...state, t: state.t + dt }
  const rho = density(next.y)
  const speed = Math.hypot(next.vx, next.vy)
  const q = dynamicPressure(next.y, speed)
  next.maxQ = Math.max(next.maxQ, q)

  if (!next.staged) {
    const burning = next.fuel > 0
    const thrust = burning ? next.thrustN : 0
    const drag = 0.5 * rho * speed * speed * 8
    const ax = (next.y > 1200 ? 1.6 : 0) - (speed > 1 ? (drag * next.vx) / (speed * next.mass) : 0)
    const ay = (burning ? thrust / next.mass : 0) - G0 - (speed > 1 ? (drag * next.vy) / (speed * next.mass) : 0)
    next.vx = finite(next.vx + ax * dt)
    next.vy = finite(next.vy + ay * dt)
    next.x = finite(next.x + next.vx * dt)
    next.y = Math.max(0, finite(next.y + next.vy * dt))
    if (burning) {
      const flow = thrust / (280 * G0)
      next.fuel = Math.max(0, next.fuel - flow * dt)
      next.mass = Math.max(next.dry + 22_000, next.mass - flow * dt)
    }
    next.gLoad = Math.abs(ay + G0) / G0
    next.twr = next.mass > 0 ? thrust / (next.mass * G0) : 0
    next.phase = next.t < 0.4 ? 'Liftoff' : q > 18_000 ? 'Max-Q region' : next.y > 40_000 ? 'Ascent' : 'Gravity turn'
    if (next.fuel <= next.fuel0 * 0.12 || next.y > 70_000) {
      next.staged = true
      next.phase = 'Stage separation'
      next.boosterX = next.x
      next.boosterY = next.y
      next.boosterVx = next.vx * 0.35
      next.boosterVy = next.vy * 0.55
      next.upperY = next.y
      next.upperVy = next.vy
      next.mass = 22_000
    }
  } else {
    next.upperVy = finite(next.upperVy + 8 * dt)
    next.upperY = finite(next.upperY + next.upperVy * dt)
    next.y = next.upperY
    next.vy = next.upperVy
    next.vx = finite(next.vx + 2 * dt)
    next.x = finite(next.x + next.vx * dt)
    next.mass = 22_000
    next.twr = 0.9
    next.gLoad = 1.2
    if (config.landing === 'expendable') {
      next.boosterVy = finite(next.boosterVy - G0 * dt)
      next.boosterY = Math.max(0, finite(next.boosterY + next.boosterVy * dt))
      next.boosterX = finite(next.boosterX + next.boosterVx * dt)
      next.phase = next.boosterY <= 0 ? 'Upper stage coast · booster expended' : 'Upper stage burn · booster falling'
      if (next.upperY > 120_000 && next.boosterY <= 0) next.done = true
    } else {
      const targetX = 1800
      next.boosterAngle = clamp(next.boosterAngle + (next.boosterY > 25_000 ? 40 : -50) * dt, -8, 180)
      if (next.boosterY > 25_000) {
        next.phase = 'Booster flip and coast'
        next.boosterVy = finite(next.boosterVy - G0 * dt)
      } else if (next.boosterY > 8_000) {
        next.phase = 'Entry burn'
        next.boosterVy = finite(next.boosterVy - G0 * dt + 14 * dt)
        next.boosterFuel = Math.max(0, next.boosterFuel - 40 * dt)
      } else {
        next.phase = config.landing === 'tower' ? 'Landing burn · tower catch concept' : 'Landing burn · pad landing'
        const desired = next.boosterY > 400 ? -80 : -12
        next.boosterVy = finite(next.boosterVy + (desired - next.boosterVy) * Math.min(1, 1.8 * dt))
        next.boosterFuel = Math.max(0, next.boosterFuel - 55 * dt)
      }
      next.boosterVx = finite(next.boosterVx + (targetX - next.boosterX) * 0.15 * dt - next.boosterVx * 0.4 * dt)
      next.boosterX = finite(next.boosterX + next.boosterVx * dt)
      next.boosterY = finite(next.boosterY + next.boosterVy * dt)
      if (next.boosterY <= 0) {
        next.boosterY = 0
        next.boosterVy = 0
        next.boosterVx = 0
        next.boosterAngle = 0
        next.phase = config.landing === 'tower' ? 'Tower catch concept complete' : 'Pad landing complete'
        if (next.upperY > 90_000) next.done = true
      }
    }
  }

  next.gLoad = clamp(next.gLoad, 0, 12)
  next.twr = clamp(next.twr, 0, 8)
  next.maxQ = clamp(next.maxQ, 0, 1e7)
  return next
}

export function tsiolkovsky(isp: number, m0: number, mf: number): { dv: number } | { error: string } {
  if (![isp, m0, mf].every(Number.isFinite)) return { error: 'Enter finite numbers.' }
  if (isp <= 0 || m0 <= 0 || mf <= 0) return { error: 'Isp and masses must be greater than zero.' }
  if (m0 <= mf) return { error: 'Initial mass must be greater than final mass.' }
  const dv = isp * G0 * Math.log(m0 / mf)
  return Number.isFinite(dv) ? { dv } : { error: 'The delta-v result overflowed.' }
}

export function stackDeltaV(stages: { isp: number; wet: number; dry: number }[], payload: number): { perStage: number[]; total: number; payloadFraction: number } | { error: string } {
  if (!Number.isFinite(payload) || payload <= 0) return { error: 'Payload must be greater than zero.' }
  if (!stages.length || stages.length > 4) return { error: 'Use 1 to 4 stages.' }
  for (const stage of stages) {
    if (![stage.isp, stage.wet, stage.dry].every(Number.isFinite) || stage.isp <= 0 || stage.dry <= 0 || stage.wet <= stage.dry) {
      return { error: 'Each stage needs Isp > 0 and wet mass greater than dry mass.' }
    }
  }
  const perStage: number[] = []
  let remaining = payload + stages.reduce((sum, stage) => sum + stage.wet, 0)
  const start = remaining
  for (const stage of stages) {
    const after = remaining - (stage.wet - stage.dry)
    const result = tsiolkovsky(stage.isp, remaining, after)
    if ('error' in result) return result
    perStage.push(result.dv)
    remaining = after - stage.dry
  }
  const total = perStage.reduce((sum, value) => sum + value, 0)
  return { perStage, total, payloadFraction: payload / start }
}

const GRAVITY = { earth: 9.80665, moon: 1.62, mars: 3.71 } as const

export function twr(thrustN: number, massKg: number, body: keyof typeof GRAVITY): number | string {
  if (!Number.isFinite(thrustN) || !Number.isFinite(massKg) || thrustN <= 0 || massKg <= 0) return 'Thrust and mass must be greater than zero.'
  const value = thrustN / (massKg * GRAVITY[body])
  return Number.isFinite(value) ? value : 'The TWR result overflowed.'
}

export const ORBIT_PRESETS = {
  LEO: 400_000,
  MEO: 20_200_000,
  GEO: 35_786_000,
  Moon: 384_400_000,
  Mars: 225_000_000,
} as const

export function circularOrbit(altitudeM: number): { radius: number; speed: number; period: number } | { error: string } {
  if (!Number.isFinite(altitudeM) || altitudeM < 0) return { error: 'Altitude must be zero or greater.' }
  const radius = R_EARTH + altitudeM
  if (radius <= 0) return { error: 'Orbit radius must be greater than zero.' }
  const speed = Math.sqrt(MU_EARTH / radius)
  const period = 2 * Math.PI * Math.sqrt(radius ** 3 / MU_EARTH)
  if (![speed, period].every(Number.isFinite)) return { error: 'The orbit result overflowed.' }
  return { radius, speed, period }
}

export function hohmann(alt1: number, alt2: number): { dv1: number; dv2: number; total: number } | { error: string } {
  const a = circularOrbit(alt1)
  const b = circularOrbit(alt2)
  if ('error' in a) return a
  if ('error' in b) return b
  if (alt1 === alt2) return { error: 'Choose two different altitudes.' }
  const r1 = a.radius
  const r2 = b.radius
  const at = (r1 + r2) / 2
  const v1 = Math.sqrt(MU_EARTH / r1)
  const v2 = Math.sqrt(MU_EARTH / r2)
  const vp = Math.sqrt(MU_EARTH * (2 / r1 - 1 / at))
  const va = Math.sqrt(MU_EARTH * (2 / r2 - 1 / at))
  const dv1 = Math.abs(vp - v1)
  const dv2 = Math.abs(v2 - va)
  const total = dv1 + dv2
  if (![dv1, dv2, total].every(Number.isFinite)) return { error: 'The transfer result overflowed.' }
  return { dv1, dv2, total }
}

export const ANATOMY = [
  { id: 'fairing', title: 'Fairing / payload bay', body: 'Protects the payload in the atmosphere, then separates after the air is thin. Trade-off: mass versus protection.' },
  { id: 'upper', title: 'Upper stage and vacuum nozzle', body: 'A second stage with a large nozzle works best in near-vacuum. Trade-off: extra staging complexity versus more delta-v.' },
  { id: 'inter', title: 'Interstage', body: 'Joins stages and carries separation hardware. Trade-off: structure mass versus a clean split.' },
  { id: 'fins', title: 'Grid fins', body: 'Steer a returning booster in thicker air. Trade-off: drag and mass versus control authority.' },
  { id: 'tanks', title: 'Propellant tanks', body: 'Hold the vehicle’s propellant. This explorer does not include mixing, synthesis, or chemical recipes.' },
  { id: 'engines', title: 'Engine bay and gimbal', body: 'Engines produce thrust. Gimbaling tilts thrust for steering. Trade-off: control versus mechanical complexity.' },
  { id: 'legs', title: 'Landing legs', body: 'A pad-landing concept uses legs to take the touchdown load. Trade-off: landed mass versus reuse.' },
  { id: 'tps', title: 'Heat shield / TPS concept', body: 'Thermal protection manages reentry heating. Trade-off: mass and inspection versus reuse.' },
]

export const VEHICLES = [
  { name: 'Small-Lift', leo: 'about 1 t class', stages: '2', reuse: 'Usually expendable', dv: 'LEO ~9.4 km/s · GTO higher · TLI/Mars need extra burns' },
  { name: 'Medium-Lift', leo: 'about 10 t class', stages: '2', reuse: 'Optional first-stage reuse', dv: 'LEO ~9.4 km/s · GTO ~12 km/s class · TLI/Mars higher' },
  { name: 'Heavy Reusable', leo: 'about 20–50 t class', stages: '2', reuse: 'Reusable first stage concept', dv: 'Same orbital budget class, with reuse mass trade-offs' },
  { name: 'Super-Heavy Concept', leo: 'about 100 t class', stages: '2', reuse: 'Booster reuse concept', dv: 'LEO budget plus later departure burns for TLI or Mars concepts' },
  { name: 'Generic Two-Stage Reusable Launcher', leo: 'educational medium class', stages: '2', reuse: 'Pad landing or tower catch concept', dv: 'Used by the 2D simulator as a teaching vehicle' },
  { name: 'Heavy Booster Concept', leo: 'educational heavy class', stages: '2', reuse: 'Reusable booster concept', dv: 'Comparison row only; not a flight vehicle' },
]

export const ROCKET_GUIDES = [
  { id: 'staging', category: 'Staging Principles', title: 'Why rockets stage', body: 'Dropping empty structure raises the remaining mass ratio, which raises delta-v. Staging adds separation events and complexity.', question: 'Why do rockets use staging?', answer: 'Staging drops empty mass so the remaining vehicle can gain more delta-v from the same rocket equation.' },
  { id: 'cycles', category: 'Engine Cycles', title: 'Engine cycles at a high level', body: 'Gas-generator, staged combustion, expander, and electric ion cycles differ in how they drive pumps or accelerate propellant. This guide stays at physics and efficiency. It has no fabrication or mixing recipes.', question: 'What is an ion engine at a high level?', answer: 'An ion engine uses electric power to accelerate charged particles, giving high efficiency and low thrust.' },
  { id: 'reuse', category: 'Reusability & Thermal Protection', title: 'Reuse and thermal protection', body: 'A returning booster needs leftover propellant, control surfaces, and thermal protection. Reuse can lower flight cost and adds mass and inspection work.', question: 'What does thermal protection do on a reusable booster?', answer: 'Thermal protection manages heating during high-speed atmospheric return so the booster can be inspected and flown again.' },
  { id: 'landing', category: 'Landing Burns & Aerodynamic Braking', title: 'Landing burns and aero braking', body: 'Air drag slows a returning booster. A landing burn then reduces speed near the pad or a generic tower catch-arm concept. This is a civilian education sketch.', question: 'Why does a booster use a landing burn?', answer: 'Aerodynamic braking slows the booster, and a landing burn reduces the remaining speed for a controlled touchdown or catch concept.' },
  { id: 'orbit', category: 'Orbital Mechanics Basics', title: 'Orbits, period, and Hohmann transfers', body: 'Circular speed falls as radius grows. A Hohmann transfer uses two burns to raise or lower a circular orbit. These are educational estimates.', question: 'What is a Hohmann transfer?', answer: 'A Hohmann transfer is a two-burn path between two circular orbits, using an elliptical coast in between.' },
  { id: 'range', category: 'Range Safety & Weather', title: 'Range safety and weather checks', body: 'Civilian launches review weather, keep people away from the flight corridor, and follow the local range authority. This prototype does not plan a real launch.', question: 'Why do civilian launches check weather?', answer: 'Weather checks look at wind, lightning, and visibility so a civilian launch stays inside safe public-range limits.' },
  { id: 'history', category: 'Launch Milestones History', title: 'Launch milestones as history', body: 'Public history includes early liquid-fuel flights, the first satellites, human orbital flight, and later reusable-booster demonstrations. Names here stay generic and educational.', question: 'What did early satellite launches show?', answer: 'Early satellite launches showed that a staged rocket could reach orbital speed and place a payload around Earth.' },
]

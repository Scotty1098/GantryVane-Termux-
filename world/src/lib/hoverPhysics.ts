import { twr } from './rockets'

export const HOVER_NOTE = 'Educational Hover Vehicles Lab — Conceptual simulation only. Not certified aerospace or structural engineering, and not real flight-controller code.'

export const HOVER_HONESTY = 'Air-cushion hovercraft, electric multirotor / eVTOL, maglev, and wing-in-ground-effect craft are proven technologies. Anti-gravity or reactionless hover is fictional and is not known real physics.'

export const RHO_AIR = 1.225
export const G_HOVER = 9.81

export type HoverVehicleId = 'cushion' | 'evtol' | 'maglev' | 'wig'
export type HoverTerrainId = 'flat' | 'hills' | 'water' | 'steps' | 'guideway'
export type HoverBody = 'earth' | 'moon' | 'mars'

export type SandboxHover = { alt: number; vel: number; integral: number; prev: number }

export type HoverSimState = {
  x: number
  alt: number
  vel: number
  pitch: number
  integral: number
  prev: number
  time: number
  powerKw: number
}

export type HoverSimParams = {
  vehicle: HoverVehicleId
  terrain: HoverTerrainId
  targetHeight: number
  massKg: number
  powerLimit: number
  speed: number
  gust: boolean
  kp: number
  ki: number
  kd: number
  batteryKwh: number
}

export const HOVER_VEHICLES: { id: HoverVehicleId; label: string; badge: string }[] = [
  { id: 'cushion', label: 'Air-Cushion Hovercraft', badge: 'Proven Technologies' },
  { id: 'evtol', label: 'Quad-Rotor eVTOL / Hoverbike', badge: 'Proven Technologies' },
  { id: 'maglev', label: 'Maglev Pod', badge: 'Proven Technologies' },
  { id: 'wig', label: 'Ground-Effect Craft (WIG)', badge: 'Proven Technologies' },
]

export const HOVER_TERRAINS: { id: HoverTerrainId; label: string }[] = [
  { id: 'flat', label: 'Flat Test Track' },
  { id: 'hills', label: 'Gentle Hills' },
  { id: 'water', label: 'Water / Wave Chop' },
  { id: 'steps', label: 'Step Obstacles' },
  { id: 'guideway', label: 'Maglev Guideway' },
]

export const HOVER_MATRIX = [
  { id: 'cushion', name: 'Air-Cushion Hovercraft', badge: 'Proven Technologies', lift: 'Lift fan fills a skirted air cushion.', surface: 'Works over land, water, ice, and mud.', efficiency: 'Efficient near the surface; skirt leakage costs power.', notes: 'Spray, noise, and skirt wear are the main operating limits.', maturity: 'Operational civilian craft' },
  { id: 'evtol', name: 'eVTOL / Multirotor', badge: 'Proven Technologies', lift: 'Rotors accelerate air downward.', surface: 'Needs a clear pad and controlled airspace.', efficiency: 'Hover is power-hungry compared with winged cruise.', notes: 'Rotor noise, battery heat, and one-motor-out margin matter.', maturity: 'Flight-tested; certification is vehicle-specific' },
  { id: 'maglev', name: 'Maglev', badge: 'Proven Technologies', lift: 'Magnetic forces levitate a pod above a guideway.', surface: 'Requires a dedicated guideway.', efficiency: 'Low rolling friction once levitated; infrastructure is the cost.', notes: 'Guideway alignment and power loss must be planned.', maturity: 'Operational on selected routes' },
  { id: 'wig', name: 'Wing-in-Ground-Effect', badge: 'Proven Technologies', lift: 'A wing gains lift close to a surface.', surface: 'Best over relatively calm water or flat ground.', efficiency: 'Can be efficient inside the ground-effect band.', notes: 'Needs forward speed; waves and obstacles shrink the safe gap.', maturity: 'Demonstrated specialty craft' },
  { id: 'scifi', name: 'Sci-Fi Anti-Gravity', badge: 'Fictional / Not Real Physics', lift: 'Stories imagine lift with no air cushion, rotor, magnet, or wing.', surface: 'Fiction ignores real surface and energy limits.', efficiency: 'No measured reactionless drive exists.', notes: 'Not a design option and not known real physics.', maturity: 'Fictional / Not Real Physics' },
]

export const HOVER_CHECKS = [
  'Duct shrouds or prop guards around exposed rotors',
  'Skirt and plenum wear inspection on air-cushion craft',
  'Multi-motor redundancy and a one-motor-out margin',
  'Fail-safe descent if lift or power is lost',
  'Battery thermal monitoring and a conservative power limit',
  'Public airspace and local operating-rule awareness before any real flight',
]

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function finiteOr(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback
}

export function cushionPressurePa(forceN: number, areaM2: number): number {
  if (!Number.isFinite(forceN) || !Number.isFinite(areaM2) || areaM2 <= 0) return Number.NaN
  const pressure = forceN / areaM2
  return Number.isFinite(pressure) ? pressure : Number.NaN
}

export function hoverThrustToWeight(thrustN: number, massKg: number): number {
  if (!Number.isFinite(thrustN) || !Number.isFinite(massKg) || massKg <= 0) return Number.NaN
  const value = thrustN / (massKg * G_HOVER)
  return Number.isFinite(value) ? value : Number.NaN
}

export function diskLoadingPa(thrustN: number, areaM2: number): number {
  return cushionPressurePa(thrustN, areaM2)
}

export function idealHoverPowerW(thrustN: number, diskAreaM2: number, rho = RHO_AIR): number {
  if (![thrustN, diskAreaM2, rho].every(Number.isFinite) || thrustN <= 0 || diskAreaM2 <= 0 || rho <= 0) return Number.NaN
  const power = thrustN ** 1.5 / Math.sqrt(2 * rho * diskAreaM2)
  return Number.isFinite(power) ? power : Number.NaN
}

export function bodyThrustToWeight(thrustN: number, massKg: number, body: HoverBody): number {
  const value = twr(thrustN, massKg, body)
  return typeof value === 'number' ? value : Number.NaN
}

export function batteryRuntimeMin(energyKwh: number, powerKw: number): number {
  if (!Number.isFinite(energyKwh) || !Number.isFinite(powerKw) || energyKwh <= 0 || powerKw <= 0) return Number.NaN
  const minutes = ((energyKwh * 0.9) / powerKw) * 60
  return Number.isFinite(minutes) ? minutes : Number.NaN
}

export function freshSandboxHover(): SandboxHover {
  return { alt: 2, vel: 0, integral: 0, prev: 0 }
}

export function stepSandboxHover(hover: SandboxHover, target: number, kp: number, ki: number, kd: number, dt: number, now: number): SandboxHover {
  const next = { ...hover }
  const safeDt = clamp(dt, 0.001, 0.05)
  const error = finiteOr(target, 8) - next.alt
  next.integral += error * safeDt
  const derivative = (error - next.prev) / Math.max(safeDt, 0.001)
  next.prev = error
  const safeKp = Number.isFinite(kp) ? kp : 0
  const safeKi = Number.isFinite(ki) ? ki : 0
  const safeKd = Number.isFinite(kd) ? kd : 0
  const thrust = safeKp * error + safeKi * next.integral + safeKd * derivative
  const wind = Math.sin(finiteOr(now) / 700) * 0.8
  next.vel += (thrust - 9.8 + wind) * safeDt * 0.35
  next.vel *= 0.995
  next.integral = clamp(next.integral, -40, 40)
  next.vel = clamp(next.vel, -30, 30)
  next.alt = clamp(next.alt + next.vel * safeDt, 0.2, 40)
  if (!Number.isFinite(next.alt) || !Number.isFinite(next.vel) || !Number.isFinite(next.integral)) return freshSandboxHover()
  return next
}

export function terrainHeight(terrain: HoverTerrainId, x: number, time: number): number {
  const safeX = finiteOr(x)
  const safeT = finiteOr(time)
  if (terrain === 'hills') return 0.55 * Math.sin(safeX * 0.18) + 0.22 * Math.sin(safeX * 0.47)
  if (terrain === 'water') return 0.18 * Math.sin(safeX * 0.9 + safeT * 1.6) + 0.08 * Math.sin(safeX * 2.2 + safeT * 2.4)
  if (terrain === 'steps') return Math.floor(((safeX % 18) + 18) % 18 / 6) * 0.35
  if (terrain === 'guideway') return 0.04
  return 0
}

export function freshHoverSim(params: HoverSimParams): HoverSimState {
  const ground = terrainHeight(params.terrain, 0, 0)
  return { x: 0, alt: ground + clamp(params.targetHeight, 0.2, 12), vel: 0, pitch: 0, integral: 0, prev: 0, time: 0, powerKw: 0 }
}

function vehicleCeiling(vehicle: HoverVehicleId): number {
  if (vehicle === 'cushion') return 1.8
  if (vehicle === 'maglev') return 0.18
  if (vehicle === 'wig') return 3.2
  return 12
}

export function stepHoverSim(state: HoverSimState, params: HoverSimParams, dtRaw: number): HoverSimState {
  const dt = clamp(dtRaw, 0.001, 0.05)
  const mass = clamp(params.massKg, 20, 20000)
  const speed = clamp(params.speed, 0, 40)
  const limit = clamp(params.powerLimit, 10, 100) / 100
  const targetHeight = clamp(params.targetHeight, 0.05, vehicleCeiling(params.vehicle))
  const next = { ...state }
  next.time = finiteOr(next.time) + dt
  next.x = finiteOr(next.x) + speed * dt
  const ground = terrainHeight(params.terrain, next.x, next.time)
  const ahead = terrainHeight(params.terrain, next.x + 1.2, next.time)
  const slope = Math.atan2(ahead - ground, 1.2) * (180 / Math.PI)
  const target = ground + targetHeight
  const error = target - next.alt
  next.integral = clamp(next.integral + error * dt, -8, 8)
  const derivative = (error - next.prev) / Math.max(dt, 0.001)
  next.prev = error
  const kp = clamp(params.kp, 0, 6)
  const ki = clamp(params.ki, 0, 2)
  const kd = clamp(params.kd, 0, 4)
  const command = kp * error + ki * next.integral + kd * derivative
  const gust = params.gust ? Math.sin(next.time * 3.1) * 0.55 + Math.sin(next.time * 7.4) * 0.2 : 0
  let authority = limit
  if (params.vehicle === 'maglev' && params.terrain !== 'guideway') authority *= 0.08
  if (params.vehicle === 'wig' && speed < 10) authority *= 0.25
  if (params.vehicle === 'cushion' && params.terrain === 'steps' && targetHeight < 0.45) authority *= 0.7
  const accel = (command * authority * 6) / Math.max(mass / 400, 0.4) - 0.15 + gust
  next.vel = clamp(next.vel + finiteOr(accel) * dt, -8, 8)
  next.vel *= 0.98
  next.alt = clamp(next.alt + next.vel * dt, ground + 0.02, ground + vehicleCeiling(params.vehicle) + 1)
  const pitchTarget = clamp(slope * 0.35 + gust * 4, -18, 18)
  next.pitch = clamp(next.pitch + (pitchTarget - next.pitch) * Math.min(1, dt * 4), -25, 25)
  const hoverW = params.vehicle === 'evtol' ? idealHoverPowerW(mass * G_HOVER, 4.5) : mass * G_HOVER * 0.8
  const baseKw = Number.isFinite(hoverW) ? hoverW / 1000 : mass * 0.02
  const vehicleScale = params.vehicle === 'maglev' ? 0.35 : params.vehicle === 'wig' ? 0.55 : params.vehicle === 'cushion' ? 0.7 : 1
  next.powerKw = clamp(baseKw * vehicleScale * (0.45 + limit * 0.7) + speed * 0.08, 0.2, 800)
  if (![next.x, next.alt, next.vel, next.pitch, next.integral, next.powerKw].every(Number.isFinite)) return freshHoverSim(params)
  return next
}

export function stabilityBadge(state: HoverSimState, params: HoverSimParams): string {
  const ground = terrainHeight(params.terrain, state.x, state.time)
  const target = ground + clamp(params.targetHeight, 0.05, vehicleCeiling(params.vehicle))
  const error = Math.abs(state.alt - target)
  if (params.vehicle === 'maglev' && params.terrain !== 'guideway') return 'Unstable — maglev needs a guideway'
  if (params.vehicle === 'wig' && params.speed < 10) return 'Marginal — WIG needs forward speed'
  if (error < 0.35 && Math.abs(state.vel) < 0.7 && Math.abs(state.pitch) < 10) return 'Stable'
  if (error < 1.1 && Math.abs(state.pitch) < 16) return 'Marginal'
  return 'Unstable'
}

export function hoverSummary(params: HoverSimParams, state: HoverSimState): string {
  const runtime = batteryRuntimeMin(params.batteryKwh, state.powerKw)
  return `${HOVER_VEHICLES.find((item) => item.id === params.vehicle)?.label ?? 'Hover craft'} on ${HOVER_TERRAINS.find((item) => item.id === params.terrain)?.label ?? 'terrain'}. Target height ${clamp(params.targetHeight, 0.05, 12).toFixed(2)} m, mass ${clamp(params.massKg, 20, 20000).toFixed(0)} kg, altitude ${finiteOr(state.alt).toFixed(2)} m, power ${finiteOr(state.powerKw).toFixed(1)} kW, runtime ${Number.isFinite(runtime) ? runtime.toFixed(0) : 'n/a'} min. ${HOVER_NOTE}`
}

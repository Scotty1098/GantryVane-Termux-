export const LIFE_NOTE = 'Conceptual Life Support Simulation — Not Certified Aerospace or Medical Hardware'

export const LIFE_SAFETY = 'Educational closed-loop sketch only. No medical or clinical claims, and no hazardous hardware or chemical recipes.'

export type HabitatId = 'station' | 'lunar' | 'mars' | 'ship' | 'biodome'
export type FaultId = 'nominal' | 'scrubber' | 'filter' | 'eclipse' | 'leak'
export type LifeBadge = 'Nominal' | 'Caution' | 'Critical'

export type LifeParams = {
  habitat: HabitatId
  crew: number
  volumeM3: number
  o2Capacity: number
  scrubberEff: number
  waterRecovery: number
  cropM2: number
  powerKw: number
  fault: FaultId
}

export type LifeState = {
  timeH: number
  o2Pct: number
  co2Ppm: number
  pressureKpa: number
  tempC: number
  humidity: number
  waterDays: number
  foodDays: number
  powerBalanceKw: number
}

export const HABITATS: { id: HabitatId; label: string; volumeM3: number; crew: number; powerKw: number; cropM2: number }[] = [
  { id: 'station', label: 'Orbital Station', volumeM3: 180, crew: 4, powerKw: 18, cropM2: 6 },
  { id: 'lunar', label: 'Lunar Base', volumeM3: 260, crew: 6, powerKw: 24, cropM2: 18 },
  { id: 'mars', label: 'Mars Dome', volumeM3: 420, crew: 8, powerKw: 30, cropM2: 40 },
  { id: 'ship', label: 'Deep-Space Ship', volumeM3: 140, crew: 3, powerKw: 12, cropM2: 4 },
  { id: 'biodome', label: 'Custom Bio-Dome', volumeM3: 600, crew: 10, powerKw: 36, cropM2: 80 },
]

export const FAULTS: { id: FaultId; label: string }[] = [
  { id: 'nominal', label: 'Nominal' },
  { id: 'scrubber', label: 'CO₂ Scrubber Trip' },
  { id: 'filter', label: 'Water Filter Clog' },
  { id: 'eclipse', label: 'Eclipse / Low Power' },
  { id: 'leak', label: 'Simulated Slow Leak' },
]

export const LIFE_CARDS = [
  { title: 'Electrolysis / Sabatier concept', body: 'Electrolysis can split water into oxygen and hydrogen. A Sabatier loop can combine recovered hydrogen with carbon dioxide to make water and methane. This card is a concept sketch, not a hardware recipe.' },
  { title: 'CO₂ scrubbing', body: 'Scrubbers remove carbon dioxide from cabin air. Efficiency and spare capacity matter because crew output continues even when a unit trips.' },
  { title: 'Water distillation and filtration', body: 'Recovery loops reclaim humidity condensate and wastewater through filtration and distillation. A clog lowers recovered water and shortens reserve days.' },
  { title: 'Trace-contaminant monitoring', body: 'Habitats watch for trace gases from materials, experiments, and people. Monitoring is a safety practice, not a medical diagnosis.' },
  { title: 'Hydroponics and algae bioreactors', body: 'Crops and algae can take up some carbon dioxide and add oxygen and food. They need light, water, nutrients, and power, and they do not replace engineered backup loops.' },
  { title: 'Fail-safe and safe-haven redundancy', body: 'Spare scrubbers, stored oxygen, water tanks, and a safe-haven volume give time to repair a fault. One loop should not be the only path.' },
  { title: 'Earth biosphere comparison', body: 'Earth’s air, water, and food cycles are planetary and open to sunlight and geology. A habitat loop is smaller, engineered, and dependent on power, spares, and monitoring.' },
]

export const CREW_AVERAGES = {
  o2Kg: 0.84,
  co2Kg: 1.0,
  waterKg: 3.6,
  foodKg: 1.8,
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function habitatById(id: string) {
  return HABITATS.find((item) => item.id === id) ?? HABITATS[0]
}

export function defaultLifeParams(habitat: HabitatId = 'station'): LifeParams {
  const preset = habitatById(habitat)
  return {
    habitat: preset.id,
    crew: preset.crew,
    volumeM3: preset.volumeM3,
    o2Capacity: 1.2,
    scrubberEff: 92,
    waterRecovery: 85,
    cropM2: preset.cropM2,
    powerKw: preset.powerKw,
    fault: 'nominal',
  }
}

export function sanitizeLifeParams(input: Partial<LifeParams> | null | undefined): LifeParams {
  const base = defaultLifeParams(HABITATS.some((item) => item.id === input?.habitat) ? input!.habitat! : 'station')
  const fault = FAULTS.some((item) => item.id === input?.fault) ? input!.fault! : 'nominal'
  return {
    habitat: base.habitat,
    crew: Math.round(clamp(Number(input?.crew ?? base.crew), 1, 24)),
    volumeM3: clamp(Number(input?.volumeM3 ?? base.volumeM3), 20, 4000),
    o2Capacity: clamp(Number(input?.o2Capacity ?? base.o2Capacity), 0.1, 4),
    scrubberEff: clamp(Number(input?.scrubberEff ?? base.scrubberEff), 0, 100),
    waterRecovery: clamp(Number(input?.waterRecovery ?? base.waterRecovery), 0, 98),
    cropM2: clamp(Number(input?.cropM2 ?? base.cropM2), 0, 400),
    powerKw: clamp(Number(input?.powerKw ?? base.powerKw), 0, 200),
    fault,
  }
}

export function freshLifeState(): LifeState {
  return { timeH: 0, o2Pct: 20.9, co2Ppm: 800, pressureKpa: 101.3, tempC: 22, humidity: 45, waterDays: 30, foodDays: 45, powerBalanceKw: 4 }
}

export function stepLife(state: LifeState, params: LifeParams, dtHoursRaw: number): LifeState {
  const safe = sanitizeLifeParams(params)
  const dt = clamp(dtHoursRaw, 0.0001, 24)
  const next = { ...state }
  next.timeH = clamp(state.timeH + dt, 0, 1e6)
  const crew = safe.crew
  const volume = Math.max(safe.volumeM3, 1)
  const power = safe.fault === 'eclipse' ? safe.powerKw * 0.25 : safe.powerKw
  const demandKw = 1.2 + crew * 0.55 + safe.cropM2 * 0.04
  next.powerBalanceKw = power - demandKw
  const powerFactor = next.powerBalanceKw >= 0 ? 1 : clamp(power / Math.max(demandKw, 0.1), 0.15, 1)
  const cropHelp = clamp(safe.cropM2 / Math.max(crew * 8, 1), 0, 0.45)
  const o2Make = safe.o2Capacity * crew * powerFactor * (1 + cropHelp * 0.3)
  const o2Use = crew
  next.o2Pct = clamp(next.o2Pct + ((o2Make - o2Use) * 0.08 * dt) / Math.max(volume / 180, 0.4), 12, 24)
  const scrub = safe.fault === 'scrubber' ? 0.08 : safe.scrubberEff / 100
  const co2Rise = (crew * 40 * dt) / Math.max(volume / 180, 0.4)
  next.co2Ppm = clamp(next.co2Ppm + co2Rise * (1 - scrub) - scrub * 30 * dt * powerFactor - cropHelp * 8 * dt, 300, 12000)
  const leak = safe.fault === 'leak' ? 0.08 * dt : 0
  next.pressureKpa = clamp(next.pressureKpa - leak + (next.o2Pct - 20.9) * 0.01 * dt, 70, 110)
  next.tempC = clamp(22 + (safe.fault === 'eclipse' ? -1.5 : 0) + (next.powerBalanceKw < 0 ? -0.8 : 0.2) + Math.sin(next.timeH) * 0.3, 10, 36)
  next.humidity = clamp(45 + crew * 0.6 - (safe.fault === 'filter' ? 4 : 0) + cropHelp * 6, 15, 85)
  const recovery = safe.fault === 'filter' ? safe.waterRecovery * 0.35 : safe.waterRecovery
  const waterNet = (recovery / 100) * 0.7 + cropHelp * 0.05 - 0.15
  next.waterDays = clamp(next.waterDays + waterNet * dt / 24 - (safe.fault === 'filter' ? 0.4 * dt / 24 : 0), 0, 400)
  const foodNet = cropHelp * 0.25 - 0.08
  next.foodDays = clamp(next.foodDays + foodNet * dt / 24, 0, 400)
  if (![next.o2Pct, next.co2Ppm, next.pressureKpa, next.tempC, next.humidity, next.waterDays, next.foodDays, next.powerBalanceKw].every(Number.isFinite)) return freshLifeState()
  return next
}

export function lifeBadge(state: LifeState): LifeBadge {
  if (state.o2Pct < 17 || state.co2Ppm > 5000 || state.pressureKpa < 80 || state.waterDays < 2 || state.foodDays < 2 || state.powerBalanceKw < -4) return 'Critical'
  if (state.o2Pct < 19 || state.co2Ppm > 2000 || state.pressureKpa < 90 || state.waterDays < 7 || state.foodDays < 7 || state.powerBalanceKw < 0) return 'Caution'
  return 'Nominal'
}

export function crewDemand(params: LifeParams) {
  const safe = sanitizeLifeParams(params)
  const daily = {
    o2Kg: CREW_AVERAGES.o2Kg * safe.crew,
    co2Kg: CREW_AVERAGES.co2Kg * safe.crew,
    waterKg: CREW_AVERAGES.waterKg * safe.crew,
    foodKg: CREW_AVERAGES.foodKg * safe.crew,
  }
  const cropClosure = clamp(safe.cropM2 / Math.max(safe.crew * 20, 1), 0, 0.4)
  const loopClosure = clamp((safe.waterRecovery / 100) * 0.45 + (safe.scrubberEff / 100) * 0.25 + cropClosure, 0, 0.95)
  const openFraction = 1 - loopClosure
  const resupply = (days: number) => {
    const mass = (daily.o2Kg + daily.waterKg + daily.foodKg) * openFraction * days
    return Number.isFinite(mass) ? mass : Number.NaN
  }
  const backupDays = safe.fault === 'nominal' ? 30 : safe.fault === 'leak' ? 4 : safe.fault === 'filter' ? 6 : safe.fault === 'scrubber' ? 2 : 8
  return { daily, loopClosure, resupply30: resupply(30), resupply90: resupply(90), resupply365: resupply(365), backupDays }
}

export function lifeSummary(params: LifeParams, state: LifeState): string {
  const safe = sanitizeLifeParams(params)
  const demand = crewDemand(safe)
  return `${habitatById(safe.habitat).label}, crew ${safe.crew}. O2 ${state.o2Pct.toFixed(1)}%, CO2 ${state.co2Ppm.toFixed(0)} ppm, badge ${lifeBadge(state)}. Loop closure about ${(demand.loopClosure * 100).toFixed(0)}%. ${LIFE_NOTE}`
}

export function parseLifeImport(raw: string): { ok: true; params: LifeParams } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as { format?: string; version?: number; params?: Partial<LifeParams> }
    if (parsed.format !== 'gantryvane-life-support' || parsed.version !== 1) return { ok: false, error: 'Use a GantryVane life-support JSON file.' }
    return { ok: true, params: sanitizeLifeParams(parsed.params) }
  } catch {
    return { ok: false, error: 'That JSON could not be read.' }
  }
}

export function lifeMarkdown(params: LifeParams, state: LifeState): string {
  const demand = crewDemand(params)
  return [
    '# Life Support Scenario',
    '',
    LIFE_NOTE,
    '',
    LIFE_SAFETY,
    '',
    lifeSummary(params, state),
    '',
    `- Daily O2: ${demand.daily.o2Kg.toFixed(2)} kg`,
    `- Daily CO2: ${demand.daily.co2Kg.toFixed(2)} kg`,
    `- Daily water: ${demand.daily.waterKg.toFixed(2)} kg`,
    `- Daily food: ${demand.daily.foodKg.toFixed(2)} kg`,
    `- 30 / 90 / 365 day resupply sketch: ${demand.resupply30.toFixed(0)} / ${demand.resupply90.toFixed(0)} / ${demand.resupply365.toFixed(0)} kg`,
    '',
    'Daily averages are approximate public textbook figures and are illustrative only.',
  ].join('\n')
}

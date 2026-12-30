export const SOLAR_NOTE = 'Educational conceptual solar and storage simulation — not stamped electrical engineering, not a utility interconnection design, and not a quote or financial advice.'

export const SOLAR_SAFETY = 'High-Voltage DC, Rapid-Shutdown, Permit & Licensed Electrician Safety Reminder: rooftop and battery DC can injure or start a fire. Use listed equipment, rapid shutdown where required, permits, and a licensed electrician. This lab does not provide wiring instructions.'

export type SolarEnvId = 'desert' | 'temperate' | 'coastal' | 'moon' | 'mars' | 'orbit'
export type SeasonId = 'summer' | 'equinox' | 'winter'
export type TrackId = 'fixed' | 'single' | 'dual'

export type SolarParams = {
  env: SolarEnvId
  season: SeasonId
  tracking: TrackId
  hour: number
  arrayKw: number
  tilt: number
  azimuth: number
  efficiency: number
  cover: number
  tempC: number
  loadKw: number
  batteryKwh: number
  outage: boolean
}

export type SolarPoint = {
  irradiance: number
  pvKw: number
  loadKw: number
  soc: number
  gridKw: number
  yieldKwh: number
  selfUse: number
  backupH: number
}

export const SOLAR_ENVS: { id: SolarEnvId; label: string; peak: number; cloud: number; offworld: boolean }[] = [
  { id: 'desert', label: 'High-Desert / Sunny', peak: 1000, cloud: 8, offworld: false },
  { id: 'temperate', label: 'Temperate City', peak: 850, cloud: 28, offworld: false },
  { id: 'coastal', label: 'Cloudy Coastal', peak: 700, cloud: 55, offworld: false },
  { id: 'moon', label: 'Moon Surface', peak: 1361, cloud: 0, offworld: true },
  { id: 'mars', label: 'Mars Surface', peak: 590, cloud: 12, offworld: true },
  { id: 'orbit', label: 'Earth Orbit', peak: 1361, cloud: 0, offworld: true },
]

export const IRRADIANCE_COMPARE = [
  { name: 'Earth top of atmosphere', value: 1361 },
  { name: 'Earth surface peak', value: 1000 },
  { name: 'Mars', value: 590 },
  { name: 'Jupiter', value: 50 },
]

export const SOLAR_CARDS = [
  { title: 'Monocrystalline cells', body: 'Common high-efficiency silicon cells with a uniform dark look. Output still depends on irradiance, temperature, and shading.' },
  { title: 'Polycrystalline cells', body: 'A mature silicon option, often a bit less efficient than modern monocrystalline modules.' },
  { title: 'Thin-film modules', body: 'Lightweight films can suit some roofs and portable uses, usually with lower efficiency and more area.' },
  { title: 'Perovskite research cells', body: 'Laboratory perovskite cells are a research topic. Long-term outdoor durability is still being studied.' },
  { title: 'Space triple-junction cells', body: 'Multi-junction cells are used on spacecraft because they convert a wider part of the spectrum. They are specialized and costly.' },
  { title: 'String, micro, and hybrid inverters', body: 'String inverters serve a series of modules. Microinverters sit at each module. Hybrid inverters also manage a home battery. Choice depends on shade, roof layout, and backup needs.' },
  { title: 'Temperature derating and shading', body: 'Hot modules usually produce less power. Partial shade can cut a string sharply. Keep airflow and avoid predictable shadows where practical.' },
  { title: 'DC safety, arc-fault, and recycling', body: 'DC arcs can persist. Arc-fault protection, rapid shutdown, and end-of-life recycling belong with permitted professional work.' },
]

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function envById(id: string) {
  return SOLAR_ENVS.find((item) => item.id === id) ?? SOLAR_ENVS[0]
}

export function defaultSolarParams(): SolarParams {
  return { env: 'temperate', season: 'equinox', tracking: 'fixed', hour: 12, arrayKw: 6, tilt: 30, azimuth: 180, efficiency: 20, cover: 15, tempC: 25, loadKw: 1.4, batteryKwh: 10, outage: false }
}

export function sanitizeSolar(input: Partial<SolarParams> | null | undefined): SolarParams {
  const base = defaultSolarParams()
  return {
    env: SOLAR_ENVS.some((item) => item.id === input?.env) ? input!.env! : base.env,
    season: input?.season === 'summer' || input?.season === 'winter' || input?.season === 'equinox' ? input.season : base.season,
    tracking: input?.tracking === 'single' || input?.tracking === 'dual' || input?.tracking === 'fixed' ? input.tracking : base.tracking,
    hour: clamp(Number(input?.hour ?? base.hour), 0, 24),
    arrayKw: clamp(Number(input?.arrayKw ?? base.arrayKw), 0.2, 500),
    tilt: clamp(Number(input?.tilt ?? base.tilt), 0, 90),
    azimuth: clamp(Number(input?.azimuth ?? base.azimuth), 0, 360),
    efficiency: clamp(Number(input?.efficiency ?? base.efficiency), 5, 40),
    cover: clamp(Number(input?.cover ?? base.cover), 0, 100),
    tempC: clamp(Number(input?.tempC ?? base.tempC), -80, 70),
    loadKw: clamp(Number(input?.loadKw ?? base.loadKw), 0, 200),
    batteryKwh: clamp(Number(input?.batteryKwh ?? base.batteryKwh), 0, 1000),
    outage: Boolean(input?.outage),
  }
}

function dayLength(season: SeasonId, env: SolarEnvId): number {
  if (env === 'orbit') return 24
  if (env === 'moon') return 14
  const base = season === 'summer' ? 14 : season === 'winter' ? 9 : 12
  return env === 'mars' ? base + 0.6 : base
}

export function irradianceAt(params: SolarParams, hour = params.hour): number {
  const safe = sanitizeSolar({ ...params, hour })
  const env = envById(safe.env)
  const length = dayLength(safe.season, safe.env)
  const sunrise = safe.env === 'orbit' ? 0 : 12 - length / 2
  const sunset = safe.env === 'orbit' ? 24 : 12 + length / 2
  if (safe.env !== 'orbit' && (safe.hour < sunrise || safe.hour > sunset)) return 0
  const phase = safe.env === 'orbit' ? 1 : Math.sin(((safe.hour - sunrise) / Math.max(length, 0.1)) * Math.PI)
  const tiltFactor = safe.tracking === 'dual' ? 1 : safe.tracking === 'single' ? 0.92 : clamp(Math.cos(((safe.tilt - 30) * Math.PI) / 180) * Math.cos(((safe.azimuth - 180) * Math.PI) / 180), 0.35, 1)
  const clear = 1 - clamp((safe.cover + env.cloud) / 140, 0, 0.92)
  const value = env.peak * Math.max(0, phase) * tiltFactor * clear
  return Number.isFinite(value) ? clamp(value, 0, 1500) : 0
}

export function pvOutputKw(params: SolarParams, hour = params.hour): number {
  const safe = sanitizeSolar({ ...params, hour })
  const irradiance = irradianceAt(safe, hour)
  const tempFactor = clamp(1 - Math.max(0, safe.tempC - 25) * 0.004, 0.7, 1.08)
  const value = safe.arrayKw * (irradiance / 1000) * (safe.efficiency / 20) * tempFactor
  return Number.isFinite(value) ? clamp(value, 0, safe.arrayKw * 1.3) : 0
}

export function dayCurve(params: SolarParams): { hour: number; pvKw: number; loadKw: number }[] {
  const safe = sanitizeSolar(params)
  return Array.from({ length: 25 }, (_, hour) => ({ hour, pvKw: pvOutputKw(safe, hour), loadKw: safe.loadKw }))
}

export function solarSnapshot(params: SolarParams, socStart = 55): SolarPoint {
  const safe = sanitizeSolar(params)
  const curve = dayCurve(safe)
  let soc = clamp(socStart, 5, 100)
  let yieldKwh = 0
  let self = 0
  let loadSum = 0
  for (const point of curve) {
    yieldKwh += point.pvKw
    loadSum += point.loadKw
    const surplus = point.pvKw - point.loadKw
    if (surplus >= 0) {
      self += point.loadKw
      if (safe.batteryKwh > 0) soc = clamp(soc + (surplus * 0.92 / safe.batteryKwh) * 100, 5, 100)
    } else {
      const need = -surplus
      const fromBatt = safe.batteryKwh > 0 ? Math.min(need, (soc / 100) * safe.batteryKwh) : 0
      if (safe.batteryKwh > 0) soc = clamp(soc - (fromBatt / safe.batteryKwh) * 100, 0, 100)
      self += point.pvKw + fromBatt
    }
  }
  const pvKw = pvOutputKw(safe)
  const irradiance = irradianceAt(safe)
  let gridKw = safe.outage ? 0 : safe.loadKw - pvKw
  let backupH = 0
  if (safe.outage) {
    const draw = Math.max(0.05, safe.loadKw - pvKw)
    backupH = safe.batteryKwh > 0 ? ((soc / 100) * safe.batteryKwh * 0.9) / draw : 0
    gridKw = 0
  }
  const selfUse = loadSum > 0 ? clamp((self / loadSum) * 100, 0, 100) : 0
  return {
    irradiance,
    pvKw,
    loadKw: safe.loadKw,
    soc,
    gridKw: Number.isFinite(gridKw) ? gridKw : 0,
    yieldKwh: Number.isFinite(yieldKwh) ? yieldKwh : 0,
    selfUse,
    backupH: Number.isFinite(backupH) ? backupH : 0,
  }
}

export function sizingEstimate(params: SolarParams, rate = 0.16, costPerW = 2.4, kgCo2PerKwh = 0.38) {
  const safe = sanitizeSolar(params)
  const daily = solarSnapshot(safe).yieldKwh
  const annual = daily * 365
  const panelW = 400
  const panels = safe.arrayKw > 0 ? Math.ceil((safe.arrayKw * 1000) / panelW) : 0
  const area = panels * 1.9
  const co2 = annual * clamp(kgCo2PerKwh, 0, 2)
  const systemCost = safe.arrayKw * 1000 * clamp(costPerW, 0, 20)
  const yearlySave = annual * clamp(rate, 0, 2)
  const payback = yearlySave > 0 ? systemCost / yearlySave : Number.NaN
  return {
    annualKwh: Number.isFinite(annual) ? annual : 0,
    panels,
    areaM2: Number.isFinite(area) ? area : 0,
    co2Kg: Number.isFinite(co2) ? co2 : 0,
    paybackYears: payback,
    systemCost,
  }
}

export function solarSummary(params: SolarParams): string {
  const safe = sanitizeSolar(params)
  const snap = solarSnapshot(safe)
  return `${envById(safe.env).label}, ${safe.season}, ${safe.arrayKw.toFixed(1)} kW array. PV ${snap.pvKw.toFixed(2)} kW, daily yield ${snap.yieldKwh.toFixed(1)} kWh, battery ${snap.soc.toFixed(0)}%. ${SOLAR_NOTE}`
}

export function parseSolarImport(raw: string): { ok: true; params: SolarParams } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as { format?: string; version?: number; params?: Partial<SolarParams> }
    if (parsed.format !== 'gantryvane-solar-power' || parsed.version !== 1) return { ok: false, error: 'Use a GantryVane solar JSON file.' }
    return { ok: true, params: sanitizeSolar(parsed.params) }
  } catch {
    return { ok: false, error: 'That JSON could not be read.' }
  }
}

export function solarMarkdown(params: SolarParams): string {
  const snap = solarSnapshot(params)
  const size = sizingEstimate(params)
  return [
    '# Solar Power Spec',
    '',
    SOLAR_NOTE,
    '',
    SOLAR_SAFETY,
    '',
    solarSummary(params),
    '',
    `- Irradiance: ${snap.irradiance.toFixed(0)} W/m²`,
    `- Daily yield: ${snap.yieldKwh.toFixed(1)} kWh`,
    `- Annual sketch: ${size.annualKwh.toFixed(0)} kWh`,
    `- Panels / area: ${size.panels} / ${size.areaM2.toFixed(1)} m²`,
    '',
    'Economics are illustrative user-editable estimates.',
  ].join('\n')
}

export const BATTERY_NOTE = 'Conceptual Battery Design & Simulation — Not Certified Engineering or Manufacturing Instructions'

export const BATTERY_SAFETY = 'High-Voltage, Thermal Runaway & Chemical Safety Notice: Do not DIY-assemble high-voltage packs, short or puncture lithium cells, bypass BMS protections, or mix hazardous electrolytes. Use a certified BMS, proper fusing and isolation, UL / UN38.3 style testing where required, PPE, and qualified recycling. This lab does not provide chemical synthesis or cell-abuse instructions.'

export type ChemistryId = 'lfp' | 'nmc' | 'nca' | 'sodium' | 'lto' | 'nimh' | 'solid'
export type CellFormat = 'cylindrical' | 'prismatic' | 'pouch'
export type FlowMode = 'charge' | 'rest' | 'discharge'
export type ViewMode = 'cell' | 'pack'

export type Chemistry = {
  id: ChemistryId
  name: string
  nominalV: number
  maxV: number
  minV: number
  typicalC: number
  peakC: number
  whKgMin: number
  whKgMax: number
  cycleMin: number
  cycleMax: number
  thermal: string
  cost: string
  recycle: string
  theoretical: boolean
}

export const CHEMISTRIES: Chemistry[] = [
  { id: 'lfp', name: 'LFP (LiFePO₄)', nominalV: 3.2, maxV: 3.65, minV: 2.5, typicalC: 1, peakC: 3, whKgMin: 90, whKgMax: 160, cycleMin: 2000, cycleMax: 6000, thermal: 'Relatively stable among lithium-ion families; still needs a BMS and thermal control.', cost: 'Often lower material cost; iron and phosphate are widely available.', recycle: 'Established lithium-ion recycling streams; recover metals where facilities exist.', theoretical: false },
  { id: 'nmc', name: 'NMC', nominalV: 3.7, maxV: 4.2, minV: 3.0, typicalC: 1, peakC: 2, whKgMin: 150, whKgMax: 220, cycleMin: 1000, cycleMax: 2000, thermal: 'Higher energy density; thermal runaway risk rises if damaged, overcharged, or poorly cooled.', cost: 'Nickel, manganese, and cobalt content affects cost and sourcing.', recycle: 'Recyclable in industrial lithium-ion processes; cobalt and nickel recovery is a focus.', theoretical: false },
  { id: 'nca', name: 'NCA', nominalV: 3.6, maxV: 4.2, minV: 3.0, typicalC: 1, peakC: 2, whKgMin: 200, whKgMax: 260, cycleMin: 500, cycleMax: 1500, thermal: 'High energy density with tighter thermal and voltage windows than LFP.', cost: 'Nickel-rich cathodes; cobalt and aluminum appear in public textbook descriptions.', recycle: 'Industrial recycling can recover nickel and cobalt; not a home process.', theoretical: false },
  { id: 'sodium', name: 'Sodium-Ion (Na-ion)', nominalV: 3.1, maxV: 3.95, minV: 1.5, typicalC: 1, peakC: 2, whKgMin: 100, whKgMax: 160, cycleMin: 2000, cycleMax: 4000, thermal: 'Often described as comparatively tolerant; still an electrochemical cell that can fail if abused.', cost: 'Sodium is abundant; pack-level cost depends on manufacturing scale.', recycle: 'Recycling pathways are developing; follow local battery collection rules.', theoretical: false },
  { id: 'lto', name: 'LTO (Lithium Titanate)', nominalV: 2.4, maxV: 2.8, minV: 1.5, typicalC: 3, peakC: 8, whKgMin: 50, whKgMax: 80, cycleMin: 10000, cycleMax: 20000, thermal: 'Generally high thermal stability and high cycle life, with lower energy density.', cost: 'Usually higher cost per kWh because of lower energy density.', recycle: 'Lithium-ion recycling applies; follow certified handlers.', theoretical: false },
  { id: 'nimh', name: 'NiMH', nominalV: 1.2, maxV: 1.45, minV: 1.0, typicalC: 0.5, peakC: 2, whKgMin: 60, whKgMax: 120, cycleMin: 500, cycleMax: 1000, thermal: 'Aqueous nickel chemistry; still stores energy and can heat under abuse.', cost: 'Mature consumer chemistry; lower energy density than modern lithium-ion.', recycle: 'Widely collected; nickel recovery is established.', theoretical: false },
  { id: 'solid', name: 'Conceptual Solid-State (Theoretical)', nominalV: 3.8, maxV: 4.3, minV: 3.0, typicalC: 0.5, peakC: 1, whKgMin: 250, whKgMax: 400, cycleMin: 500, cycleMax: 2000, thermal: 'Theoretical solid electrolyte concepts aim to change failure modes. Values here are illustrative research ranges, not a product.', cost: 'Manufacturing cost and yield remain research topics.', recycle: 'End-of-life handling is not standardized for conceptual solid-state cells.', theoretical: true },
]

export const FORMATS: { id: CellFormat; name: string; ah: number; volumeL: number; massFactor: number }[] = [
  { id: 'cylindrical', name: 'Cylindrical', ah: 4.5, volumeL: 0.024, massFactor: 1 },
  { id: 'prismatic', name: 'Prismatic', ah: 50, volumeL: 0.42, massFactor: 1.05 },
  { id: 'pouch', name: 'Pouch', ah: 20, volumeL: 0.18, massFactor: 0.95 },
]

export const BMS_CHECKS = [
  { id: 'balance', label: 'Cell balancing keeps series cells near the same voltage.' },
  { id: 'voltage', label: 'Over-voltage and under-voltage cutoffs stay enabled.' },
  { id: 'current', label: 'Over-current protection and correctly rated fusing are present.' },
  { id: 'thermal', label: 'Thermal sensing and a cooling or heating path are planned.' },
  { id: 'contactor', label: 'Contactors or equivalent isolation can disconnect the pack.' },
  { id: 'enclosure', label: 'The enclosure protects against shorts, moisture, and crush.' },
  { id: 'recycle', label: 'End-of-life recycling or second-life storage uses qualified handlers.' },
] as const

export type BatteryDesign = {
  chemistryId: ChemistryId
  format: CellFormat
  series: number
  parallel: number
  loadKw: number
  cRate: number
  soc: number
  flow: FlowMode
}

export type PackResult = {
  nominalV: number
  maxV: number
  minV: number
  capacityAh: number
  energyKwh: number
  cellCount: number
  massKg: number
  volumeL: number
  peakKw: number
  runtimeH: number
  evMiles: number
  backupH: number
  highVoltage: boolean
  cRateWarn: boolean
  cellMassKg: number
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function chemistryById(id: string): Chemistry {
  return CHEMISTRIES.find((item) => item.id === id) ?? CHEMISTRIES[0]
}

export function formatById(id: string) {
  return FORMATS.find((item) => item.id === id) ?? FORMATS[0]
}

export function defaultDesign(): BatteryDesign {
  return { chemistryId: 'lfp', format: 'prismatic', series: 16, parallel: 2, loadKw: 3.5, cRate: 0.5, soc: 70, flow: 'discharge' }
}

export function sanitizeDesign(input: Partial<BatteryDesign> | null | undefined): BatteryDesign {
  const base = defaultDesign()
  const chemistryId = CHEMISTRIES.some((item) => item.id === input?.chemistryId) ? input!.chemistryId! : base.chemistryId
  const format = FORMATS.some((item) => item.id === input?.format) ? input!.format! : base.format
  const flow: FlowMode = input?.flow === 'charge' || input?.flow === 'rest' || input?.flow === 'discharge' ? input.flow : base.flow
  return {
    chemistryId,
    format,
    series: Math.round(clamp(Number(input?.series), 1, 200)),
    parallel: Math.round(clamp(Number(input?.parallel), 1, 40)),
    loadKw: clamp(Number(input?.loadKw), 0.1, 500),
    cRate: clamp(Number(input?.cRate), 0.05, 10),
    soc: clamp(Number(input?.soc), 0, 100),
    flow,
  }
}

export function cellMassKg(chemistry: Chemistry, formatId: CellFormat): number {
  const format = formatById(formatId)
  const midWhKg = (chemistry.whKgMin + chemistry.whKgMax) / 2
  const energyWh = chemistry.nominalV * format.ah
  const mass = midWhKg > 0 ? (energyWh / midWhKg) * format.massFactor : 0
  return clamp(mass, 0.01, 40)
}

export function packResult(design: BatteryDesign): PackResult {
  const safe = sanitizeDesign(design)
  const chemistry = chemistryById(safe.chemistryId)
  const format = formatById(safe.format)
  const cellCount = safe.series * safe.parallel
  const capacityAh = format.ah * safe.parallel
  const nominalV = chemistry.nominalV * safe.series
  const maxV = chemistry.maxV * safe.series
  const minV = chemistry.minV * safe.series
  const energyKwh = (nominalV * capacityAh) / 1000
  const massKg = cellMassKg(chemistry, safe.format) * cellCount * 1.28
  const volumeL = format.volumeL * cellCount * 1.35
  const usableC = Math.min(safe.cRate, chemistry.peakC)
  const peakKw = (nominalV * capacityAh * usableC) / 1000
  const runtimeH = safe.loadKw > 0 ? (energyKwh * 0.9) / safe.loadKw : 0
  const evMiles = (energyKwh * 1000) / 280
  return {
    nominalV: finite(nominalV),
    maxV: finite(maxV),
    minV: finite(minV),
    capacityAh: finite(capacityAh),
    energyKwh: finite(energyKwh),
    cellCount: finite(cellCount),
    massKg: finite(massKg),
    volumeL: finite(volumeL),
    peakKw: finite(peakKw),
    runtimeH: finite(runtimeH),
    evMiles: finite(evMiles),
    backupH: finite(runtimeH),
    highVoltage: maxV > 60,
    cRateWarn: safe.cRate > chemistry.typicalC,
    cellMassKg: cellMassKg(chemistry, safe.format),
  }
}

export function voltageAtSoc(chemistry: Chemistry, series: number, soc: number): number {
  const t = clamp(soc, 0, 100) / 100
  const span = chemistry.maxV - chemistry.minV
  const cell = chemistry.minV + span * (0.12 + 0.88 * t * t * (3 - 2 * t))
  return finite(cell * Math.round(clamp(series, 1, 200)))
}

export function tempRiseC(design: BatteryDesign): number {
  const chemistry = chemistryById(design.chemistryId)
  const load = design.flow === 'rest' ? 0.05 : design.cRate / Math.max(0.2, chemistry.typicalC)
  return clamp(4 + load * 8, 0, 28)
}

export function cycleRetention(chemistry: Chemistry, cycles: number): number {
  const life = (chemistry.cycleMin + chemistry.cycleMax) / 2
  const t = clamp(cycles, 0, life * 1.4) / Math.max(1, life)
  return clamp(100 - 20 * t - 8 * t * t, 55, 100)
}

export function designSummary(design: BatteryDesign, result: PackResult): string {
  const chemistry = chemistryById(design.chemistryId)
  return `${chemistry.name} ${design.series}S${design.parallel}P ${formatById(design.format).name} pack. Nominal ${result.nominalV.toFixed(1)} V, ${result.capacityAh.toFixed(1)} Ah, ${result.energyKwh.toFixed(2)} kWh, ${result.cellCount} cells, about ${result.massKg.toFixed(1)} kg. Illustrative EV range ${result.evMiles.toFixed(0)} miles and home-backup ${result.backupH.toFixed(1)} h at ${design.loadKw.toFixed(1)} kW. Conceptual values only.`
}

export function designProblem(name: string, design: BatteryDesign): string {
  const clean = name.trim()
  if (!clean || clean.length > 40) return 'Enter a design name of 1 to 40 characters.'
  const safe = sanitizeDesign(design)
  if (safe.series !== design.series || safe.parallel !== design.parallel) return 'Series and parallel counts must stay inside the slider bounds.'
  if (!Number.isFinite(design.loadKw) || !Number.isFinite(design.cRate)) return 'Enter finite load and C-rate values.'
  return ''
}

export function parseDesignImport(raw: string): { ok: true; name: string; design: BatteryDesign } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as { format?: string; version?: number; name?: string; design?: Partial<BatteryDesign> }
    if (parsed.format !== 'gantryvane-battery-design' || parsed.version !== 1) return { ok: false, error: 'Use a GantryVane battery design JSON file.' }
    const name = typeof parsed.name === 'string' ? parsed.name.trim() : ''
    const design = sanitizeDesign(parsed.design)
    const problem = designProblem(name, design)
    if (problem) return { ok: false, error: problem }
    return { ok: true, name, design }
  } catch {
    return { ok: false, error: 'That JSON could not be read.' }
  }
}

export function specMarkdown(name: string, design: BatteryDesign, result: PackResult): string {
  const chemistry = chemistryById(design.chemistryId)
  return [
    `# ${name}`,
    '',
    BATTERY_NOTE,
    '',
    BATTERY_SAFETY,
    '',
    `- Chemistry: ${chemistry.name}`,
    `- Format: ${formatById(design.format).name}`,
    `- Configuration: ${design.series}S${design.parallel}P`,
    `- Nominal / max / min voltage: ${result.nominalV.toFixed(2)} / ${result.maxV.toFixed(2)} / ${result.minV.toFixed(2)} V`,
    `- Capacity: ${result.capacityAh.toFixed(2)} Ah`,
    `- Energy: ${result.energyKwh.toFixed(3)} kWh`,
    `- Cells: ${result.cellCount}`,
    `- Estimated mass / volume: ${result.massKg.toFixed(2)} kg / ${result.volumeL.toFixed(2)} L`,
    `- Peak continuous power sketch: ${result.peakKw.toFixed(2)} kW`,
    `- Illustrative runtime: ${result.runtimeH.toFixed(2)} h`,
    '',
    'GantryVane is an independent prototype. These figures are public-textbook approximations, not a certified design.',
  ].join('\n')
}

function finite(value: number): number {
  return Number.isFinite(value) ? value : 0
}

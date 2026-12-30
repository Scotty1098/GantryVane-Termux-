export const BUILD_NOTE = 'Educational planning and rough estimating prototype — not stamped structural engineering, legal or code-compliance advice, or official permit documents. Call local utility locate, such as 811 in the US, before digging, and verify loads, electrical, plumbing, and permits with licensed professionals and the local building department.'

export function finitePositive(value: number, label: string, allowZero = false): string {
  if (!Number.isFinite(value)) return `${label} must be a finite number.`
  if (allowZero ? value < 0 : value <= 0) return `${label} must be ${allowZero ? 'zero or greater' : 'greater than zero'}.`
  return ''
}

export function wasteFactor(percent: number): number | string {
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) return 'Waste factor must be from 0 to 100 percent.'
  return 1 + percent / 100
}

const CU_FT_PER_YD = 27
const CU_M_PER_YD = 0.764554857984

export function concreteVolume(kind: 'slab' | 'footing' | 'column', dims: number[], waste: number) {
  const factor = wasteFactor(waste)
  if (typeof factor === 'string') return { error: factor }
  let cubicFeet = 0
  if (kind === 'column') {
    const [diameterIn, heightFt] = dims
    const problem = finitePositive(diameterIn, 'Diameter') || finitePositive(heightFt, 'Height')
    if (problem) return { error: problem }
    const radiusFt = diameterIn / 24
    cubicFeet = Math.PI * radiusFt * radiusFt * heightFt
  } else {
    const [lengthFt, widthFt, thicknessIn] = dims
    const problem = finitePositive(lengthFt, 'Length') || finitePositive(widthFt, 'Width') || finitePositive(thicknessIn, 'Thickness')
    if (problem) return { error: problem }
    cubicFeet = lengthFt * widthFt * (thicknessIn / 12)
  }
  const withWaste = cubicFeet * factor
  const yards = withWaste / CU_FT_PER_YD
  return {
    cubicFeet: withWaste,
    cubicYards: yards,
    cubicMeters: yards * CU_M_PER_YD,
    bags60: Math.ceil((withWaste * 150) / 60),
    bags80: Math.ceil((withWaste * 150) / 80),
  }
}

export function framing(lengthFt: number, heightFt: number, spacingIn: number, openingsFt: number, waste: number) {
  const factor = wasteFactor(waste)
  if (typeof factor === 'string') return { error: factor }
  const problem = finitePositive(lengthFt, 'Wall length') || finitePositive(heightFt, 'Wall height') || finitePositive(spacingIn, 'Stud spacing') || finitePositive(openingsFt, 'Opening width', true)
  if (problem) return { error: problem }
  if (spacingIn !== 16 && spacingIn !== 24) return { error: 'Stud spacing must be 16 or 24 inches on center.' }
  const studs = Math.ceil((lengthFt * 12) / spacingIn) + 1
  const plates = 3 * lengthFt
  const openingStuds = openingsFt > 0 ? 2 : 0
  const sheathing = Math.ceil(((lengthFt * heightFt) / 32) * factor)
  return { studs: Math.ceil((studs + openingStuds) * factor), plateFeet: plates * factor, sheathing }
}

export function drywall(lengthFt: number, widthFt: number, heightFt: number, openingsSqFt: number, waste: number) {
  const factor = wasteFactor(waste)
  if (typeof factor === 'string') return { error: factor }
  const problem = finitePositive(lengthFt, 'Length') || finitePositive(widthFt, 'Width') || finitePositive(heightFt, 'Height') || finitePositive(openingsSqFt, 'Openings', true)
  if (problem) return { error: problem }
  const area = Math.max(0, 2 * (lengthFt + widthFt) * heightFt + lengthFt * widthFt - openingsSqFt) * factor
  return {
    area,
    sheets48: Math.ceil(area / 32),
    sheets412: Math.ceil(area / 48),
    note: 'Tape and compound depend on joints and finish level. Confirm quantities with the product label.',
  }
}

export function paint(wallSqFt: number, ceilingSqFt: number, openingsSqFt: number, coats: number, waste: number) {
  const factor = wasteFactor(waste)
  if (typeof factor === 'string') return { error: factor }
  const problem = finitePositive(wallSqFt, 'Wall area') || finitePositive(ceilingSqFt, 'Ceiling area', true) || finitePositive(openingsSqFt, 'Openings', true) || finitePositive(coats, 'Coats')
  if (problem) return { error: problem }
  const area = Math.max(0, wallSqFt + ceilingSqFt - openingsSqFt) * coats * factor
  const gallons = area / 350
  return { area, gallons, liters: gallons * 3.785411784 }
}

export function roofing(footprintSqFt: number, pitchRise: number, waste: number) {
  const factor = wasteFactor(waste)
  if (typeof factor === 'string') return { error: factor }
  const problem = finitePositive(footprintSqFt, 'Footprint') || finitePositive(pitchRise, 'Pitch rise', true)
  if (problem) return { error: problem }
  const multiplier = Math.sqrt(1 + (pitchRise / 12) ** 2)
  const area = footprintSqFt * multiplier * factor
  const squares = area / 100
  return { multiplier, area, squares, bundles: Math.ceil(squares * 3) }
}

export function cover(areaSqFt: number, depthIn: number, poundsPerCuFt: number, waste: number) {
  const factor = wasteFactor(waste)
  if (typeof factor === 'string') return { error: factor }
  const problem = finitePositive(areaSqFt, 'Area') || finitePositive(depthIn, 'Depth') || finitePositive(poundsPerCuFt, 'Density')
  if (problem) return { error: problem }
  const cubicFeet = areaSqFt * (depthIn / 12) * factor
  return { cubicFeet, cubicYards: cubicFeet / 27, pounds: cubicFeet * poundsPerCuFt }
}

export function stairs(totalRiseIn: number, targetRiserIn: number) {
  const problem = finitePositive(totalRiseIn, 'Total rise') || finitePositive(targetRiserIn, 'Target riser')
  if (problem) return { error: problem }
  const risers = Math.max(1, Math.round(totalRiseIn / targetRiserIn))
  const riser = totalRiseIn / risers
  const tread = Math.max(10, 25 - 2 * riser)
  const run = tread * Math.max(0, risers - 1)
  return {
    risers,
    riser,
    tread,
    run,
    note: 'Educational comfort range is often about 7 to 7.75 inches of rise and about 10 to 11 inches of tread. Local codes and a licensed professional control the actual stair.',
  }
}

export function pitch(rise: number) {
  if (!Number.isFinite(rise) || rise < 0) return { error: 'Rise must be zero or greater.' }
  const degrees = (Math.atan(rise / 12) * 180) / Math.PI
  const grade = (rise / 12) * 100
  const rafterPer12 = Math.sqrt(12 ** 2 + rise ** 2)
  return { label: `${rise}:12`, degrees, grade, rafterPer12 }
}

export function boardFeet(thicknessIn: number, widthIn: number, lengthFt: number, count: number) {
  const problem = finitePositive(thicknessIn, 'Thickness') || finitePositive(widthIn, 'Width') || finitePositive(lengthFt, 'Length') || finitePositive(count, 'Count')
  if (problem) return { error: problem }
  return { boardFeet: (thicknessIn * widthIn * lengthFt * count) / 12 }
}

export function slopeCheck(riseIn: number, runFt: number) {
  const problem = finitePositive(runFt, 'Run') || finitePositive(riseIn, 'Rise', true)
  if (problem) return { error: problem }
  const percent = (riseIn / (runFt * 12)) * 100
  return { percent, note: percent < 1 ? 'This educational check is flatter than a common 1 percent drainage example.' : 'This educational check meets a common 1 percent drainage example. Confirm the actual site with a professional.' }
}

export function squareUp(a: number, b: number) {
  const problem = finitePositive(a, 'Side A') || finitePositive(b, 'Side B')
  if (problem) return { error: problem }
  return { diagonal: Math.hypot(a, b), note: 'A 3-4-5 triangle is a common square-up check: if the sides scale together, the corner is square.' }
}

export function inchesToFraction(value: number, denom = 16): string {
  if (!Number.isFinite(value)) return 'Enter a finite inch value.'
  const sign = value < 0 ? '-' : ''
  const abs = Math.abs(value)
  const whole = Math.floor(abs)
  let numerator = Math.round((abs - whole) * denom)
  let wholeOut = whole
  if (numerator === denom) {
    wholeOut += 1
    numerator = 0
  }
  const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x)
  const divisor = gcd(numerator, denom) || 1
  if (!numerator) return `${sign}${wholeOut}`
  return `${sign}${wholeOut ? `${wholeOut} ` : ''}${numerator / divisor}/${denom / divisor}`
}

export function fractionToInches(text: string): string {
  const raw = text.trim()
  if (!raw) return 'Enter a fractional inch value.'
  const mixed = raw.match(/^(-?\d+)\s+(\d+)\s*\/\s*(\d+)$/)
  const fraction = raw.match(/^(-?\d+)\s*\/\s*(\d+)$/)
  const decimal = Number(raw)
  let inches = Number.NaN
  if (mixed) {
    const whole = Number(mixed[1])
    const numerator = Number(mixed[2])
    const denominator = Number(mixed[3])
    if (denominator === 0) return 'The fraction denominator cannot be zero.'
    inches = whole + Math.sign(whole || 1) * (numerator / denominator)
  } else if (fraction) {
    const numerator = Number(fraction[1])
    const denominator = Number(fraction[2])
    if (denominator === 0) return 'The fraction denominator cannot be zero.'
    inches = numerator / denominator
  } else if (Number.isFinite(decimal)) {
    inches = decimal
  }
  if (!Number.isFinite(inches)) return 'Enter a decimal or a fraction such as 3 1/2.'
  return `${inches} in · ${(inches * 25.4).toFixed(2)} mm`
}

export function csvSafe(value: string): string {
  const text = /^[=+\-@]/.test(value) ? `'${value}` : value
  return `"${text.replaceAll('"', '""')}"`
}

export const PHASES = ['Site Prep', 'Foundation', 'Framing', 'Rough-Ins', 'Insulation/Drywall', 'Finish', 'Inspection & Punch List'] as const

export const TRADE_GUIDES = [
  { id: 'site', category: 'Site/Excavation', title: 'Site and excavation', body: 'Educational only. Call local utility locate, such as 811 in the US, before digging. Keep spoil away from trench edges and follow the local building department.' },
  { id: 'concrete', category: 'Concrete/Masonry', title: 'Concrete and masonry', body: 'Educational only. Volume estimates are rough. Mix design, reinforcement, and curing need a qualified professional and local requirements.' },
  { id: 'frame', category: 'Carpentry/Framing', title: 'Carpentry and framing', body: 'Educational only. Stud counts and sheathing are planning estimates. Spans, connections, and loads need verified design.' },
  { id: 'electric', category: 'Electrical basics', title: 'Electrical basics', body: 'Shock and fire hazard. Electrical work can injure or kill. This guide is educational and is not a wiring plan. Use a licensed electrician and the local electrical authority.' },
  { id: 'plumb', category: 'Plumbing basics', title: 'Plumbing basics', body: 'Educational only. Pipe sizing, venting, and potable-water protection need a licensed plumber and local inspection.' },
  { id: 'hvac', category: 'HVAC/Insulation/Envelope', title: 'HVAC, insulation, and envelope', body: 'Educational only. Heating, cooling, and air sealing affect comfort and moisture. Have equipment and envelope details reviewed locally.' },
  { id: 'roof', category: 'Roofing', title: 'Roofing', body: 'Educational only. Pitch changes roof area. Underlayment, flashing, and fall protection need trained installers.' },
  { id: 'drywall', category: 'Drywall/Finishing', title: 'Drywall and finishing', body: 'Educational only. Sheet counts are estimates. Fire-rated assemblies and moisture areas need the specified materials.' },
  { id: 'ppe', category: 'PPE/Jobsite Safety', title: 'PPE, jobsite safety, and 811', body: 'Wear eye, hearing, and foot protection suited to the task. Call utility locate before digging. Stop work if a hazard is unclear.' },
  { id: 'green', category: 'Sustainable/Modern Building', title: 'Sustainable and modern building', body: 'Educational notes on solar roofs, heat pumps, lower-carbon concrete, and rainwater collection. Performance and permits depend on the site and local rules.' },
]

export const CHECKLISTS = {
  permit: ['Confirm the local building department process', 'List the drawings a reviewer may ask for', 'Note that this template is not a permit application'],
  inspect: ['Footing or foundation inspection reminder', 'Rough-in inspection reminder', 'Final inspection reminder'],
  punch: ['Walk each room', 'Note unfinished items', 'Confirm safety items before occupancy questions go to the local authority'],
}

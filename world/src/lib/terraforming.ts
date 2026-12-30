export const TERRAFORM_NOTE = 'Conceptual Science Simulation — Full planetary terraforming remains hypothetical and spans centuries to millennia (or may be impractical with current/near-future physics). Illustrative model values are NOT certified climate forecasts.'

export type WorldId = 'mars' | 'moon' | 'venus' | 'europa' | 'titan' | 'custom'
export type HabitatStrategy = 'open' | 'domes'
export type ShieldMode = 'none' | 'l1'

export type WorldBaseline = {
  id: WorldId
  name: string
  pressureBar: number
  tempC: number
  gravityG: number
  sunlight: number
  dayHours: number
  magnetic: string
  atmosphere: string
  bottleneck: string
  nearTerm: string
}

export const WORLDS: WorldBaseline[] = [
  { id: 'mars', name: 'Mars', pressureBar: 0.006, tempC: -63, gravityG: 0.38, sunlight: 0.43, dayHours: 24.7, magnetic: 'No global field', atmosphere: 'Thin CO2', bottleneck: 'Thin air, cold, radiation, uncertain CO2 inventory', nearTerm: 'Enclosed domes and ISRU pilots' },
  { id: 'moon', name: 'Moon', pressureBar: 0, tempC: -20, gravityG: 0.165, sunlight: 1, dayHours: 708, magnetic: 'No global field', atmosphere: 'Near vacuum', bottleneck: 'No air, two-week nights, dust, radiation', nearTerm: 'Sealed habitats at poles or lava tubes' },
  { id: 'venus', name: 'Venus', pressureBar: 92, tempC: 464, gravityG: 0.9, sunlight: 1.91, dayHours: 2802, magnetic: 'Induced only', atmosphere: 'Crushing CO2 and sulfuric clouds', bottleneck: 'About 92 bar and extreme heat', nearTerm: 'Cloud-deck concepts, not surface cities' },
  { id: 'europa', name: 'Europa', pressureBar: 0, tempC: -160, gravityG: 0.134, sunlight: 0.04, dayHours: 85, magnetic: 'Induced, inside Jupiter field', atmosphere: 'Trace oxygen', bottleneck: 'Radiation and ice shell', nearTerm: 'Sealed habitats; ocean access is speculative' },
  { id: 'titan', name: 'Titan', pressureBar: 1.45, tempC: -179, gravityG: 0.138, sunlight: 0.01, dayHours: 382, magnetic: 'Mostly unmagnetized', atmosphere: 'N2/CH4 cryogenic air', bottleneck: 'Extreme cold and low sunlight', nearTerm: 'Insulated sealed habitats' },
]

export const EARTH_BASELINE: WorldBaseline = {
  id: 'custom',
  name: 'Earth (reference)',
  pressureBar: 1.01,
  tempC: 15,
  gravityG: 1,
  sunlight: 1,
  dayHours: 24,
  magnetic: 'Global dipole',
  atmosphere: 'N2/O2',
  bottleneck: 'Protect the climate we already have',
  nearTerm: 'Safeguard Earth first',
}

export type TerraControls = {
  worldId: WorldId
  pressureBar: number
  greenhouse: number
  oxygenMix: number
  waterPct: number
  solarPct: number
  shield: ShieldMode
  soil: number
  strategy: HabitatStrategy
  stage: number
  customGravity: number
  customTemp: number
}

export const STAGES = [
  'Stage 0: Baseline',
  'Stage 1: Pressurized Domes',
  'Stage 2: Warming & Meltwater',
  'Stage 3: Early Biosphere',
  'Stage 4: Theoretical Long-Term Target',
]

function finite(value: number): boolean {
  return Number.isFinite(value)
}

export function clamp(value: number, min: number, max: number): number {
  if (!finite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function baselineFor(id: WorldId): WorldBaseline {
  return WORLDS.find((world) => world.id === id) ?? WORLDS[0]
}

export function defaultControls(worldId: WorldId): TerraControls {
  const world = baselineFor(worldId)
  return {
    worldId,
    pressureBar: world.pressureBar,
    greenhouse: worldId === 'venus' ? 90 : worldId === 'mars' ? 20 : 8,
    oxygenMix: 2,
    waterPct: worldId === 'europa' ? 70 : worldId === 'mars' ? 8 : 2,
    solarPct: worldId === 'venus' ? -20 : worldId === 'mars' || worldId === 'titan' ? 25 : 0,
    shield: 'none',
    soil: 5,
    strategy: 'domes',
    stage: 0,
    customGravity: 0.8,
    customTemp: -10,
  }
}

export function habitability(controls: TerraControls): { index: number; limits: string[]; tempC: number; pressureBar: number } {
  const world = baselineFor(controls.worldId)
  const pressure = clamp(controls.pressureBar, 0, 100)
  const greenhouse = clamp(controls.greenhouse, 0, 100)
  const oxygen = clamp(controls.oxygenMix, 0, 40)
  const water = clamp(controls.waterPct, 0, 100)
  const solar = clamp(controls.solarPct, -80, 80)
  const soil = clamp(controls.soil, 0, 100)
  const stage = clamp(controls.stage, 0, 4)
  const gravity = controls.worldId === 'custom' ? clamp(controls.customGravity, 0.05, 2) : world.gravityG
  const baseTemp = controls.worldId === 'custom' ? clamp(controls.customTemp, -220, 500) : world.tempC
  const tempC = clamp(baseTemp + greenhouse * 0.7 + solar * 0.8 + stage * 4, -230, 520)
  let score = 10
  score += pressure > 0.5 && pressure < 2 ? 18 : pressure > 0.1 && pressure < 5 ? 8 : 0
  score += tempC > -10 && tempC < 35 ? 18 : tempC > -40 && tempC < 50 ? 8 : 0
  score += oxygen >= 15 ? 12 : oxygen >= 5 ? 6 : 0
  score += water >= 20 ? 10 : water >= 5 ? 4 : 0
  score += soil * 0.08
  score += controls.shield === 'l1' ? 6 : 0
  score += controls.strategy === 'domes' ? 16 : stage >= 3 ? 6 : 0
  score += gravity > 0.3 && gravity < 1.2 ? 6 : 0
  if (controls.worldId === 'venus' && pressure > 5) score -= 20
  if (controls.worldId === 'europa') score -= 8
  const index = Math.round(clamp(score, 0, 100))
  const limits = [
    `Gravity about ${gravity.toFixed(3)} g cannot be engineered away.`,
    controls.worldId === 'venus' ? 'Venus holds roughly 92 bar of atmosphere; removing that mass is far beyond near-term engineering.' : 'Atmosphere can escape over geological time, especially without a magnetic field.',
    controls.worldId === 'mars' ? 'Mars CO2 inventory is uncertain and may be too small for a thick open atmosphere.' : 'Radiation shielding remains necessary on worlds without a strong magnetic field.',
    controls.strategy === 'open' ? 'Open-air terraforming is a long-horizon concept. Enclosed domes are the more realistic near-term path.' : 'Domes and closed-loop habitats avoid waiting centuries for a planetary atmosphere.',
  ]
  return {
    index: finite(index) ? index : 0,
    limits,
    tempC: finite(tempC) ? tempC : 0,
    pressureBar: finite(pressure) ? pressure : 0,
  }
}

export const TERRA_GUIDES = [
  { id: 'green', title: 'Greenhouse Warming vs Sunshades', body: 'A thicker greenhouse atmosphere can warm a cold world in a model. A sunshade can reduce absorbed sunlight for a hot world such as Venus. Both are theoretical engineering concepts, not demonstrated planetary projects.' },
  { id: 'escape', title: 'Atmosphere Retention & Escape Velocity', body: 'A world keeps air more easily when gravity is stronger and the upper atmosphere is cooler. Low-gravity bodies lose light gases faster. A conceptual magnetic shield might reduce solar-wind stripping, but it would not create gravity.' },
  { id: 'domes', title: 'Enclosed Domes & Closed-Loop ECLSS', body: 'Paraterraforming keeps a breathable volume inside a shell. Closed-loop life support recycles air and water. This is far more plausible in the near term than remaking an entire planet.' },
  { id: 'protect', title: 'Planetary Protection', body: 'If a world might host native microbial life, altering it first would destroy the chance to study that life. Protection comes before industrial change. No native life has been confirmed on the worlds in this lab.' },
  { id: 'earth', title: 'Why Earth Is Irreplaceable', body: 'Earth already has air, water, a magnetic field, and a biosphere. Safeguarding that climate is vastly easier than rebuilding a habitable world elsewhere.' },
]

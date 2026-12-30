export const LIFE_NOTE = 'Conceptual Science Simulation — Educational Overview'

export type LifeBadge = 'Observationally Established' | 'Leading Model / Hypothesis' | 'Open Question'
export type LifeView = 'scene' | 'protocell' | 'tree'
export type LifePlace = 'vent' | 'pool' | 'ocean'
export type LifeEnergy = 'thermal' | 'uv' | 'mineral'

export type LifeEpoch = {
  id: string
  title: string
  ageLabel: string
  ageYears: number
  oxygen: string
  state: string
  habitat: string
  badge: LifeBadge
  epochLabel: string
  summary: string
}

export const LIFE_EPOCHS: LifeEpoch[] = [
  { id: 'hadean', title: 'Hadean Earth & Early Oceans', ageLabel: '~4.54–4.0 Bya', ageYears: 4.3e9, oxygen: 'Very low free O₂', state: 'Cooling crust and oceans', habitat: 'Volcanic crust, early oceans', badge: 'Observationally Established', epochLabel: 'Observationally Established', summary: 'Earth formed about 4.54 billion years ago. Cooling crust and early oceans set the stage; this epoch describes the planet, not a finished origin of life.' },
  { id: 'prebiotic', title: 'Prebiotic Chemistry', ageLabel: '~4.0–3.8 Bya', ageYears: 3.9e9, oxygen: 'Very low free O₂', state: 'Simple organic molecules', habitat: 'Oceans, vents, and shorelines under study', badge: 'Leading Model / Hypothesis', epochLabel: 'Leading Hypothesis', summary: 'Amino acids, lipids, and nucleotides can form in laboratory and meteorite studies. Which setting mattered most on early Earth remains a leading research question.' },
  { id: 'protocell', title: 'Protocells & Self-Replication', ageLabel: '~3.9–3.7 Bya', ageYears: 3.8e9, oxygen: 'Very low free O₂', state: 'Hypothetical vesicles and templates', habitat: 'Conceptual membranes in water', badge: 'Open Question', epochLabel: 'Open Question / Hypothesis', summary: 'Membrane vesicles and RNA-like templates are leading ideas. The exact step-by-step path from non-living chemistry to the first self-replicating cell has not been reproduced start to finish in a lab.' },
  { id: 'microbes', title: 'Earliest Microbes', ageLabel: '~3.7–3.5 Bya', ageYears: 3.6e9, oxygen: 'Still very low', state: 'Prokaryotes and microbial mats', habitat: 'Shallow seas and stromatolite settings', badge: 'Leading Model / Hypothesis', epochLabel: 'Early Evidence / Active Debate', summary: 'Some rocks and chemical traces are discussed as early microbial evidence. Dates and interpretations remain under active debate.' },
  { id: 'oxygen', title: 'Photosynthesis & Great Oxidation', ageLabel: '~2.4–2.1 Bya', ageYears: 2.25e9, oxygen: 'Rising atmospheric O₂', state: 'Cyanobacteria and oxygenic photosynthesis', habitat: 'Sunlit waters', badge: 'Observationally Established', epochLabel: 'Established', summary: 'Oxygenic photosynthesis and the Great Oxidation Event are major established milestones in Earth history, even though many biological details are still studied.' },
  { id: 'eukarya', title: 'Complex Cells / Eukaryotes', ageLabel: '~2.0–1.5 Bya', ageYears: 1.75e9, oxygen: 'Higher than the Archean', state: 'Nuclei and mitochondria', habitat: 'Oceans', badge: 'Observationally Established', epochLabel: 'Established / Strong Model', summary: 'Eukaryotic cells with nuclei are established. Endosymbiosis is the strong model for mitochondria and, later, chloroplasts.' },
  { id: 'ediacaran', title: 'Multicellular Life & Ediacaran', ageLabel: '~635–541 Mya', ageYears: 5.88e8, oxygen: 'Approaching later Paleozoic levels', state: 'Soft-bodied multicellular life', habitat: 'Seafloors', badge: 'Observationally Established', epochLabel: 'Established', summary: 'Ediacaran fossils record early soft-bodied multicellular life. Many forms are still hard to place on the tree of life.' },
  { id: 'cambrian', title: 'Cambrian Explosion', ageLabel: '~541–485 Mya', ageYears: 5.13e8, oxygen: 'Higher marine oxygen than earlier eons', state: 'Major animal body plans', habitat: 'Cambrian seas', badge: 'Observationally Established', epochLabel: 'Established', summary: 'The Cambrian fossil record shows a relatively rapid appearance of many animal body plans. The pace and causes remain active research.' },
  { id: 'land', title: 'Land Life, Dinosaurs & Mammals', ageLabel: '~470–66 Mya', ageYears: 2.0e8, oxygen: 'Near modern in later intervals', state: 'Land plants, animals, dinosaurs, early mammals', habitat: 'Continents and seas', badge: 'Observationally Established', epochLabel: 'Established', summary: 'Land ecosystems, dinosaurs, and early mammals are established from fossils. Globe fossil sites in AI World are a separate educational map of selected localities.' },
  { id: 'cenozoic', title: 'Cenozoic & Human Era', ageLabel: '~66 Mya–Present', ageYears: 3.0e7, oxygen: 'Modern atmosphere', state: 'Mammals, flowering plants, primates, Homo sapiens', habitat: 'Land, freshwater, and oceans', badge: 'Observationally Established', epochLabel: 'Established', summary: 'After the end-Cretaceous extinction, mammals and flowering plants diversified. Homo sapiens appears in the fossil record at about 300 thousand years ago.' },
]

export const LIFE_GUIDES = [
  { id: 'established', title: 'Observationally Established', body: 'Fossils, rocks, and geochemical records mark milestones such as rising oxygen, complex cells, animal body plans, and later land life. This page sketches those milestones; it does not replace the primary studies.' },
  { id: 'models', title: 'Leading Model / Hypothesis', body: 'Hydrothermal vents, warm tidal pools, the RNA world, lipid vesicles, metabolism-first ideas, and endosymbiosis are leading scientific models. They explain parts of the story and remain under test.' },
  { id: 'open', title: 'Open Question', body: 'The exact transition from non-living chemistry to the first self-replicating cell has not been reproduced start to finish in a laboratory. Panspermia, if it occurred, would move the origin question to another place rather than answer how life began.' },
  { id: 'belief', title: 'Science and questions of meaning', body: 'This overview describes scientific research on life’s history. It does not prove or disprove religious or philosophical beliefs. Values & Traditions, the KJV Bible Study Reader, and World Architect & Mythic Lore are separate, respectful spaces for those conversations.' },
]

export const HYPOTHESES = [
  { id: 'vent', title: 'Hydrothermal Vent', explains: 'Mineral surfaces, chemical gradients, and protected pores could concentrate reactions in the dark ocean.', open: 'How dilute ocean chemistry became a self-copying system is still unresolved.' },
  { id: 'pool', title: 'Warm Tidal Pool', explains: 'Wet-dry cycles on shorelines can concentrate molecules and favor some polymer chains in laboratory models.', open: 'Whether early Earth shorelines were common enough, and how the first cells appeared, remains open.' },
  { id: 'rna', title: 'RNA World', explains: 'RNA can both store information and help reactions, so one molecule type might have done two jobs.', open: 'How long RNA strands formed and copied reliably before modern cells is still an open laboratory and field question.' },
  { id: 'metabolism', title: 'Metabolism-First', explains: 'Networks of reactions on minerals might have come before genes, using natural energy gradients.', open: 'How such networks became enclosed, heritable cells is not settled.' },
  { id: 'panspermia', title: 'Panspermia', explains: 'Life or its ingredients might have arrived from elsewhere, which is a transport idea rather than a full origin story.', open: 'It moves the origin question to another world and does not show how the first life began.' },
]

const LOG_OLD = Math.log10(4.54e9)
const LOG_NEW = Math.log10(1e5)

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function progressToYears(progress: number): number {
  const t = clamp(progress, 0, 1)
  return 10 ** (LOG_OLD + t * (LOG_NEW - LOG_OLD))
}

export function yearsToProgress(years: number): number {
  const safe = Number.isFinite(years) ? clamp(years, 1e5, 4.54e9) : 4.54e9
  return clamp((Math.log10(safe) - LOG_OLD) / (LOG_NEW - LOG_OLD), 0, 1)
}

export function epochIndexAt(progress: number): number {
  const years = progressToYears(progress)
  let index = 0
  for (let i = 1; i < LIFE_EPOCHS.length; i += 1) {
    const boundary = Math.sqrt(LIFE_EPOCHS[i - 1].ageYears * LIFE_EPOCHS[i].ageYears)
    if (years <= boundary) index = i
  }
  return index
}

export function epochAt(progress: number): LifeEpoch {
  return LIFE_EPOCHS[epochIndexAt(progress)] ?? LIFE_EPOCHS[0]
}

export function epochProgress(index: number): number {
  const safe = Math.min(LIFE_EPOCHS.length - 1, Math.max(0, Math.round(index)))
  return yearsToProgress(LIFE_EPOCHS[safe]?.ageYears ?? LIFE_EPOCHS[0].ageYears)
}

export function formatLifeAge(progress: number): string {
  const years = progressToYears(progress)
  if (!Number.isFinite(years)) return '—'
  if (years >= 1e9) return `${(years / 1e9).toFixed(2)} Bya`
  if (years >= 1e6) return `${(years / 1e6).toFixed(1)} Mya`
  return `${Math.round(years / 1e3)} kya`
}

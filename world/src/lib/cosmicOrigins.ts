export const COSMIC_NOTE = 'Conceptual Science Simulation — Not a Full Physics Engine'

export type EvidenceBadge = 'Established' | 'Leading Model' | 'Open Question'
export type ViewScale = 'plasma' | 'web' | 'grid'

const YEAR_S = 365.25 * 24 * 3600

export type CosmicEpoch = {
  id: string
  title: string
  ageLabel: string
  ageGyr: number
  timeS: number
  tempK: string
  tempEv: string
  state: string
  scaleFactor: string
  badge: EvidenceBadge
  epochLabel: string
  summary: string
}

export const EPOCHS: CosmicEpoch[] = [
  { id: 'planck', title: 'Planck / Unknown Beginning', ageLabel: 't ≈ 0 to 10⁻⁴³ s', ageGyr: 0, timeS: 1e-43, tempK: 'Above known physics', tempEv: 'Planck scale', state: 'Unknown', scaleFactor: 'Undefined in this sketch', badge: 'Open Question', epochLabel: 'Open Question / Physics Limit', summary: 'What occurred at or before the Planck time is an open question. Current physics does not describe t = 0.' },
  { id: 'inflation', title: 'Cosmic Inflation', ageLabel: '≈ 10⁻³⁶ to 10⁻³² s', ageGyr: 0, timeS: 1e-34, tempK: 'Extremely hot', tempEv: 'Very high', state: 'Rapid expansion', scaleFactor: 'Exponential stretch', badge: 'Leading Model', epochLabel: 'Leading Hypothesis', summary: 'Inflation is a leading hypothesis for a brief exponential expansion. It is active research, not a settled observation of the first instant.' },
  { id: 'quark', title: 'Quark–Gluon Soup & Baryogenesis', ageLabel: '≈ 10⁻¹² to 10⁻⁶ s', ageGyr: 0, timeS: 1e-9, tempK: '~10¹² K', tempEv: '~100 MeV', state: 'Hot plasma', scaleFactor: 'Tiny', badge: 'Leading Model', epochLabel: 'Leading Model', summary: 'The early universe was a hot plasma. As it cooled, quarks combined into protons and neutrons. Details of baryogenesis remain research topics.' },
  { id: 'nucleo', title: 'Nucleosynthesis', ageLabel: '≈ 3–20 min', ageGyr: 0, timeS: 600, tempK: '~10⁹ K', tempEv: '~0.1 MeV', state: 'Light nuclei', scaleFactor: 'Still tiny', badge: 'Established', epochLabel: 'Established', summary: 'Big Bang nucleosynthesis formed hydrogen, helium, and traces of lithium. The observed light-element abundances are a major established result.' },
  { id: 'cmb', title: 'Recombination & CMB', ageLabel: '≈ 380,000 yr', ageGyr: 0.00038, timeS: 380000 * YEAR_S, tempK: '~3000 K', tempEv: '~0.3 eV', state: 'Neutral atoms', scaleFactor: '~1/1100', badge: 'Established', epochLabel: 'Established', summary: 'Electrons joined nuclei, the fog cleared, and the Cosmic Microwave Background was released. We still observe that relic radiation.' },
  { id: 'dark', title: 'Cosmic Dark Ages', ageLabel: '≈ 380 kyr–150 Myr', ageGyr: 0.05, timeS: 5e7 * YEAR_S, tempK: 'Cooling', tempEv: 'Low', state: 'Neutral hydrogen', scaleFactor: 'Growing', badge: 'Established', epochLabel: 'Established', summary: 'After recombination, the universe was dark in visible light. Gravity slowly gathered neutral hydrogen before the first stars ignited.' },
  { id: 'stars', title: 'First Stars & Reionization', ageLabel: '≈ 150 Myr–1 Gyr', ageGyr: 0.4, timeS: 4e8 * YEAR_S, tempK: 'Locally hot stars', tempEv: 'Stellar', state: 'First light', scaleFactor: 'Growing', badge: 'Leading Model', epochLabel: 'Leading Model', summary: 'The first stars and galaxies reionized surrounding gas. Timing and the earliest sources remain active research.' },
  { id: 'galaxies', title: 'Galaxy Assembly & Heavy Elements', ageLabel: '≈ 1–9 Gyr', ageGyr: 5, timeS: 5e9 * YEAR_S, tempK: 'Galaxy environments', tempEv: 'Mixed', state: 'Galaxies and metals', scaleFactor: 'Approaching today', badge: 'Established', epochLabel: 'Established', summary: 'Galaxies assembled and supernovae seeded carbon, oxygen, iron, and other heavy elements. Structure formation is observationally established; dark-matter halo details are model-dependent.' },
  { id: 'solar', title: 'Solar System & Earth Formation', ageLabel: '≈ 9.2 Gyr / ~4.6 Bya', ageGyr: 9.2, timeS: 9.2e9 * YEAR_S, tempK: 'Disk cooling', tempEv: 'Local', state: 'Protoplanetary disk', scaleFactor: 'Near present', badge: 'Established', epochLabel: 'Established', summary: 'The Sun and planets formed from a disk about 4.6 billion years ago, when the cosmos was already about 9 billion years old.' },
  { id: 'now', title: 'Present Day & Accelerated Expansion', ageLabel: '≈ 13.8 Gyr', ageGyr: 13.8, timeS: 13.8e9 * YEAR_S, tempK: '2.725 K CMB', tempEv: '0.00023 eV', state: 'Cosmic web', scaleFactor: '1', badge: 'Established', epochLabel: 'Established', summary: 'Today the cosmic microwave background is about 2.725 K and galaxies form a web. Expansion is accelerating. Why that acceleration occurs, and the nature of dark energy, remain open.' },
]

const LOG_MIN = Math.log10(EPOCHS[0].timeS)
const LOG_MAX = Math.log10(EPOCHS[EPOCHS.length - 1].timeS)

export const COMPOSITION = [
  { id: 'de', label: 'Dark energy', pct: 68, note: 'Approximate ΛCDM estimate' },
  { id: 'dm', label: 'Dark matter', pct: 27, note: 'Approximate ΛCDM estimate' },
  { id: 'baryon', label: 'Ordinary matter', pct: 5, note: 'Approximate ΛCDM estimate' },
]

export const COSMIC_GUIDES = [
  { id: 'established', title: 'Observationally Established', body: 'Expansion of the universe, the cosmic microwave background, Big Bang nucleosynthesis, and the growth of cosmic structure are supported by observation. This lab sketches those results; it does not replace the measurements.' },
  { id: 'research', title: 'Strong Model / Active Research', body: 'Cosmic inflation, dark-matter halos, and dark energy are leading model ingredients. They organize a great deal of data, and important details are still being tested.' },
  { id: 'open', title: 'Open / Unknown', body: 'What happened at or before the Planck time, why expansion accelerated, and the nature of dark matter and dark energy remain open. This simulation does not answer those questions.' },
  { id: 'belief', title: 'Science and questions of meaning', body: 'Cosmology describes observations and models of the physical universe. It does not prove or disprove religious or philosophical beliefs. Values & Traditions and World Architect & Mythic Lore are separate, respectful spaces for those conversations.' },
]

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function progressToSeconds(progress: number): number {
  const t = clamp(progress, 0, 1)
  return 10 ** (LOG_MIN + t * (LOG_MAX - LOG_MIN))
}

export function secondsToProgress(seconds: number): number {
  const safe = Number.isFinite(seconds) ? Math.max(EPOCHS[0].timeS, seconds) : EPOCHS[0].timeS
  return clamp((Math.log10(safe) - LOG_MIN) / (LOG_MAX - LOG_MIN), 0, 1)
}

export function epochIndexAt(progress: number): number {
  const logT = Math.log10(progressToSeconds(progress))
  let index = 0
  for (let i = 1; i < EPOCHS.length; i += 1) {
    const boundary = (Math.log10(EPOCHS[i - 1].timeS) + Math.log10(EPOCHS[i].timeS)) / 2
    if (logT >= boundary) index = i
  }
  return index
}

export function epochAt(progress: number): CosmicEpoch {
  return EPOCHS[epochIndexAt(progress)] ?? EPOCHS[0]
}

export function epochProgress(index: number): number {
  const safe = Math.min(EPOCHS.length - 1, Math.max(0, Math.round(index)))
  return secondsToProgress(EPOCHS[safe]?.timeS ?? EPOCHS[0].timeS)
}

export function formatCosmicAge(progress: number): string {
  const seconds = progressToSeconds(progress)
  if (!Number.isFinite(seconds)) return '—'
  if (seconds < 1) return `${seconds.toExponential(2)} s`
  if (seconds < 3600) return `${(seconds / 60).toFixed(1)} min`
  const years = seconds / YEAR_S
  if (years < 1e6) return `${Math.round(years).toLocaleString('en-US')} yr`
  if (years < 1e9) return `${(years / 1e6).toFixed(1)} Myr`
  return `${(years / 1e9).toFixed(2)} Gyr`
}

export function structureScore(expansion: number, clumping: number, darkEnergy: number): number {
  const score = 40 + clamp(clumping, 0, 100) * 0.35 - clamp(expansion, 0, 100) * 0.12 - clamp(darkEnergy, 0, 100) * 0.08
  return Math.round(clamp(score, 0, 100))
}

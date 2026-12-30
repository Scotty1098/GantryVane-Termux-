export const ASTRO_NOTE = 'No confirmed extraterrestrial life has been discovered yet. Studying the question means separating verified evidence from hypotheses and unverified claims.'

export const DRAKE_NOTE = 'Thought-experiment equation — inputs are uncertain, not a confirmed count!'

export type DrakeInputs = {
  rStar: number
  fp: number
  ne: number
  fl: number
  fi: number
  fc: number
  life: number
}

export const DRAKE_DEFAULTS: DrakeInputs = {
  rStar: 1.5,
  fp: 0.5,
  ne: 0.2,
  fl: 0.1,
  fi: 0.1,
  fc: 0.1,
  life: 10000,
}

export const DRAKE_BOUNDS: Record<keyof DrakeInputs, { min: number; max: number; step: number; label: string }> = {
  rStar: { min: 0.1, max: 10, step: 0.1, label: 'R* star formation rate' },
  fp: { min: 0, max: 1, step: 0.01, label: 'f_p fraction with planets' },
  ne: { min: 0, max: 5, step: 0.1, label: 'n_e habitable planets per system' },
  fl: { min: 0, max: 1, step: 0.01, label: 'f_l fraction where life appears' },
  fi: { min: 0, max: 1, step: 0.01, label: 'f_i fraction with intelligence' },
  fc: { min: 0, max: 1, step: 0.01, label: 'f_c fraction that communicate' },
  life: { min: 1, max: 1000000, step: 1, label: 'L communicative lifetime (years)' },
}

export function clampDrake(input: DrakeInputs): DrakeInputs {
  const next = { ...input }
  for (const key of Object.keys(DRAKE_BOUNDS) as (keyof DrakeInputs)[]) {
    const bound = DRAKE_BOUNDS[key]
    const value = Number(next[key])
    next[key] = Number.isFinite(value) ? Math.min(bound.max, Math.max(bound.min, value)) : DRAKE_DEFAULTS[key]
  }
  return next
}

export function drakeN(input: DrakeInputs): number {
  const safe = clampDrake(input)
  const n = safe.rStar * safe.fp * safe.ne * safe.fl * safe.fi * safe.fc * safe.life
  if (!Number.isFinite(n) || n < 0) return 0
  return n
}

export const SCIENCE_CARDS = [
  { title: 'Earth Extremophiles', stance: 'Confirmed biology on Earth', body: 'Some Earth microbes live in hot springs, deep rock, ice, salt, and acidic water. They show that life can use surprising chemistry. They do not prove life exists elsewhere.' },
  { title: 'Habitable Zones', stance: 'Astronomy model', body: 'A habitable zone is the range around a star where a rocky planet might keep liquid water on its surface, given the right atmosphere. It is a starting filter, not a detection of life.' },
  { title: 'Europa & Enceladus Ocean Moons', stance: 'Strong evidence for subsurface oceans; life unconfirmed', body: 'Europa and Enceladus show evidence of salty oceans under ice. Plumes and chemistry make them important astrobiology targets. No life has been confirmed there.' },
  { title: 'Ancient Mars Lakes', stance: 'Geological evidence; life unconfirmed', body: 'Mars rovers and orbiters have found dried lake beds, river channels, and minerals that formed with water. That shows Mars was once wetter. It does not confirm past or present life.' },
  { title: 'Exoplanets', stance: 'Confirmed planets beyond the solar system', body: 'Thousands of exoplanets are known from transits, radial velocity, and other methods. Some are rocky and near habitable-zone distances. Atmospheres are still hard to measure, and life is unconfirmed.' },
  { title: 'Fermi Paradox', stance: 'Open question', body: 'The Fermi paradox asks why, if life and technology were common, we have not confirmed clear evidence of other civilizations. Proposed answers are hypotheses, not settled facts.' },
]

export const SCIFI_SCENARIOS = [
  { id: 'microbe', title: 'Subsurface microbial biosignature hypothesis', body: 'Fictional scenario: a simulated probe flags a possible biosignature. In this story the team treats it as a hypothesis, not a confirmed discovery.' },
  { id: 'radio', title: 'Curious radio-burst pattern', body: 'Fictional scenario: a radio pattern is flagged for study. The likely natural explanation in this drill is a pulsar, not alien contact.' },
  { id: 'contact', title: 'Peaceful first-contact thought experiment', body: 'Fictional scenario: a calm first-contact drill. No real contact has occurred. The village practices observation, care, and open sharing.' },
]

export const PEACE_PROTOCOL = [
  'Observe first and record what is actually measured.',
  'Prevent biological contamination in both directions.',
  'Share findings openly with the fictional council and study notes.',
  'Communicate calmly, without threats or spectacle.',
]

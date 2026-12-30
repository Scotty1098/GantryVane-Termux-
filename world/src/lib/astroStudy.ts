import { loadJson, saveJson } from './storage'

export const ASTRO_STUDY_NOTE = 'No confirmed extraterrestrial life has been discovered yet. Studying the question means separating verified evidence from hypotheses and unverified claims.'
export const ASTRO_STUDY_KEY = 'fl-astro-study'

export type AstroTopic = {
  id: string
  title: string
  badge: 'Confirmed Fact' | 'Strong Hypothesis' | 'Open Question' | 'Evidence Standard'
  body: string
  question: string
  answer: string
}

export const ASTRO_TOPICS: AstroTopic[] = [
  { id: 'evidence', title: 'Current Evidence Status', badge: 'Confirmed Fact', body: 'No confirmed detection of extraterrestrial life has been made. Astronomy has confirmed planets, moons, organic molecules, and habitable-zone candidates. Those findings are not detections of life.', question: 'Do aliens exist?', answer: 'No confirmed extraterrestrial life has been discovered yet. Scientists study the possibility by separating verified evidence from hypotheses and unverified claims. GantryVane does not claim real alien contact.' },
  { id: 'ingredients', title: 'Ingredients of Life & Extremophiles', badge: 'Confirmed Fact', body: 'Life as studied on Earth uses liquid water, organic chemistry, and energy. Extremophiles show that some Earth organisms live in heat, cold, salt, acid, and deep rock. That widens the search, but it does not prove life elsewhere.', question: 'What do extremophiles tell us?', answer: 'Extremophiles are confirmed Earth organisms that live in harsh conditions. They show life can use surprising chemistry. They are not evidence that alien life has been found.' },
  { id: 'oceans', title: 'Solar System Ocean Worlds & Mars', badge: 'Strong Hypothesis', body: 'Mars shows strong evidence of ancient lakes and rivers. Europa and Enceladus show strong evidence of subsurface oceans. Titan has rich prebiotic chemistry. None of these is a confirmed detection of life.', question: 'Is there life on Mars or Europa?', answer: 'Ancient Mars lakes and subsurface oceans on Europa and Enceladus are strong scientific hypotheses and active research targets. Life there has not been confirmed.' },
  { id: 'exoplanets', title: 'Exoplanets & Biosignatures', badge: 'Strong Hypothesis', body: 'Thousands of confirmed exoplanets are known. Some lie in habitable zones. Atmospheric biosignature gases are a research method, and false positives matter because geology can mimic some signals.', question: 'What is a biosignature?', answer: 'A biosignature is a measurable sign that might be produced by life, such as certain atmospheric gases. Scientists also test non-living explanations, because false positives matter.' },
  { id: 'techno', title: 'Technosignatures & Radio/Optical Searches', badge: 'Open Question', body: 'Searches listen and look across vast distances for unusual radio or optical signals. Silence so far is not proof that no technological life exists, and it is not proof that such life does exist.', question: 'Why have radio searches not found a signal?', answer: 'Radio and optical searches cover only a tiny sample of sky, time, and frequencies. A lack of confirmed signals is an open question, not proof either way.' },
  { id: 'fermi', title: 'The Fermi Paradox', badge: 'Open Question', body: 'The Fermi paradox asks why clear evidence of other civilizations has not been confirmed if they were common. Distances, cosmic timescales, a possible Great Filter, rare complex life, and hard-to-detect signals are hypotheses, not settled answers.', question: 'What is the Fermi paradox?', answer: 'The Fermi paradox is an open question: if technological life were common, why have we not confirmed clear evidence of it? Proposed answers remain hypotheses.' },
  { id: 'uap', title: 'Evaluating UAP & Extraordinary Claims', badge: 'Evidence Standard', body: 'Unusual sightings should be checked with peer review, independent sensors, and ordinary explanations such as drones, balloons, glare, weather, and sensor artifacts. Extraordinary claims need extraordinary evidence. This module rejects hoaxes and cover-up stories.', question: 'How should UAP claims be checked?', answer: 'Check UAP claims with independent sensors, peer review, and ordinary explanations such as drones, balloons, glare, weather, and artifacts. Unverified stories are not confirmed discoveries.' },
]

export function loadAstroStudied(): string[] {
  const saved = loadJson<string[]>(ASTRO_STUDY_KEY, [])
  return Array.isArray(saved) ? saved.filter((id) => ASTRO_TOPICS.some((topic) => topic.id === id)).slice(0, 7) : []
}

export function saveAstroStudied(ids: string[]): void {
  saveJson(ASTRO_STUDY_KEY, ids.filter((id) => ASTRO_TOPICS.some((topic) => topic.id === id)).slice(0, 7))
}

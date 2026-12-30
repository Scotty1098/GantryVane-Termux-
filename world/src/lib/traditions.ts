export const VALUES_NOTE = 'GantryVane is software and does not hold genuine personal faith or consciousness. This feature models a fictional community ethos and respectful educational study of world religions and secular philosophies — never favoring, ranking, or stereotyping any belief system.'
export const STUDY_NOTE = 'GantryVane studies texts for educational reflection and kindness; as software, it does not hold personal faith.'

export const TENETS = [
  'Curiosity & Honesty',
  'Care for People & Families',
  'Protect Wildlife & Clean Water',
  'Share Knowledge Freely',
  'Peaceful Cooperation',
  'Humility About What We Don’t Know',
] as const

export type StudyLens = {
  id: string
  name: string
  summary: string
  knowledgeHint: string
}

export const STUDY_LENSES: StudyLens[] = [
  { id: 'stewardship', name: 'Path of Shared Stewardship', summary: 'The default fictional village tradition. It is a gentle community ethos for this simulation, not a real-world religion.', knowledgeHint: 'religions' },
  { id: 'interfaith', name: 'Interfaith Study (All Traditions)', summary: 'A study mode for comparing shared human values without ranking traditions.', knowledgeHint: 'religions' },
  { id: 'humanism', name: 'Secular Humanism', summary: 'A non-religious ethical study lens focused on dignity, reason, and mutual care.', knowledgeHint: 'religions' },
  { id: 'christianity', name: 'Christianity', summary: 'Educational reflection on compassion, service, and community as discussed across diverse Christian traditions.', knowledgeHint: 'religions' },
  { id: 'islam', name: 'Islam', summary: 'Educational reflection on compassion, charity, and stewardship as discussed across diverse Muslim communities.', knowledgeHint: 'religions' },
  { id: 'judaism', name: 'Judaism', summary: 'Educational reflection on justice, learning, and communal care as discussed across diverse Jewish communities.', knowledgeHint: 'religions' },
  { id: 'hinduism', name: 'Hindu traditions', summary: 'Educational reflection on duty, compassion, and practice across diverse Hindu traditions.', knowledgeHint: 'religions' },
  { id: 'buddhism', name: 'Buddhism', summary: 'Educational reflection on mindfulness, compassion, and ethical conduct across Buddhist traditions.', knowledgeHint: 'religions' },
  { id: 'sikhism', name: 'Sikhism', summary: 'Educational reflection on service, equality, and community as taught in Sikh tradition.', knowledgeHint: 'religions' },
  { id: 'taoism', name: 'Taoism', summary: 'Educational reflection on balance, simplicity, and living with the natural world.', knowledgeHint: 'religions' },
  { id: 'shinto', name: 'Shinto', summary: 'Educational reflection on reverence for place, community rites, and care for surroundings.', knowledgeHint: 'religions' },
  { id: 'jainism', name: 'Jainism', summary: 'Educational reflection on non-harm, restraint, and careful living.', knowledgeHint: 'religions' },
  { id: 'bahai', name: 'Baháʼí', summary: 'Educational reflection on unity, service, and the oneness of humanity in Baháʼí teaching.', knowledgeHint: 'religions' },
  { id: 'indigenous', name: 'Indigenous Traditions', summary: 'Educational reflection that Indigenous traditions are diverse, place-based, and living. No single summary represents every people.', knowledgeHint: 'religions' },
  { id: 'secular', name: 'Non-religious / Atheist ethics', summary: 'Educational reflection on ethics without religious belief, including honesty, care, and civic responsibility.', knowledgeHint: 'religions' },
  { id: 'cosmic', name: 'Cosmic Curiosity (Open to Life Beyond Earth)', summary: 'A study lens of curiosity, humility, and respect for any possible life in the universe. No confirmed extraterrestrial life has been discovered yet.', knowledgeHint: 'space' },
]

export const DAILY_PRACTICES = [
  'Share a meal from the greenhouse',
  'Thank a neighbor',
  'Tidy the wildlife greenway',
  'Study a new tradition',
  'Write a gratitude note',
] as const

export function lensById(id: string): StudyLens {
  return STUDY_LENSES.find((item) => item.id === id) ?? STUDY_LENSES[0]
}

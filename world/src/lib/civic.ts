import { loadJson, saveJson, uid } from './storage'
import { stageFor, type Resident, type WorldSave } from './worldModel'
import { autoSaveNote, recordEvent } from './aiLog'

export const CIVIC_BANNER = 'Fictional simulated village government for world-building & civic learning — not a real government, legal authority, or official agency. Never impersonates U.S. government, military, or law enforcement.'

export const MODELS = [
  'Town Hall Circle',
  'Elected Stewardship Council',
  'Research & Safety Assembly',
  'Eco-City Representative Charter',
  'Inter-Region Orbital Charter',
] as const

export type CivicModel = (typeof MODELS)[number]

export type Proposal = {
  id: string
  title: string
  status: 'open' | 'enacted' | 'archived'
  votes: Record<string, { choice: 'Yes' | 'No' | 'Abstain'; reason: string }>
}

export type AllyStatus = 'Ally' | 'Partner' | 'Neutral' | 'Tense (Fictional Scenario)'

export type Ally = {
  id: string
  name: string
  status: AllyStatus
  strength: number
  note: string
  lat: number
  lon: number
}

export type CivicState = {
  model: CivicModel
  autoEvolve: boolean
  reason: string
  charter: string
  seats: { seat: string; holder: string; note: string }[]
  proposals: Proposal[]
  budget: Record<string, number>
  allies: Ally[]
  civicRate: number
}

export const GOVERNANCE_SYSTEMS = [
  { name: 'Town Hall / Direct Council', checks: 'Neighbors review decisions together.', transparency: 'Meetings and notes stay visible.', press: 'Local notices are open.', participation: 'Any resident may speak.', accountability: 'The circle can revisit a decision.' },
  { name: 'Representative Democracy', checks: 'Elected stewards face regular review.', transparency: 'Votes and reasons are recorded.', press: 'Public notes can question a proposal.', participation: 'Residents elect and petition.', accountability: 'Stewards can be replaced.' },
  { name: 'Parliamentary / Mixed', checks: 'A council and a reviewing steward share power.', transparency: 'Charter drafts are published.', press: 'Debate is recorded.', participation: 'Committees hear residents.', accountability: 'A fair-review seat can send a bill back.' },
  { name: 'Oligarchy', checks: 'A small group holds most decisions.', transparency: 'Records may be partial.', press: 'Public questions are limited.', participation: 'Most residents have little voice.', accountability: 'Review depends on the few in charge.' },
  { name: 'Dictatorship / Authoritarian Rule', checks: 'One leader concentrates power.', transparency: 'Decisions may be closed.', press: 'Independent reporting is restricted.', participation: 'Residents have little safe voice.', accountability: 'There is weak peaceful review.' },
] as const

export function starterAllies(): Ally[] {
  return [
    { id: 'sunridge', name: 'Sunridge Collective', status: 'Ally', strength: 72, note: 'Fictional solar-sharing council.', lat: 12.2, lon: -48.4 },
    { id: 'coastal', name: 'Coastal Research Pact', status: 'Partner', strength: 64, note: 'Fictional ocean-science partners.', lat: -8.4, lon: -22.1 },
    { id: 'greenbelt', name: 'Greenbelt Wildlife Alliance', status: 'Ally', strength: 70, note: 'Fictional habitat corridor partners.', lat: 22.8, lon: -40.6 },
    { id: 'orbital', name: 'Orbital Open-Science Hub', status: 'Partner', strength: 58, note: 'Fictional open-science station council.', lat: 4.1, lon: -28.8 },
    { id: 'ironport', name: 'Ironport Directorate', status: 'Tense (Fictional Scenario)', strength: 28, note: 'Clearly fictional authoritarian single-leader regime. Not a real country or person. The village practices peaceful diplomacy only.', lat: -18.6, lon: -55.2 },
  ]
}

const CIVIC_KEY = 'fl-civic'
export const BUDGET_KEYS = ['Solar & Energy', 'Library & Science', 'Wildlife & Parks', 'Space & Exploration', 'Emergency Reserve', 'Community Safety'] as const
export const SAFETY_PROPOSAL = 'Community safety check-ins and neighbor mediation'
export const NEIGHBORHOOD_PROPOSALS = ['Add Solar Lamps in Cedar Creek', 'Plant Greenway Trees in Sunridge Commons'] as const
export const LIFE_PROPOSALS = ['Restaurant hygiene check for fictional dining spots', 'Park and trail maintenance', 'Paws Park water station check', 'Road maintenance on Brightvane Way and Route BV-1'] as const
export const LANDSCAPE_PROPOSALS = ['Schedule fictional bridge inspection', 'Highvane Peaks trail maintenance'] as const
export const AIR_PROPOSALS = ['Brightvane Regional Airport maintenance check', 'Quarryfen hub gate lounge expansion study'] as const
export const SPACEPORT_PROPOSALS = ['VaneOrbit Spaceport buffer-zone check', 'VaneOrbit Spaceport viewing-park expansion study'] as const

export function modelForStage(stageIndex: number): CivicModel {
  return MODELS[Math.max(0, Math.min(MODELS.length - 1, stageIndex))]
}

export function draftCharter(worldName: string, model: CivicModel): string {
  return [
    `${worldName} Village Charter`,
    `Governance model: ${model}`,
    '',
    'Preamble: This fictional charter helps the simulated village practice clear, kind civic habits.',
    'Shared Community Rights: Residents may speak, propose ideas, and ask for a fair review.',
    'Transparency & Honesty Principle: Simulated roles are labeled as local fiction, not real authority.',
    'Wildlife & Habitat Protection: Park, water, and pet habitats stay part of village planning.',
    'Safe Energy/Engineering Standards: Energy ideas stay educational and safety-first.',
    'Peaceful Globe & Space Exploration: Travel notes stay simulated and educational.',
    'Checks & Balances: A Fair-Review Steward can ask the council to revisit a proposal.',
    'Amendment Rule: The charter can be revised and saved again in this browser.',
  ].join('\n')
}

export function defaultCivic(world: WorldSave): CivicState {
  const stage = stageFor(world.progress.xp)
  const model = modelForStage(stage.index)
  return {
    model,
    autoEvolve: true,
    reason: `Chose ${model} because the settlement stage is ${stage.name}.`,
    charter: draftCharter(world.name, model),
    seats: [],
    proposals: starterProposals(),
    budget: { 'Solar & Energy': 22, 'Library & Science': 18, 'Wildlife & Parks': 18, 'Space & Exploration': 16, 'Emergency Reserve': 14, 'Community Safety': 12 },
    allies: starterAllies(),
    civicRate: 12,
  }
}

function starterProposals(): Proposal[] {
  return [
    'EV charging and bike-lane safety',
    'Rooftop solar and battery storage expansion',
    'Community greenhouse produce sharing',
    'Greenway wildlife corridor',
    'Quiet hours near library plaza',
    'Fiber and open-knowledge hub upgrades',
    'Optional progressive virtual civic contribution',
    SAFETY_PROPOSAL,
    ...NEIGHBORHOOD_PROPOSALS,
    ...LIFE_PROPOSALS,
    ...LANDSCAPE_PROPOSALS,
    ...AIR_PROPOSALS,
    ...SPACEPORT_PROPOSALS,
  ].map((title) => ({ id: uid('prop'), title, status: 'open' as const, votes: {} }))
}

export function loadCivic(world: WorldSave): CivicState {
  const saved = loadJson<CivicState | null>(CIVIC_KEY, null)
  if (!saved || !MODELS.includes(saved.model) || typeof saved.charter !== 'string') return defaultCivic(world)
  const budget = { ...(saved.budget ?? {}) }
  if (typeof budget['Community Safety'] !== 'number') {
    const donor = ['Emergency Reserve', 'Space & Exploration', 'Wildlife & Parks', 'Library & Science', 'Solar & Energy']
      .sort((a, b) => (budget[b] ?? 0) - (budget[a] ?? 0))[0]
    const take = Math.min(10, Math.max(0, budget[donor] ?? 0))
    budget[donor] = (budget[donor] ?? 0) - take
    budget['Community Safety'] = take
  }
  const withSafety = saved.proposals?.some((item) => item.title === SAFETY_PROPOSAL)
    ? saved.proposals
    : [{ id: uid('prop'), title: SAFETY_PROPOSAL, status: 'open' as const, votes: {} }, ...(saved.proposals ?? [])]
  const withNeighborhoods = NEIGHBORHOOD_PROPOSALS.reduce((list, title) => (
    list.some((item) => item.title === title) ? list : [{ id: uid('prop'), title, status: 'open' as const, votes: {} }, ...list]
  ), withSafety)
  const withLife = LIFE_PROPOSALS.reduce((list, title) => (
    list.some((item) => item.title === title) || list.length >= 30 ? list : [{ id: uid('prop'), title, status: 'open' as const, votes: {} }, ...list]
  ), withNeighborhoods)
  const withLandscape = LANDSCAPE_PROPOSALS.reduce((list, title) => (
    list.some((item) => item.title === title) || list.length >= 30 ? list : [{ id: uid('prop'), title, status: 'open' as const, votes: {} }, ...list]
  ), withLife)
  const withAir = AIR_PROPOSALS.reduce((list, title) => (
    list.some((item) => item.title === title) || list.length >= 30 ? list : [{ id: uid('prop'), title, status: 'open' as const, votes: {} }, ...list]
  ), withLandscape)
  const proposals = SPACEPORT_PROPOSALS.reduce((list, title) => (
    list.some((item) => item.title === title) || list.length >= 30 ? list : [{ id: uid('prop'), title, status: 'open' as const, votes: {} }, ...list]
  ), withAir)
  return {
    ...saved,
    budget,
    proposals,
    allies: saved.allies?.length ? saved.allies : starterAllies(),
    civicRate: typeof saved.civicRate === 'number' ? saved.civicRate : 12,
  }
}

export function saveCivic(state: CivicState): void {
  saveJson(CIVIC_KEY, state)
}

export function assignSeats(world: WorldSave): CivicState['seats'] {
  const holders = ['GantryVane', ...world.residents.map((item) => item.name)]
  const seats = [
    ['Civic Coordinator', 'Keeps the fictional meeting agenda and records decisions.'],
    ['Council Representative', 'Brings resident ideas to the simulated council.'],
    ['Fair-Review Steward', 'Checks that a proposal was discussed before it is enacted.'],
    ['Wildlife & Energy Advocate', 'Speaks for habitat tiles and safe sample energy.'],
    ['Virtual Resource Treasurer', 'Tracks fictional Virtual Civic Points only.'],
  ] as const
  return seats.map((seat, index) => ({
    seat: seat[0],
    holder: holders[index % holders.length],
    note: seat[1],
  }))
}

export function voteReason(resident: Resident | { name: string; role: string }, title: string, choice: 'Yes' | 'No' | 'Abstain'): string {
  if (choice === 'Abstain') return `${resident.name} abstained to hear more detail first.`
  if (choice === 'No') return `${resident.name} voted No because the proposal needs a smaller first step.`
  return `${resident.name} voted Yes because ${title.toLowerCase()} fits the ${resident.role.toLowerCase()} role.`
}

export function enactProposal(state: CivicState, id: string): CivicState {
  const proposals = state.proposals.map((item) => (item.id === id ? { ...item, status: 'enacted' as const } : item))
  const enacted = proposals.find((item) => item.id === id)
  if (enacted) {
    recordEvent('Civic', 'Council', `Enacted bylaw: ${enacted.title}`)
    autoSaveNote(`Bylaw: ${enacted.title}`, `The fictional village council enacted: ${enacted.title}. This is simulated civic learning, not real law.`, 'Village & Jobs', 'village')
  }
  return { ...state, proposals }
}

export function civicProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'Civic data is not valid.'
  const civic = value as Record<string, unknown>
  if (!MODELS.includes(civic.model as CivicModel)) return 'Civic model is not valid.'
  if (typeof civic.charter !== 'string' || civic.charter.length > 4000) return 'Charter text is not valid.'
  if (!Array.isArray(civic.proposals) || civic.proposals.length > 30) return 'Proposal list is not valid.'
  return ''
}

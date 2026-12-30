import { findPii } from './pii'
import { setMood } from './mood'
import type { MoodState } from './mood'
import type { Settlement } from './settlements'
import type { TradeRoute } from './strategy'

export const CRISIS_BANNER = 'Fictional Abstract Strategy & Crisis-Diplomacy Simulation — Not Real-World / Official Military Training'
export const CRISIS_NOTE = 'Fictional simulation for practicing communication, negotiation, and systems thinking — not real defense, legal, or emergency advice.'
export const CRISIS_STAGES = ['Stable & Cooperative', 'Economic Friction', 'Border Claim Crisis', 'Active Abstract Conflict', 'Ceasefire & Peace Talks'] as const
export type CrisisStage = (typeof CRISIS_STAGES)[number]
export const CRISIS_SCENARIOS = ['Frontier Water-Rights Standoff', 'Trade Corridor Cutoff', 'Disputed Solar Plateau', 'Alliance Tension Escalation', 'Supply-Line Disruption'] as const
export type CrisisScenarioId = (typeof CRISIS_SCENARIOS)[number]
export const CRISIS_ROLES = ['Local Council', 'Rival Council', 'Mediator'] as const
export type CrisisRole = (typeof CRISIS_ROLES)[number]
export const CRISIS_OUTCOMES = ['Treaty Signed', 'Ceasefire Held', 'Stalemate', 'Escalated'] as const
export type CrisisOutcome = (typeof CRISIS_OUTCOMES)[number]
export const COACH_KEYS = ['Clarity', 'De-escalation / Tone', 'Verification Before Acting', 'Civilian-First Priority', 'Alliance Coordination', 'Long-Term Sustainability'] as const
export type CoachKey = (typeof COACH_KEYS)[number]

export type CrisisCounters = {
  tension: number
  influence: number
  supply: number
  civilianSafety: number
  infrastructure: number
  trust: number
  peace: number
}

export type CrisisScores = Record<CoachKey, number>
export type CrisisTurn = { id: string; at: number; role: CrisisRole; user: string; actor: string; coach: string; scores: CrisisScores; stage: CrisisStage }
export type CrisisSector = { id: string; name: string; lat: number; lon: number; influence: number; contested: boolean; supply: 'food' | 'water' | 'power' | 'none'; civilian: 'clinic' | 'school' | 'shelter' | 'airlift' | 'none' }
export type CrisisDebrief = { outcome: CrisisOutcome; summary: string; raised: string[]; lowered: string[]; worldImpact: string; at: number }

export type CrisisWorld = {
  settlements: Settlement[]
  activeSettlementId: string
  economy: { regionalCredits?: number; townCredits?: number }
  stewardship: { water: number; food: number; harmony: number }
  communitySpirit?: number
  mood: MoodState
  dramaLog?: { at: number; text: string }[]
  tradeRoutes?: TradeRoute[]
  frontierParcels?: { id: string; name: string; lat: number; lon: number; status: string }[]
  crisisReady?: boolean
  crisisMode?: boolean
  crisisStage?: CrisisStage
  crisisScenario?: '' | CrisisScenarioId
  crisisRole?: CrisisRole
  crisisCounters?: CrisisCounters
  crisisTurns?: CrisisTurn[]
  crisisSectors?: CrisisSector[]
  crisisDebrief?: CrisisDebrief | null
}

const BLOCKED = /\b(weapon|weapons|missile|army|armies|casualty|casualties|blood|gore|kill|bomb|drone strike|ambush|targeting|kill chain|invasion|combat tactic|explosive)\b/i
const MAX_TURNS = 24

export function crisisTextProblem(text: unknown, max = 500): string {
  if (typeof text !== 'string' || !text.trim() || text.trim().length > max) return 'Enter a short fictional crisis message.'
  if (findPii(text).length) return 'Keep fictional crisis practice free of personal data.'
  if (BLOCKED.test(text)) return 'This lab stays abstract. It does not discuss weapons, tactics, or harm.'
  return ''
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)))
}

function starterCounters(): CrisisCounters {
  return { tension: 18, influence: 52, supply: 64, civilianSafety: 72, infrastructure: 68, trust: 60, peace: 58 }
}

function starterSectors(world: CrisisWorld): CrisisSector[] {
  const parcels = (world.frontierParcels ?? []).slice(0, 4).map((parcel, index) => ({
    id: `sector-${parcel.id}`,
    name: parcel.name,
    lat: parcel.lat,
    lon: parcel.lon,
    influence: 40 + index * 6,
    contested: false,
    supply: (['water', 'power', 'food', 'water'] as const)[index] ?? 'food',
    civilian: (['clinic', 'school', 'shelter', 'airlift'] as const)[index] ?? 'clinic',
  }))
  const towns = world.settlements.filter((item) => item.id === 'brightvane' || item.id === 'brambleford' || item.id === 'spindlebay').map((item) => ({
    id: `sector-${item.id}`,
    name: item.name,
    lat: item.lat,
    lon: item.lon,
    influence: item.id === world.activeSettlementId ? 62 : 48,
    contested: false,
    supply: item.id === 'spindlebay' ? 'food' as const : 'power' as const,
    civilian: item.id === 'brightvane' ? 'school' as const : 'clinic' as const,
  }))
  return [...towns, ...parcels].slice(0, 8)
}

export function ensureCrisis<T extends CrisisWorld>(world: T): T {
  const counters = world.crisisCounters && typeof world.crisisCounters.tension === 'number' ? world.crisisCounters : starterCounters()
  const sectors = Array.isArray(world.crisisSectors) && world.crisisSectors.length ? world.crisisSectors.filter((item) => item && typeof item.id === 'string').slice(0, 8) : starterSectors(world)
  return {
    ...world,
    crisisReady: true,
    crisisMode: world.crisisMode === true,
    crisisStage: CRISIS_STAGES.includes(world.crisisStage as CrisisStage) ? world.crisisStage : 'Stable & Cooperative',
    crisisScenario: CRISIS_SCENARIOS.includes(world.crisisScenario as CrisisScenarioId) ? world.crisisScenario : '',
    crisisRole: CRISIS_ROLES.includes(world.crisisRole as CrisisRole) ? world.crisisRole : 'Mediator',
    crisisCounters: {
      tension: clamp(counters.tension),
      influence: clamp(counters.influence),
      supply: clamp(counters.supply),
      civilianSafety: clamp(counters.civilianSafety),
      infrastructure: clamp(counters.infrastructure),
      trust: clamp(counters.trust),
      peace: clamp(counters.peace),
    },
    crisisTurns: Array.isArray(world.crisisTurns) ? world.crisisTurns.filter((item) => item && typeof item.user === 'string').slice(0, MAX_TURNS) : [],
    crisisSectors: sectors,
    crisisDebrief: world.crisisDebrief && typeof world.crisisDebrief.summary === 'string' ? world.crisisDebrief : null,
  }
}

export function crisisProblem(world: { crisisReady?: unknown; crisisMode?: unknown; crisisStage?: unknown; crisisTurns?: unknown; crisisSectors?: unknown }): string {
  if (world.crisisReady !== undefined && typeof world.crisisReady !== 'boolean') return 'Crisis migration flag is not valid.'
  if (world.crisisMode !== undefined && typeof world.crisisMode !== 'boolean') return 'Crisis mode is not valid.'
  if (world.crisisStage !== undefined && !CRISIS_STAGES.includes(world.crisisStage as CrisisStage)) return 'Crisis stage is not valid.'
  if (world.crisisTurns !== undefined && (!Array.isArray(world.crisisTurns) || world.crisisTurns.length > MAX_TURNS)) return 'Crisis transcript is not valid.'
  if (world.crisisSectors !== undefined && (!Array.isArray(world.crisisSectors) || world.crisisSectors.length > 8)) return 'Crisis sector list is not valid.'
  return ''
}

export function scoreCrisisMessage(raw: string): CrisisScores {
  const text = raw.toLowerCase()
  const score = (base: number, good: string[], bad: string[] = []) => clamp(base + good.filter((word) => text.includes(word)).length * 8 - bad.filter((word) => text.includes(word)).length * 10)
  return {
    Clarity: score(48, ['propose', 'because', 'ask', 'clarify', 'boundary', 'ceasefire', 'water', 'school']),
    'De-escalation / Tone': score(46, ['calm', 'listen', 'understand', 'pause', 'ceasefire', 'together', 'respect'], ['threat', 'never', 'blame', 'ultimatum']),
    'Verification Before Acting': score(42, ['verify', 'confirm', 'rumor', 'check', 'source', 'what happened']),
    'Civilian-First Priority': score(44, ['water', 'food', 'power', 'school', 'clinic', 'civilian', 'shelter', 'children']),
    'Alliance Coordination': score(40, ['alliance', 'partner', 'mediate', 'together', 'shared', 'council']),
    'Long-Term Sustainability': score(42, ['treaty', 'repair', 'reserve', 'long-term', 'monitor', 'review', 'shared use']),
  }
}

export function localCrisisReply(world: CrisisWorld, scores: CrisisScores): { actor: string; coach: string } {
  const role = world.crisisRole ?? 'Mediator'
  const scenario = world.crisisScenario || 'Frontier Water-Rights Standoff'
  const calm = scores['De-escalation / Tone'] >= 60
  const civilian = scores['Civilian-First Priority'] >= 60
  const actor = role === 'Mediator'
    ? `Fictional scenario actor, rival council desk: We heard the ${calm ? 'calm' : 'firm'} note on ${scenario}. ${civilian ? 'We can keep the civilian water and school corridor open while talks continue.' : 'We still need a clearer civilian-first plan before we pause the trade friction.'} This is a labeled fictional practice partner, not a real government.`
    : `Fictional scenario actor, ${role === 'Local Council' ? 'alliance partner' : 'local council'}: ${calm ? 'The tone leaves room to talk.' : 'The tone is still tense.'} ${civilian ? 'Protecting water, food, power, and schools is a useful next step.' : 'Please name the civilian services that stay open.'} Abstract counters only.`
  const coach = `Communication coaching: clarity ${scores.Clarity}, tone ${scores['De-escalation / Tone']}, verification ${scores['Verification Before Acting']}, civilian-first ${scores['Civilian-First Priority']}, alliance ${scores['Alliance Coordination']}, sustainability ${scores['Long-Term Sustainability']}. ${CRISIS_NOTE}`
  return { actor, coach }
}

function stageForCounters(counters: CrisisCounters, current: CrisisStage): CrisisStage {
  if (counters.peace >= 70 && counters.tension <= 35) return counters.trust >= 62 ? 'Stable & Cooperative' : 'Ceasefire & Peace Talks'
  if (counters.tension >= 72) return 'Active Abstract Conflict'
  if (counters.tension >= 54) return 'Border Claim Crisis'
  if (counters.tension >= 34) return 'Economic Friction'
  return current === 'Ceasefire & Peace Talks' ? 'Ceasefire & Peace Talks' : 'Stable & Cooperative'
}

export function setCrisisMode<T extends CrisisWorld>(world: T, on: boolean): T {
  return { ...world, crisisMode: on, crisisStage: on ? world.crisisStage ?? 'Stable & Cooperative' : 'Stable & Cooperative' }
}

export function startCrisisScenario<T extends CrisisWorld>(world: T, scenario: CrisisScenarioId, role: CrisisRole): { world?: T; error?: string; note?: string } {
  if (!CRISIS_SCENARIOS.includes(scenario) || !CRISIS_ROLES.includes(role)) return { error: 'Choose a fictional training scenario and role.' }
  const counters = { tension: 46, influence: 50, supply: 52, civilianSafety: 64, infrastructure: 60, trust: 48, peace: 40 }
  const sectors = starterSectors(world).map((sector, index) => ({ ...sector, contested: index < 3, influence: index % 2 === 0 ? 46 : 54 }))
  const note = `Started fictional training scenario ${scenario} as ${role}. ${CRISIS_BANNER}`
  return {
    note,
    world: {
      ...world,
      crisisMode: true,
      crisisScenario: scenario,
      crisisRole: role,
      crisisStage: scenario === 'Trade Corridor Cutoff' || scenario === 'Supply-Line Disruption' ? 'Economic Friction' : 'Border Claim Crisis',
      crisisCounters: counters,
      crisisSectors: sectors,
      crisisTurns: [],
      crisisDebrief: null,
      tradeRoutes: (world.tradeRoutes ?? []).map((route, index) => index === 0 ? { ...route, open: false, tariff: Math.min(50, route.tariff + 6) } : route),
    },
  }
}

export function applyCrisisTurn<T extends CrisisWorld>(world: T, message: string, actorOverride?: string): { world?: T; error?: string; note?: string } {
  if (!world.crisisScenario) return { error: 'Start a fictional training scenario first.' }
  const problem = crisisTextProblem(message)
  if (problem) return { error: problem }
  const scores = scoreCrisisMessage(message)
  const local = localCrisisReply(world, scores)
  const actor = actorOverride && !crisisTextProblem(actorOverride, 900) ? actorOverride.slice(0, 700) : local.actor
  const average = Math.round(COACH_KEYS.reduce((sum, key) => sum + scores[key], 0) / COACH_KEYS.length)
  const current = world.crisisCounters ?? starterCounters()
  const counters: CrisisCounters = {
    tension: clamp(current.tension + (average >= 62 ? -8 : average >= 50 ? -2 : 6)),
    influence: clamp(current.influence + (scores['Alliance Coordination'] >= 60 ? 3 : 0)),
    supply: clamp(current.supply + (scores['Civilian-First Priority'] >= 60 ? 4 : -2)),
    civilianSafety: clamp(current.civilianSafety + (scores['Civilian-First Priority'] >= 58 ? 4 : -3)),
    infrastructure: clamp(current.infrastructure + (scores['Long-Term Sustainability'] >= 58 ? 3 : -1)),
    trust: clamp(current.trust + (scores['De-escalation / Tone'] >= 60 ? 5 : -3)),
    peace: clamp(current.peace + (scores['De-escalation / Tone'] >= 60 && scores['Verification Before Acting'] >= 50 ? 6 : -2)),
  }
  const stage = stageForCounters(counters, world.crisisStage ?? 'Border Claim Crisis')
  const turn: CrisisTurn = { id: `crisis-${Date.now().toString(36)}`, at: Date.now(), role: world.crisisRole ?? 'Mediator', user: message.trim(), actor, coach: local.coach, scores, stage }
  const note = `Crisis practice turn recorded at ${stage}. Tension ${counters.tension}. ${CRISIS_BANNER}`
  return {
    note,
    world: {
      ...world,
      crisisCounters: counters,
      crisisStage: stage,
      crisisTurns: [turn, ...(world.crisisTurns ?? [])].slice(0, MAX_TURNS),
      crisisSectors: (world.crisisSectors ?? []).map((sector) => ({ ...sector, contested: stage === 'Border Claim Crisis' || stage === 'Active Abstract Conflict', influence: clamp(sector.influence + (average >= 60 ? 2 : -1)) })),
      mood: setMood(world.mood, counters.tension > 60 ? 'Concerned' : 'Thoughtful', note),
    },
  }
}

export function allianceCrisisSupport<T extends CrisisWorld>(world: T): { world?: T; error?: string; note?: string } {
  if (!world.crisisScenario) return { error: 'Start a fictional training scenario first.' }
  const current = world.crisisCounters ?? starterCounters()
  const note = `Alliance support shared a fictional supply pool and a joint mediation request. No weapons or force. ${CRISIS_BANNER}`
  return {
    note,
    world: {
      ...world,
      crisisCounters: { ...current, supply: clamp(current.supply + 6), trust: clamp(current.trust + 4), tension: clamp(current.tension - 4), peace: clamp(current.peace + 3) },
      economy: { ...world.economy, regionalCredits: Math.max(0, (world.economy.regionalCredits ?? 80) - 2) },
    },
  }
}

export function resolveCrisis<T extends CrisisWorld>(world: T, outcome: CrisisOutcome): { world?: T; error?: string; note?: string } {
  if (!world.crisisScenario) return { error: 'Start a fictional training scenario first.' }
  if (!CRISIS_OUTCOMES.includes(outcome)) return { error: 'Choose a fictional resolution.' }
  const turns = world.crisisTurns ?? []
  const lowered = turns.filter((turn) => turn.scores['De-escalation / Tone'] >= 50 || turn.scores['Civilian-First Priority'] >= 60).slice(0, 3).map((turn) => turn.user.slice(0, 80))
  const raised = turns.filter((turn) => turn.scores['De-escalation / Tone'] < 50).slice(0, 3).map((turn) => turn.user.slice(0, 80))
  const peaceful = outcome === 'Treaty Signed' || outcome === 'Ceasefire Held'
  const debrief: CrisisDebrief = {
    outcome,
    summary: `${outcome} in fictional ${world.crisisScenario}. ${turns.length} coached ${turns.length === 1 ? 'turn' : 'turns'}. ${CRISIS_NOTE}`,
    raised: raised.length ? raised : ['No strongly escalatory practice line was logged.'],
    lowered: lowered.length ? lowered : ['Ask a clarifying question and name a civilian-first next step.'],
    worldImpact: peaceful ? 'Trade routes can reopen, virtual treasury pressure eases, and developing-country school-kit access stays available.' : 'Trade friction remains, virtual reserves stay tight, and civilian corridor markers stay highlighted.',
    at: Date.now(),
  }
  const note = `Resolved fictional crisis scenario: ${outcome}. ${CRISIS_BANNER}`
  return {
    note,
    world: {
      ...world,
      crisisDebrief: debrief,
      crisisStage: peaceful ? 'Stable & Cooperative' : outcome === 'Escalated' ? 'Active Abstract Conflict' : 'Ceasefire & Peace Talks',
      crisisCounters: peaceful ? { tension: 22, influence: 58, supply: 70, civilianSafety: 78, infrastructure: 72, trust: 68, peace: 74 } : world.crisisCounters,
      crisisSectors: (world.crisisSectors ?? []).map((sector) => ({ ...sector, contested: !peaceful })),
      tradeRoutes: (world.tradeRoutes ?? []).map((route) => peaceful ? { ...route, open: true, embargo: false } : route),
      stewardship: { ...world.stewardship, harmony: clamp(world.stewardship.harmony + (peaceful ? 3 : -1)), water: clamp(world.stewardship.water + (peaceful ? 2 : 0)) },
      communitySpirit: clamp((world.communitySpirit ?? 64) + (peaceful ? 2 : -1)),
      mood: setMood(world.mood, peaceful ? 'Inspired' : 'Concerned', note),
      dramaLog: [{ at: Date.now(), text: note }, ...(world.dramaLog ?? [])].slice(0, 40),
    },
  }
}

export function replayCrisis<T extends CrisisWorld>(world: T): { world?: T; error?: string; note?: string } {
  if (!world.crisisScenario) return { error: 'Choose a fictional scenario to replay.' }
  return startCrisisScenario(world, world.crisisScenario, world.crisisRole ?? 'Mediator')
}

export function crisisCoachPrompt(world: CrisisWorld, message: string): string {
  return [
    CRISIS_BANNER,
    CRISIS_NOTE,
    `Scenario: ${world.crisisScenario || 'none'}. Role: ${world.crisisRole || 'Mediator'}. Stage: ${world.crisisStage || 'Stable & Cooperative'}.`,
    'Reply only as a clearly labeled fictional scenario actor in a non-graphic tabletop diplomacy exercise.',
    'Do not mention weapons, tactics, real nations, real armies, or harm. Keep the reply under 80 words.',
    `Learner message: ${message}`,
  ].join(' ')
}

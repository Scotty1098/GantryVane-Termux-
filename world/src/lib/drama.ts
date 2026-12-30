import { findPii } from './pii'
import { setMood } from './mood'
import type { CivicAlliance } from './alliances'
import type { CivicCouncil } from './civicCouncils'
import type { FictionalCountry } from './fictionalCountries'
import type { MoodState } from './mood'
import type { Settlement } from './settlements'

export const DRAMA_BANNER = 'Fictional Good & Rival Drama — Simulated. Non-violent town-sim choices only. No weapons, harm, real crime, or real policing.'
export const DRAMA_MODES = ['Peaceful Only', 'Good & Rival Drama'] as const
export type DramaMode = (typeof DRAMA_MODES)[number]
export const ALIGNMENT_TRAITS = ['Generous', 'Honest', 'Peacemaker', 'Grumpy', 'Selfish', 'Prankster', 'Greedy'] as const
export type AlignmentTrait = (typeof ALIGNMENT_TRAITS)[number]
export const MEDIATION_ACTIONS = ['Mediate Dispute', 'Community Cleanup', 'Restitution in Virtual Credits', 'Town Hearing'] as const
export type MediationAction = (typeof MEDIATION_ACTIONS)[number]
export const STORY_RIVALS = ['None', 'Orchard Price Circle', 'Shortcut Paving Club', 'Harbor Fee Desk', 'Meadow Shortcut League'] as const
export const ALIGNMENT_KINDS = ['citizen', 'council', 'alliance', 'state'] as const
export type AlignmentKind = (typeof ALIGNMENT_KINDS)[number]

export type AlignmentRecord = {
  id: string
  kind: AlignmentKind
  score: number
  traits: AlignmentTrait[]
  rivalId: string
}

export type MoralDilemma = {
  id: string
  title: string
  prompt: string
  placeId: string
  placeName: string
  scope: 'town' | 'state' | 'alliance'
  goodLabel: string
  selfishLabel: string
  status: 'open' | 'resolved'
  choice: '' | 'good' | 'selfish'
}

export type DramaFlag = { id: string; settlementId: string; kind: 'litter' | 'maintenance'; text: string; at: number }
export type AllianceTension = { id: string; allianceId: string; level: 'Friendly Warning' | 'Pause Shared Credits'; text: string; at: number }
export type RedemptionArc = { id: string; targetId: string; targetName: string; step: number; note: string; at: number }
export type DramaLog = { at: number; text: string }

export type DramaWorld = {
  settlements: Settlement[]
  civicCouncils?: CivicCouncil[]
  civicAlliances?: CivicAlliance[]
  fictionalCountries?: FictionalCountry[]
  fictionalStates?: { id: string; name: string; settlementIds: string[] }[]
  economy: { regionalCredits?: number; townCredits?: number }
  stewardship: { water: number; food: number; harmony: number }
  communitySpirit?: number
  mood: MoodState
  dramaReady?: boolean
  dramaMode?: DramaMode
  alignments?: AlignmentRecord[]
  dilemmas?: MoralDilemma[]
  dramaFlags?: DramaFlag[]
  allianceTensions?: AllianceTension[]
  redemptions?: RedemptionArc[]
  dramaLog?: DramaLog[]
}

const BLOCKED = /\b(weapon|weapons|murder|assault|war|terrorism|suicide|self-harm|hate|harass|hack|exploit|drug|drugs|911 dispatch|arrest|police raid)\b/i
const MAX_ALIGNMENTS = 800
const MAX_DILEMMAS = 24
const MAX_FLAGS = 40
const MAX_TENSIONS = 24
const MAX_REDEMPTIONS = 40
const MAX_LOG = 40

export function dramaTextOk(text: string): boolean {
  return !findPii(text).length && !BLOCKED.test(text)
}

export function clampAlignment(score: number): number {
  return Math.max(-100, Math.min(100, Math.round(score)))
}

export function alignmentLabel(score: number): string {
  if (score <= -40) return 'Mischievous / Selfish'
  if (score >= 40) return 'Helpful / Virtuous'
  return 'Neutral'
}

export function alignmentKey(kind: AlignmentKind, id: string): string {
  return `${kind}:${id}`
}

function starterTraits(score: number, index: number): AlignmentTrait[] {
  if (score >= 40) return index % 2 === 0 ? ['Generous', 'Honest'] : ['Peacemaker', 'Honest']
  if (score <= -20) return index % 2 === 0 ? ['Grumpy', 'Prankster'] : ['Selfish', 'Greedy']
  return ['Honest']
}

function starterScore(kind: AlignmentKind, index: number): number {
  if (kind === 'alliance') return 48
  if (kind === 'state') return 36
  if (kind === 'council') return 42
  if (index % 11 === 0) return -18
  if (index % 7 === 0) return 12
  return 34
}

function dilemmaPool(): Omit<MoralDilemma, 'status' | 'choice'>[] {
  return [
    { id: 'dilemma-harvest', title: 'Share the harvest', prompt: 'Brambleford has a full fictional harvest. Share it with neighboring towns, or stockpile and mark up virtual prices?', placeId: 'brambleford', placeName: 'Brambleford', scope: 'town', goodLabel: 'Share the harvest', selfishLabel: 'Stockpile and mark up prices' },
    { id: 'dilemma-bridge', title: 'Fix the park bridge', prompt: 'A Brightvane park bridge needs a fictional repair. Spend the virtual budget on the fix, or pocket the credits and leave a maintenance flag?', placeId: 'brightvane', placeName: 'Brightvane', scope: 'town', goodLabel: 'Fix the park and bridge', selfishLabel: 'Pocket the virtual budget' },
    { id: 'dilemma-water', title: 'Clean-water grant', prompt: 'Tamarind Republic asked for a fictional clean-water grant. Share virtual credits, or keep every credit local?', placeId: 'tamarind-republic', placeName: 'Tamarind Republic', scope: 'state', goodLabel: 'Help clean the water', selfishLabel: 'Keep credits local' },
    { id: 'dilemma-launch', title: 'Launch-test note', prompt: 'A VaneOrbit sample launch test logged a fictional timing miss. Admit the test mistake, or blame the weather?', placeId: 'spindlebay', placeName: 'Spindlebay', scope: 'town', goodLabel: 'Admit the launch-test mistake', selfishLabel: 'Blame the weather' },
    { id: 'dilemma-meadow', title: 'Meadow shortcut', prompt: 'Cresthollow can pave a fictional meadow shortcut. Keep the meadow, or pave it for a quicker virtual route?', placeId: 'cresthollow', placeName: 'Cresthollow', scope: 'town', goodLabel: 'Keep the meadow', selfishLabel: 'Pave the meadow shortcut' },
    { id: 'dilemma-alliance', title: 'Shared alliance credits', prompt: 'A civic alliance can share virtual credits for a park cleanup. Share them, or hold the credits back?', placeId: 'alliance-brightvane-reef', placeName: 'Civic Alliance', scope: 'alliance', goodLabel: 'Share the alliance credits', selfishLabel: 'Hold the shared credits' },
    { id: 'dilemma-fees', title: 'Hidden harbor fee', prompt: 'Spindlebay can add a sneaky hidden fee to fictional ferry tickets. Keep fares honest, or add the hidden fee?', placeId: 'spindlebay', placeName: 'Spindlebay', scope: 'town', goodLabel: 'Keep ferry fares honest', selfishLabel: 'Add a hidden harbor fee' },
    { id: 'dilemma-promise', title: 'Civic promise', prompt: 'Sunbasin State promised a fictional dog-run cleanup. Keep the promise, or skip it and spend the credits elsewhere?', placeId: 'sunbasin', placeName: 'Sunbasin State', scope: 'state', goodLabel: 'Keep the civic promise', selfishLabel: 'Break the civic promise' },
  ]
}

function starterDilemmas(): MoralDilemma[] {
  return dilemmaPool().slice(0, 4).map((item) => ({ ...item, status: 'open', choice: '' }))
}

function pushLog(world: DramaWorld, text: string): DramaLog[] {
  return [{ at: Date.now(), text: text.slice(0, 240) }, ...(world.dramaLog ?? [])].slice(0, MAX_LOG)
}

function bumpAlignments(records: AlignmentRecord[], match: (item: AlignmentRecord) => boolean, delta: number): AlignmentRecord[] {
  return records.map((item) => match(item) ? { ...item, score: clampAlignment(item.score + delta) } : item)
}

function seedAlignments(world: DramaWorld, existing: AlignmentRecord[]): AlignmentRecord[] {
  const next = [...existing]
  const have = new Set(next.map((item) => alignmentKey(item.kind, item.id)))
  const add = (kind: AlignmentKind, id: string, index: number, rivalId = 'None') => {
    const key = alignmentKey(kind, id)
    if (have.has(key) || next.length >= MAX_ALIGNMENTS) return
    const score = starterScore(kind, index)
    next.push({ id, kind, score, traits: starterTraits(score, index), rivalId })
    have.add(key)
  }
  let index = 0
  for (const settlement of world.settlements) {
    for (const resident of settlement.residents) {
      if (resident.id === 'owen-vane') add('citizen', resident.id, 1, 'None')
      else add('citizen', resident.id, index, index % 11 === 0 ? 'Orchard Price Circle' : 'None')
      index += 1
    }
  }
  for (const council of world.civicCouncils ?? []) add('council', council.id, 2)
  for (const alliance of world.civicAlliances ?? []) add('alliance', alliance.id, 3)
  for (const state of world.fictionalStates ?? []) add('state', state.id, 4)
  return next
}

export function ensureDrama<T extends DramaWorld>(world: T): T {
  const alignments = seedAlignments(world, Array.isArray(world.alignments) ? world.alignments.filter((item) => !alignmentProblem(item)) : [])
  const dilemmas = world.dramaReady === true
    ? (Array.isArray(world.dilemmas) ? world.dilemmas.filter((item) => !dilemmaProblem(item)) : [])
    : starterDilemmas()
  return {
    ...world,
    dramaReady: true,
    dramaMode: world.dramaMode === 'Good & Rival Drama' ? 'Good & Rival Drama' : 'Peaceful Only',
    alignments,
    dilemmas: dilemmas.slice(0, MAX_DILEMMAS),
    dramaFlags: Array.isArray(world.dramaFlags) ? world.dramaFlags.filter((item) => !flagProblem(item)).slice(0, MAX_FLAGS) : [],
    allianceTensions: Array.isArray(world.allianceTensions) ? world.allianceTensions.filter((item) => !tensionProblem(item)).slice(0, MAX_TENSIONS) : [],
    redemptions: Array.isArray(world.redemptions) ? world.redemptions.filter((item) => !redemptionProblem(item)).slice(0, MAX_REDEMPTIONS) : [],
    dramaLog: Array.isArray(world.dramaLog) ? world.dramaLog.filter((item) => item && typeof item.text === 'string').slice(0, MAX_LOG) : [],
  }
}

export function alignmentProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'An alignment record is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || !item.id || item.id.length > 64) return 'An alignment id is not valid.'
  if (!ALIGNMENT_KINDS.includes(item.kind as AlignmentKind)) return 'An alignment kind is not valid.'
  if (typeof item.score !== 'number' || item.score < -100 || item.score > 100) return 'An alignment score is not valid.'
  if (!Array.isArray(item.traits) || item.traits.length > 7 || !item.traits.every((trait) => ALIGNMENT_TRAITS.includes(trait as AlignmentTrait))) return 'Alignment traits are not valid.'
  if (typeof item.rivalId !== 'string' || item.rivalId.length > 48) return 'A story rival is not valid.'
  if (!dramaTextOk(item.rivalId)) return 'Story rivals must stay fictional and non-violent.'
  return ''
}

export function dilemmaProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A moral dilemma is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || !item.id || item.id.length > 48) return 'A dilemma id is not valid.'
  if (typeof item.title !== 'string' || !item.title.trim() || item.title.length > 60) return 'A dilemma title is not valid.'
  if (typeof item.prompt !== 'string' || item.prompt.length > 240) return 'A dilemma prompt is not valid.'
  if (typeof item.placeId !== 'string' || typeof item.placeName !== 'string') return 'A dilemma place is not valid.'
  if (item.scope !== 'town' && item.scope !== 'state' && item.scope !== 'alliance') return 'A dilemma scope is not valid.'
  if (typeof item.goodLabel !== 'string' || typeof item.selfishLabel !== 'string') return 'Dilemma choices are not valid.'
  if (item.status !== 'open' && item.status !== 'resolved') return 'A dilemma status is not valid.'
  if (item.choice !== '' && item.choice !== 'good' && item.choice !== 'selfish') return 'A dilemma choice is not valid.'
  if (![item.title, item.prompt, item.goodLabel, item.selfishLabel, item.placeName].every((text) => typeof text === 'string' && dramaTextOk(text))) return 'Moral dilemmas must stay fictional and non-violent.'
  return ''
}

export function flagProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A drama flag is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || typeof item.settlementId !== 'string' || typeof item.text !== 'string' || item.text.length > 180) return 'A drama flag is not valid.'
  if (item.kind !== 'litter' && item.kind !== 'maintenance') return 'A drama flag kind is not valid.'
  if (typeof item.at !== 'number') return 'A drama flag time is not valid.'
  return ''
}

export function tensionProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'An alliance tension is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || typeof item.allianceId !== 'string' || typeof item.text !== 'string' || item.text.length > 180) return 'An alliance tension is not valid.'
  if (item.level !== 'Friendly Warning' && item.level !== 'Pause Shared Credits') return 'An alliance tension level is not valid.'
  if (typeof item.at !== 'number') return 'An alliance tension time is not valid.'
  return ''
}

export function redemptionProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A redemption arc is not valid.'
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || typeof item.targetId !== 'string' || typeof item.targetName !== 'string' || typeof item.note !== 'string') return 'A redemption arc is not valid.'
  if (typeof item.step !== 'number' || item.step < 0 || item.step > 20 || typeof item.at !== 'number') return 'A redemption arc is not valid.'
  if (!dramaTextOk(item.note) || !dramaTextOk(item.targetName)) return 'Redemption notes must stay fictional and non-violent.'
  return ''
}

export function alignmentFor(world: DramaWorld, kind: AlignmentKind, id: string): AlignmentRecord | undefined {
  return (world.alignments ?? []).find((item) => item.kind === kind && item.id === id)
}

export function setDramaMode<T extends DramaWorld>(world: T, mode: DramaMode): T {
  const nextMode = DRAMA_MODES.includes(mode) ? mode : 'Peaceful Only'
  const note = nextMode === 'Good & Rival Drama'
    ? 'World Drama is Good & Rival Drama. Choices stay fictional, non-violent, and simulated.'
    : 'World Drama is Peaceful Only. Rival choices stay paused.'
  return { ...world, dramaMode: nextMode, dramaLog: pushLog(world, note) }
}

export function updateAlignment<T extends DramaWorld>(world: T, kind: AlignmentKind, id: string, patch: { traits?: AlignmentTrait[]; rivalId?: string }): { world?: T; error?: string } {
  const current = alignmentFor(world, kind, id)
  if (!current) return { error: 'That fictional alignment record is not available.' }
  const traits = patch.traits ?? current.traits
  const rivalId = patch.rivalId ?? current.rivalId
  if (!traits.every((trait) => ALIGNMENT_TRAITS.includes(trait)) || traits.length > 7) return { error: 'Choose alignment traits from the fictional list.' }
  if (!STORY_RIVALS.includes(rivalId as (typeof STORY_RIVALS)[number]) && rivalId !== 'None') return { error: 'Choose a fictional story rival.' }
  return {
    world: {
      ...world,
      alignments: (world.alignments ?? []).map((item) => item.kind === kind && item.id === id ? { ...item, traits, rivalId } : item),
    },
  }
}

function placeSettlementId(world: DramaWorld, dilemma: MoralDilemma): string {
  if (world.settlements.some((item) => item.id === dilemma.placeId)) return dilemma.placeId
  const state = (world.fictionalStates ?? []).find((item) => item.id === dilemma.placeId)
  if (state?.settlementIds[0]) return state.settlementIds[0]
  const country = (world.fictionalCountries ?? []).find((item) => item.id === dilemma.placeId)
  return country?.settlementIds[0] ?? world.settlements[0]?.id ?? 'brightvane'
}

export function resolveDilemma<T extends DramaWorld>(world: T, dilemmaId: string, choice: 'good' | 'selfish'): { world?: T; error?: string; note?: string } {
  const dilemma = (world.dilemmas ?? []).find((item) => item.id === dilemmaId)
  if (!dilemma || dilemma.status !== 'open') return { error: 'That fictional moral dilemma is not open.' }
  if (choice === 'selfish' && world.dramaMode !== 'Good & Rival Drama') return { error: 'Switch World Drama to Good & Rival Drama to choose a rival option.' }
  const settlementId = placeSettlementId(world, dilemma)
  const credits = world.economy.regionalCredits ?? 80
  if (choice === 'good') {
    const countries = (world.fictionalCountries ?? []).map((country) => {
      if (dilemma.id !== 'dilemma-water' && country.id !== dilemma.placeId) return country
      if (dilemma.id !== 'dilemma-water') return country
      const meters = { ...country.meters, water: Math.min(100, country.meters.water + 4), food: Math.min(100, country.meters.food + 2) }
      const developmentIndex = Math.round((meters.water + meters.power + meters.clinic + meters.school + meters.roads + meters.food + meters.jobs) / 7)
      return { ...country, meters, developmentIndex }
    })
    const note = `${dilemma.goodLabel} in fictional ${dilemma.placeName}. Mood, trust, and cleanliness rose. Simulated only.`
    return {
      note,
      world: {
        ...world,
        dilemmas: (world.dilemmas ?? []).map((item) => item.id === dilemmaId ? { ...item, status: 'resolved', choice: 'good' } : item),
        alignments: bumpAlignments(world.alignments ?? [], (item) => item.id === settlementId || item.id === dilemma.placeId || (item.kind === 'citizen' && Boolean(world.settlements.find((settlement) => settlement.id === settlementId)?.residents.some((resident) => resident.id === item.id))), 8),
        fictionalCountries: countries,
        economy: { ...world.economy, regionalCredits: Math.max(0, credits - 2) },
        stewardship: { ...world.stewardship, harmony: Math.min(100, world.stewardship.harmony + 3), water: Math.min(100, world.stewardship.water + (dilemma.id === 'dilemma-water' ? 3 : 0)), food: Math.min(100, world.stewardship.food + (dilemma.id === 'dilemma-harvest' ? 3 : 0)) },
        communitySpirit: Math.min(100, (world.communitySpirit ?? 64) + 3),
        mood: setMood(world.mood, 'Joyful', note),
        dramaLog: pushLog(world, note),
        civicAlliances: (world.civicAlliances ?? []).map((alliance) => dilemma.scope === 'alliance' || alliance.memberIds.includes(settlementId) ? { ...alliance, budget: alliance.budget + 2 } : alliance),
      },
    }
  }
  const flagKind = dilemma.id === 'dilemma-meadow' || dilemma.id === 'dilemma-harvest' ? 'litter' : 'maintenance'
  const flag: DramaFlag = { id: `flag-${dilemma.id}-${Date.now().toString(36)}`, settlementId, kind: flagKind, text: `${dilemma.selfishLabel} left a fictional ${flagKind} flag in ${dilemma.placeName}.`, at: Date.now() }
  const alliances = world.civicAlliances ?? []
  const tensionAlliance = alliances.find((item) => item.memberIds.includes(settlementId)) ?? alliances[0]
  const prior = (world.allianceTensions ?? []).filter((item) => item.allianceId === tensionAlliance?.id).length
  const tension: AllianceTension | null = tensionAlliance ? {
    id: `tension-${tensionAlliance.id}-${Date.now().toString(36)}`,
    allianceId: tensionAlliance.id,
    level: prior >= 1 ? 'Pause Shared Credits' : 'Friendly Warning',
    text: `${tensionAlliance.name} logged a fictional ${prior >= 1 ? 'Pause Shared Credits' : 'Friendly Warning'} vote after a rival choice.`,
    at: Date.now(),
  } : null
  const note = `${dilemma.selfishLabel} in fictional ${dilemma.placeName}. Short-term virtual credits rose, and trust dipped. Simulated only.`
  return {
    note,
    world: {
      ...world,
      dilemmas: (world.dilemmas ?? []).map((item) => item.id === dilemmaId ? { ...item, status: 'resolved', choice: 'selfish' } : item),
      alignments: bumpAlignments(world.alignments ?? [], (item) => item.id === settlementId || item.id === dilemma.placeId || (tensionAlliance ? item.id === tensionAlliance.id : false), -10),
      dramaFlags: [flag, ...(world.dramaFlags ?? [])].slice(0, MAX_FLAGS),
      allianceTensions: tension ? [tension, ...(world.allianceTensions ?? [])].slice(0, MAX_TENSIONS) : world.allianceTensions,
      economy: { ...world.economy, regionalCredits: credits + 6 },
      stewardship: { ...world.stewardship, harmony: Math.max(0, world.stewardship.harmony - 2) },
      communitySpirit: Math.max(0, (world.communitySpirit ?? 64) - 2),
      mood: setMood(world.mood, 'Concerned', note),
      dramaLog: pushLog(world, note),
    },
  }
}

export function offerDilemma<T extends DramaWorld>(world: T): { world?: T; error?: string; note?: string } {
  if (world.dramaMode !== 'Good & Rival Drama') return { error: 'Switch World Drama to Good & Rival Drama to offer another dilemma.' }
  const open = (world.dilemmas ?? []).filter((item) => item.status === 'open')
  if (open.length >= 4) return { error: 'Four fictional dilemmas are already open.' }
  const used = new Set((world.dilemmas ?? []).filter((item) => item.status === 'open').map((item) => item.id.replace(/-\d+$/, '')))
  const template = dilemmaPool().find((item) => !used.has(item.id) && !(world.dilemmas ?? []).some((entry) => entry.id === item.id && entry.status === 'open'))
    ?? dilemmaPool()[(world.dilemmas ?? []).length % dilemmaPool().length]
  const dilemma: MoralDilemma = { ...template, id: `${template.id}-${(world.dilemmas ?? []).length + 1}`, status: 'open', choice: '' }
  const note = `A new fictional moral dilemma opened: ${dilemma.title}.`
  return { note, world: { ...world, dilemmas: [dilemma, ...(world.dilemmas ?? [])].slice(0, MAX_DILEMMAS), dramaLog: pushLog(world, note) } }
}

export function mediateDrama<T extends DramaWorld>(world: T, action: MediationAction): { world?: T; error?: string; note?: string } {
  if (!MEDIATION_ACTIONS.includes(action)) return { error: 'Choose a fictional Community Safety mediation.' }
  const credits = world.economy.regionalCredits ?? 80
  if (action === 'Restitution in Virtual Credits' && credits < 4) return { error: 'Not enough virtual credits for fictional restitution.' }
  const flags = world.dramaFlags ?? []
  const nextFlags = action === 'Community Cleanup' ? [] : flags.slice(action === 'Town Hearing' ? 1 : 0)
  const note = `${action} settled a fictional town-sim dispute. No real policing, arrest, or emergency dispatch was involved. For real emergencies, call 911 or contact your local law enforcement.`
  return {
    note,
    world: {
      ...world,
      dramaFlags: nextFlags,
      allianceTensions: action === 'Mediate Dispute' || action === 'Town Hearing' ? (world.allianceTensions ?? []).slice(1) : world.allianceTensions,
      alignments: bumpAlignments(world.alignments ?? [], () => true, action === 'Restitution in Virtual Credits' ? 6 : 4),
      economy: { ...world.economy, regionalCredits: action === 'Restitution in Virtual Credits' ? credits - 4 : credits },
      stewardship: { ...world.stewardship, harmony: Math.min(100, world.stewardship.harmony + 2) },
      communitySpirit: Math.min(100, (world.communitySpirit ?? 64) + 2),
      mood: setMood(world.mood, 'Calm', note),
      dramaLog: pushLog(world, note),
    },
  }
}

export function redeemAlignment<T extends DramaWorld>(world: T, kind: AlignmentKind, id: string, name: string): { world?: T; error?: string; note?: string } {
  const current = alignmentFor(world, kind, id)
  if (!current) return { error: 'That fictional alignment record is not available.' }
  if (current.score >= 100) return { error: 'That fictional alignment is already fully helpful.' }
  const score = clampAlignment(current.score + 12)
  const note = `Redemption arc for fictional ${name}: alignment moved toward Helpful / Virtuous (${score}). Simulated only.`
  const arc: RedemptionArc = { id: `redeem-${id}-${Date.now().toString(36)}`, targetId: id, targetName: name.slice(0, 48), step: ((world.redemptions ?? []).find((item) => item.targetId === id)?.step ?? 0) + 1, note, at: Date.now() }
  return {
    note,
    world: {
      ...world,
      alignments: (world.alignments ?? []).map((item) => item.kind === kind && item.id === id ? { ...item, score, traits: item.traits.filter((trait) => trait !== 'Selfish' && trait !== 'Greedy') } : item),
      redemptions: [arc, ...(world.redemptions ?? [])].slice(0, MAX_REDEMPTIONS),
      dramaFlags: (world.dramaFlags ?? []).slice(1),
      mood: setMood(world.mood, 'Inspired', note),
      dramaLog: pushLog(world, note),
    },
  }
}

export function averageAlignment(world: DramaWorld, ids: string[], kind: AlignmentKind = 'citizen'): number {
  const scores = (world.alignments ?? []).filter((item) => item.kind === kind && ids.includes(item.id)).map((item) => item.score)
  if (!scores.length) return 0
  return Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
}

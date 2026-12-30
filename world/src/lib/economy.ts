import { uid } from './storage'

export const ECONOMY_BANNER = 'Purely fictional characters using virtual simulation credits — no real billionaires, no real companies, and no real money.'

export type PatronTier = 'Mega-Founder' | 'Local Builder' | 'Resident'

export type Patron = {
  id: string
  name: string
  tier: PatronTier
  focus: string
  endowment: number
  pledge: 'Published' | 'Draft' | 'Household ledger'
  contributionRate: number
  impact: number
}

export type GrantDecision = 'Approved' | 'Matching Grant' | 'Needs Details'

export type GrantRecord = {
  id: string
  at: number
  patronId: string
  project: string
  decision: GrantDecision
  credits: number
  rationale: string
}

export type EconomyState = {
  patrons: Patron[]
  grants: GrantRecord[]
  projects: Record<string, number>
  civicRate: number
  townCredits?: number
  regionalCredits?: number
}

export const MEGA_PITCHES = [
  'Solar Microgrid for a Globe Region',
  'Clean Water Filtration',
  'Community Greenhouse',
  'Offline School Library',
  'Wildlife Greenway',
  'Deep-Space Research Probe',
  'Modern Village EV/Housing Hub',
] as const

export const LOCAL_PITCHES = [
  'Neighborhood upgrade',
  'Pet park shade',
  'EV tune-up bay',
  'Free coding workshop',
  'Community dinner',
] as const

export function starterPatrons(): Patron[] {
  return [
    { id: 'maren', name: 'Maren Halstead', tier: 'Mega-Founder', focus: 'Clean Energy & Grid Founder — solar microgrids, battery storage, EV transit', endowment: 800, pledge: 'Published', contributionRate: 18, impact: 72 },
    { id: 'kenji', name: 'Kenji Takahashi', tier: 'Mega-Founder', focus: 'Robotics & Space Patron — open robotics, orbital relays, deep-space probes', endowment: 760, pledge: 'Published', contributionRate: 16, impact: 68 },
    { id: 'amara', name: 'Amara Nwosu', tier: 'Mega-Founder', focus: 'Global Water & Education Philanthropist — clean water filtration and offline libraries', endowment: 820, pledge: 'Published', contributionRate: 20, impact: 80 },
    { id: 'diego', name: 'Diego Morales', tier: 'Mega-Founder', focus: 'Green Housing & Wildlife Trust Founder — solar housing, greenhouses, wildlife greenways', endowment: 740, pledge: 'Published', contributionRate: 17, impact: 70 },
    { id: 'nadia', name: 'Nadia Benali', tier: 'Local Builder', focus: 'Solar Roof & Battery Shop — local grid upgrades and apprenticeships', endowment: 180, pledge: 'Published', contributionRate: 12, impact: 54 },
    { id: 'tomasz', name: 'Tomasz Nowak', tier: 'Local Builder', focus: 'EV & Bike Mobility Workshop — neighborhood repair, charging, and scooter maintenance', endowment: 150, pledge: 'Published', contributionRate: 11, impact: 50 },
    { id: 'mei', name: 'Mei-Ling Zhou', tier: 'Local Builder', focus: 'Community Cafe & Bakery — Town Square nights and food-sharing', endowment: 120, pledge: 'Published', contributionRate: 10, impact: 48 },
    { id: 'caleb', name: 'Caleb Osei', tier: 'Local Builder', focus: 'Greenhouse & Fresh Produce Co-op — food, water, and urban farming', endowment: 140, pledge: 'Published', contributionRate: 12, impact: 56 },
    { id: 'priya', name: 'Priya Deshmukh', tier: 'Local Builder', focus: 'Indie Code & Robotics Studio — Coding Lab challenges and pet-park robot upkeep', endowment: 130, pledge: 'Draft', contributionRate: 10, impact: 46 },
  ]
}

export function defaultEconomy(): EconomyState {
  return { patrons: starterPatrons(), grants: [], projects: {}, civicRate: 12, townCredits: 48 }
}

export function evaluatePitch(patron: Patron, project: string): { decision: GrantDecision; credits: number; rationale: string } {
  const text = project.toLowerCase()
  const focus = patron.focus.toLowerCase()
  const keywords = focus.split(/[^a-z]+/).filter((word) => word.length > 3)
  const hits = keywords.filter((word) => text.includes(word)).length
  const local = patron.tier === 'Local Builder'
  if (project.trim().length < 8) {
    return { decision: 'Needs Details', credits: 0, rationale: `${patron.name} asked for a clearer project description before any Virtual Civic Credits move.` }
  }
  if (hits === 0 && !local) {
    return { decision: 'Needs Details', credits: 0, rationale: `${patron.name} did not see a clear fit with ${patron.focus}.` }
  }
  const base = local ? 18 : 60
  const credits = Math.min(patron.endowment, base + hits * 8)
  if (hits >= 2 || (local && hits >= 1)) {
    return { decision: 'Approved', credits, rationale: `${patron.name} approved the pitch because it matches the fictional focus area.` }
  }
  return { decision: 'Matching Grant', credits: Math.max(8, Math.round(credits / 2)), rationale: `${patron.name} offered a matching grant and asked the village to share the rest from civic credits.` }
}

export function applyGrant(state: EconomyState, patronId: string, project: string): { state: EconomyState; record: GrantRecord } | { error: string } {
  const patron = state.patrons.find((item) => item.id === patronId)
  if (!patron) return { error: 'Choose a fictional patron.' }
  const result = evaluatePitch(patron, project)
  const record: GrantRecord = {
    id: uid('grant'),
    at: Date.now(),
    patronId,
    project: project.trim().slice(0, 80),
    decision: result.decision,
    credits: result.credits,
    rationale: result.rationale,
  }
  const patrons = state.patrons.map((item) => item.id === patronId ? { ...item, endowment: Math.max(0, item.endowment - result.credits), impact: Math.min(100, item.impact + (result.credits > 0 ? 2 : 0)) } : item)
  const projects = { ...state.projects, [record.project]: (state.projects[record.project] ?? 0) + result.credits }
  return { state: { ...state, patrons, grants: [record, ...state.grants].slice(0, 40), projects }, record }
}

export function fairnessOverview(economy: EconomyState, residentCount: number, familyCount: number): string {
  const mega = economy.patrons.filter((item) => item.tier === 'Mega-Founder').reduce((sum, item) => sum + item.endowment, 0)
  const local = economy.patrons.filter((item) => item.tier === 'Local Builder').reduce((sum, item) => sum + item.endowment, 0)
  const civic = Math.round((mega + local) * (economy.civicRate / 100))
  return `Civic Distribution / Fairness Overview: ${residentCount} residents in ${familyCount} households share village jobs and food-water care. Mega-founder virtual endowments total ${mega} Virtual Civic Credits. Local builders hold ${local}. A ${economy.civicRate}% educational civic contribution would set aside about ${civic} Virtual Civic Credits for public goods. This is a balanced classroom model, not tax advice.`
}

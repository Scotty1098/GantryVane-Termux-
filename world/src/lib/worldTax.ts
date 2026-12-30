import { setMood } from './mood'
import type { BankAccount, BankLedgerEntry } from './worldBank'
import type { Household } from './community'
import type { MoodState } from './mood'
import type { Settlement } from './settlements'
import type { FictionalState } from './states'
import type { TaxBook } from './strategy'

export const TAX_BANNER = 'Simulated Virtual Taxes Only — Not Real IRS / Tax / Legal Advice'

export const UNIVERSAL_TAX_KEYS = [
  'Citizen Income / Paycheck Tax',
  'Sales & Dining Tax',
  'Property & Housing Levy',
  'Transit, Fuel/Charge & Air Travel Fee',
  'Business & Enterprise Profit Tax',
  'Trade & Tariff Duty',
  'Bank Savings Interest Tax',
  'Land, Construction & Asset Purchase Fee',
  'Currency Exchange Fee / Levy',
] as const
export type UniversalTaxKey = (typeof UNIVERSAL_TAX_KEYS)[number]

export const DEFAULT_TAX_RATES: Record<UniversalTaxKey, number> = {
  'Citizen Income / Paycheck Tax': 8,
  'Sales & Dining Tax': 6,
  'Property & Housing Levy': 4,
  'Transit, Fuel/Charge & Air Travel Fee': 3,
  'Business & Enterprise Profit Tax': 7,
  'Trade & Tariff Duty': 5,
  'Bank Savings Interest Tax': 4,
  'Land, Construction & Asset Purchase Fee': 5,
  'Currency Exchange Fee / Levy': 2,
}

export type TaxSplit = { town: number; state: number; country: number }
export type TaxReceipt = {
  id: string
  at: number
  kind: UniversalTaxKey
  settlementId: string
  citizenId: string
  citizenName: string
  subtotal: number
  rate: number
  tax: number
  total: number
  townShare: number
  stateShare: number
  countryShare: number
  text: string
}
export type CitizenTaxRecord = {
  citizenId: string
  citizenName: string
  lifetime: number
  lastGross: number
  lastTax: number
  lastNet: number
  propertyLevy: number
  salesTax: number
  flightTax: number
}

export type TaxWorld = {
  settlements: Settlement[]
  activeSettlementId: string
  households: Household[]
  fictionalStates?: FictionalState[]
  taxBooks?: TaxBook[]
  bankAccounts?: BankAccount[]
  bankLedger?: BankLedgerEntry[]
  economy: { regionalCredits?: number; townCredits?: number }
  mood: MoodState
  communitySpirit?: number
  dilemmas?: { id: string; title: string; prompt: string; placeId: string; placeName: string; scope: 'town' | 'state' | 'alliance'; goodLabel: string; selfishLabel: string; status: 'open' | 'resolved'; choice: '' | 'good' | 'selfish' }[]
  dramaLog?: { at: number; text: string }[]
  taxesReady?: boolean
  universalTaxRates?: Record<string, Partial<Record<UniversalTaxKey, number>>>
  taxSplit?: TaxSplit
  taxExemptPantry?: boolean
  taxExemptAid?: boolean
  taxReceipts?: TaxReceipt[]
  citizenTaxes?: CitizenTaxRecord[]
  mortgages?: { settlementId: string; houseId: string; escrow: boolean; status: string }[]
}

const MAX_RECEIPTS = 160
const MAX_TREASURY_ACCOUNTS = 320
const MAX_CITIZEN_TAX = 240

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function clampMoney(value: number): number {
  return Math.max(0, Math.min(100000, round2(value)))
}

export function ratesFor(world: TaxWorld, councilId = world.activeSettlementId || 'brightvane'): Record<UniversalTaxKey, number> {
  const saved = world.universalTaxRates?.[councilId] ?? world.universalTaxRates?.brightvane ?? {}
  const rates = { ...DEFAULT_TAX_RATES }
  for (const key of UNIVERSAL_TAX_KEYS) {
    const value = saved[key]
    if (typeof value === 'number' && Number.isFinite(value)) rates[key] = Math.max(0, Math.min(35, value))
  }
  return rates
}

export function splitFor(world: TaxWorld): TaxSplit {
  const split = world.taxSplit
  if (!split || ![split.town, split.state, split.country].every((item) => typeof item === 'number')) return { town: 60, state: 25, country: 15 }
  const total = split.town + split.state + split.country
  if (total <= 0) return { town: 60, state: 25, country: 15 }
  return { town: split.town, state: split.state, country: split.country }
}

function stateIdFor(world: TaxWorld, settlementId: string): string {
  return (world.fictionalStates ?? []).find((state) => state.settlementIds.includes(settlementId) || state.hubId === settlementId)?.id ?? 'sunbasin'
}

function countryIdFor(world: TaxWorld, settlementId: string): string {
  const settlement = world.settlements.find((item) => item.id === settlementId)
  if (settlement?.country && settlement.country !== 'Brightvane Region') return settlement.country
  return 'brightvane-region'
}

function ensureTreasuryAccounts(world: TaxWorld): BankAccount[] {
  const accounts = [...(world.bankAccounts ?? [])]
  const add = (ownerId: string, ownerName: string, settlementId: string) => {
    if (accounts.some((item) => item.kind === 'treasury' && item.ownerId === ownerId)) return
    if (accounts.length >= MAX_TREASURY_ACCOUNTS) return
    accounts.push({
      id: `acct-treasury-${ownerId}`.slice(0, 80),
      tag: `DEMO-ACCT-${String(accounts.length + 1).padStart(2, '0')}`,
      kind: 'treasury',
      ownerId,
      ownerName,
      settlementId,
      checking: 20,
      savings: 0,
    })
  }
  for (const settlement of world.settlements) add(settlement.id, `${settlement.name} treasury`, settlement.id)
  for (const state of world.fictionalStates ?? []) add(`state-${state.id}`, `${state.name} treasury`, state.hubId || world.activeSettlementId)
  add('country-brightvane-region', 'Brightvane Region treasury', world.activeSettlementId || 'brightvane')
  for (const settlement of world.settlements) {
    if (settlement.country && settlement.country !== 'Brightvane Region') add(`country-${settlement.country}`, `${settlement.country} treasury`, settlement.id)
  }
  return accounts
}

function creditSplit(accounts: BankAccount[], world: TaxWorld, settlementId: string, tax: number): { accounts: BankAccount[]; townShare: number; stateShare: number; countryShare: number } {
  const split = splitFor(world)
  const total = split.town + split.state + split.country
  const townShare = round2(tax * split.town / total)
  const stateShare = round2(tax * split.state / total)
  const countryShare = round2(tax - townShare - stateShare)
  const stateOwner = `state-${stateIdFor(world, settlementId)}`
  const countryOwner = `country-${countryIdFor(world, settlementId)}`
  const next = accounts.map((item) => {
    if (item.kind !== 'treasury') return item
    if (item.ownerId === settlementId) return { ...item, checking: clampMoney(item.checking + townShare) }
    if (item.ownerId === stateOwner) return { ...item, checking: clampMoney(item.checking + stateShare) }
    if (item.ownerId === countryOwner) return { ...item, checking: clampMoney(item.checking + countryShare) }
    return item
  })
  return { accounts: next, townShare, stateShare, countryShare }
}

function bumpCitizen(records: CitizenTaxRecord[], citizenId: string, citizenName: string, tax: number, patch: Partial<CitizenTaxRecord>): CitizenTaxRecord[] {
  if (!citizenId) return records
  const current = records.find((item) => item.citizenId === citizenId) ?? { citizenId, citizenName, lifetime: 0, lastGross: 0, lastTax: 0, lastNet: 0, propertyLevy: 0, salesTax: 0, flightTax: 0 }
  const next = { ...current, citizenName: citizenName || current.citizenName, lifetime: round1(current.lifetime + tax), ...patch }
  return [next, ...records.filter((item) => item.citizenId !== citizenId)].slice(0, MAX_CITIZEN_TAX)
}

function receiptText(kind: UniversalTaxKey, subtotal: number, rate: number, tax: number, total: number, withheld: boolean): string {
  if (withheld) return `Gross ${subtotal} − ${kind} ${rate}% withheld ${tax} = Net ${total}. ${TAX_BANNER}`
  return `Subtotal ${subtotal} + ${kind} ${rate}% tax ${tax} = Total ${total}. ${TAX_BANNER}`
}

function appendBankLedger(world: TaxWorld, accountId: string, settlementId: string, amount: number, text: string): BankLedgerEntry[] {
  const entry: BankLedgerEntry = {
    id: `tax-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    at: Date.now(),
    tick: 0,
    accountId,
    settlementId,
    type: 'tax',
    amount: round1(amount),
    text: text.slice(0, 240),
  }
  return [entry, ...(world.bankLedger ?? [])].slice(0, 40)
}

export function ensureTaxes<T extends TaxWorld>(world: T): T {
  const rates: Record<string, Partial<Record<UniversalTaxKey, number>>> = {}
  const source = world.universalTaxRates && typeof world.universalTaxRates === 'object' ? world.universalTaxRates : {}
  for (const [councilId, book] of Object.entries(source)) {
    if (!book || typeof book !== 'object') continue
    rates[councilId] = ratesFor({ ...world, universalTaxRates: { [councilId]: book } }, councilId)
  }
  if (!rates.brightvane) rates.brightvane = { ...DEFAULT_TAX_RATES }
  for (const settlement of world.settlements) {
    if (!rates[settlement.id]) rates[settlement.id] = { ...(rates.brightvane ?? DEFAULT_TAX_RATES) }
  }
  const split = splitFor(world)
  return {
    ...world,
    taxesReady: true,
    universalTaxRates: rates,
    taxSplit: split,
    taxExemptPantry: world.taxExemptPantry === true,
    taxExemptAid: world.taxExemptAid === true,
    taxReceipts: Array.isArray(world.taxReceipts) ? world.taxReceipts.filter((item) => item && typeof item.text === 'string').slice(0, MAX_RECEIPTS) : [],
    citizenTaxes: Array.isArray(world.citizenTaxes) ? world.citizenTaxes.filter((item) => item && typeof item.citizenId === 'string').slice(0, MAX_CITIZEN_TAX) : [],
    bankAccounts: ensureTreasuryAccounts(world),
  }
}

export function worldTaxProblem(world: {
  taxesReady?: unknown
  universalTaxRates?: unknown
  taxSplit?: unknown
  taxExemptPantry?: unknown
  taxExemptAid?: unknown
  taxReceipts?: unknown
  citizenTaxes?: unknown
}): string {
  if (world.taxesReady !== undefined && typeof world.taxesReady !== 'boolean') return 'Tax migration flag is not valid.'
  if (world.taxExemptPantry !== undefined && typeof world.taxExemptPantry !== 'boolean') return 'Pantry exemption toggle is not valid.'
  if (world.taxExemptAid !== undefined && typeof world.taxExemptAid !== 'boolean') return 'Aid exemption toggle is not valid.'
  if (world.taxSplit !== undefined) {
    const split = world.taxSplit as TaxSplit
    if (!split || [split.town, split.state, split.country].some((item) => typeof item !== 'number' || item < 0 || item > 100)) return 'Tax revenue split is not valid.'
  }
  if (world.universalTaxRates !== undefined) {
    if (!world.universalTaxRates || typeof world.universalTaxRates !== 'object') return 'Universal tax rates are not valid.'
    for (const book of Object.values(world.universalTaxRates as Record<string, Record<string, unknown>>)) {
      if (!book || typeof book !== 'object') return 'A universal tax book is not valid.'
      for (const key of UNIVERSAL_TAX_KEYS) {
        const value = book[key]
        if (value !== undefined && (typeof value !== 'number' || value < 0 || value > 35)) return 'A universal tax rate is not valid.'
      }
    }
  }
  if (world.taxReceipts !== undefined) {
    if (!Array.isArray(world.taxReceipts) || world.taxReceipts.length > MAX_RECEIPTS) return 'Tax receipt list is not valid.'
    for (const item of world.taxReceipts) {
      if (!item || typeof item !== 'object' || typeof (item as TaxReceipt).text !== 'string' || (item as TaxReceipt).text.length > 240) return 'A tax receipt is not valid.'
    }
  }
  if (world.citizenTaxes !== undefined && (!Array.isArray(world.citizenTaxes) || world.citizenTaxes.length > MAX_CITIZEN_TAX)) return 'Citizen tax totals are not valid.'
  return ''
}

export type TaxCharge = {
  kind: UniversalTaxKey
  subtotal: number
  settlementId?: string
  citizenId?: string
  citizenName?: string
  label: string
  exempt?: 'pantry' | 'aid'
  payer?: 'regional' | 'town' | 'account'
  accountId?: string
  withheld?: boolean
}

export function chargeWithTax<T extends TaxWorld>(world: T, charge: TaxCharge): { world?: T; error?: string; note?: string; tax: number; total: number; receipt?: TaxReceipt } {
  const settlementId = charge.settlementId || world.activeSettlementId || 'brightvane'
  const subtotal = round1(charge.subtotal)
  if (!UNIVERSAL_TAX_KEYS.includes(charge.kind)) return { error: 'Choose a fictional virtual tax type.', tax: 0, total: 0 }
  if (!Number.isFinite(subtotal) || subtotal < 0) return { error: 'Enter a fictional virtual subtotal.', tax: 0, total: 0 }
  const exempt = (charge.exempt === 'pantry' && world.taxExemptPantry === true) || (charge.exempt === 'aid' && world.taxExemptAid === true)
  const rate = exempt ? 0 : ratesFor(world, settlementId)[charge.kind]
  const tax = round2(subtotal * rate / 100)
  const total = charge.withheld ? round2(subtotal - tax) : round2(subtotal + tax)
  let accounts = ensureTreasuryAccounts(world)
  if (charge.payer === 'account' && charge.accountId) {
    const account = accounts.find((item) => item.id === charge.accountId)
    if (!account) return { error: 'That fictional virtual account is missing.', tax, total }
    const due = charge.withheld ? 0 : total
    if (account.checking < due) return { error: 'That fictional account does not have enough virtual credits for the taxed total.', tax, total }
    if (!charge.withheld) accounts = accounts.map((item) => item.id === account.id ? { ...item, checking: clampMoney(item.checking - total) } : item)
  }
  const regional = world.economy.regionalCredits ?? 80
  const town = world.economy.townCredits ?? 48
  if (charge.payer === 'regional' && regional < total) return { error: 'Not enough virtual regional credits for the taxed total.', tax, total }
  if (charge.payer === 'town' && town < total) return { error: 'Not enough virtual town credits for the taxed total.', tax, total }
  const credited = creditSplit(accounts, world, settlementId, tax)
  const text = `${charge.label}. ${receiptText(charge.kind, subtotal, rate, tax, total, charge.withheld === true)}`
  const receipt: TaxReceipt = {
    id: `receipt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    at: Date.now(),
    kind: charge.kind,
    settlementId,
    citizenId: charge.citizenId ?? '',
    citizenName: charge.citizenName ?? '',
    subtotal,
    rate,
    tax,
    total,
    townShare: credited.townShare,
    stateShare: credited.stateShare,
    countryShare: credited.countryShare,
    text: text.slice(0, 240),
  }
  const citizenPatch: Partial<CitizenTaxRecord> = {}
  if (charge.kind === 'Sales & Dining Tax') citizenPatch.salesTax = round1(((world.citizenTaxes ?? []).find((item) => item.citizenId === charge.citizenId)?.salesTax ?? 0) + tax)
  if (charge.kind === 'Transit, Fuel/Charge & Air Travel Fee') citizenPatch.flightTax = round1(((world.citizenTaxes ?? []).find((item) => item.citizenId === charge.citizenId)?.flightTax ?? 0) + tax)
  if (charge.kind === 'Property & Housing Levy') citizenPatch.propertyLevy = round1(((world.citizenTaxes ?? []).find((item) => item.citizenId === charge.citizenId)?.propertyLevy ?? 0) + tax)
  const next = {
    ...world,
    bankAccounts: credited.accounts,
    bankLedger: appendBankLedger({ ...world, bankAccounts: credited.accounts }, charge.accountId ?? '', settlementId, tax, receipt.text),
    taxReceipts: [receipt, ...(world.taxReceipts ?? [])].slice(0, MAX_RECEIPTS),
    citizenTaxes: bumpCitizen(world.citizenTaxes ?? [], charge.citizenId ?? '', charge.citizenName ?? '', tax, citizenPatch),
    economy: {
      ...world.economy,
      regionalCredits: charge.payer === 'regional' ? clampMoney(regional - total) : world.economy.regionalCredits,
      townCredits: charge.payer === 'town' ? clampMoney(town - total) : world.economy.townCredits,
    },
  }
  return { world: next, note: receipt.text, tax, total, receipt }
}

export function depositWithTax<T extends TaxWorld>(world: T, input: { gross: number; settlementId: string; citizenId: string; citizenName: string; accountId: string; kind?: UniversalTaxKey }): { world?: T; error?: string; note?: string; tax: number; net: number } {
  const kind = input.kind ?? 'Citizen Income / Paycheck Tax'
  const charged = chargeWithTax(world, {
    kind,
    subtotal: input.gross,
    settlementId: input.settlementId,
    citizenId: input.citizenId,
    citizenName: input.citizenName,
    label: `${input.citizenName || 'A fictional citizen'} paycheck`,
    withheld: true,
    accountId: input.accountId,
  })
  if (charged.error || !charged.world) return { error: charged.error, tax: charged.tax, net: charged.total }
  const accounts = (charged.world.bankAccounts ?? []).map((item) => item.id === input.accountId ? { ...item, checking: clampMoney(item.checking + charged.total) } : item)
  const records = (charged.world.citizenTaxes ?? []).map((item) => item.citizenId === input.citizenId ? { ...item, lastGross: round1(input.gross), lastTax: charged.tax, lastNet: charged.total } : item)
  const note = `${input.citizenName || 'A fictional citizen'}: Gross Pay ${round1(input.gross)} − Income Tax ${charged.tax} = Net Deposit ${charged.total}. ${TAX_BANNER}`
  return { world: { ...charged.world, bankAccounts: accounts, citizenTaxes: records }, note, tax: charged.tax, net: charged.total }
}

export function treasuryBalances(world: TaxWorld, settlementId = world.activeSettlementId || 'brightvane'): { town: number; state: number; country: number; total: number; all: number } {
  const accounts = world.bankAccounts ?? []
  const town = accounts.find((item) => item.kind === 'treasury' && item.ownerId === settlementId)?.checking ?? 0
  const state = accounts.find((item) => item.kind === 'treasury' && item.ownerId === `state-${stateIdFor(world, settlementId)}`)?.checking ?? 0
  const country = accounts.find((item) => item.kind === 'treasury' && item.ownerId === `country-${countryIdFor(world, settlementId)}`)?.checking ?? 0
  const all = round2(accounts.filter((item) => item.kind === 'treasury').reduce((sum, item) => sum + item.checking, 0))
  return { town, state, country, total: round2(town + state + country), all }
}

export function saveUniversalTaxes<T extends TaxWorld>(world: T, councilId: string, rates: Record<UniversalTaxKey, number>, split: TaxSplit, exempt: { pantry: boolean; aid: boolean }): { world?: T; error?: string; note?: string } {
  if (UNIVERSAL_TAX_KEYS.some((key) => rates[key] < 0 || rates[key] > 35)) return { error: 'Virtual tax rates must stay between 0 and 35 percent.' }
  if ([split.town, split.state, split.country].some((item) => item < 0 || item > 100) || split.town + split.state + split.country <= 0) return { error: 'Revenue split must use positive town, state, and country shares.' }
  const steep = UNIVERSAL_TAX_KEYS.some((key) => rates[key] >= 20)
  const book = (world.taxBooks ?? []).find((item) => item.councilId === councilId)
  const funded = book ? Object.values(book.budget).reduce((sum, value) => sum + value, 0) >= 70 : true
  const note = steep && !funded
    ? `Saved steep fictional tax rates without a well-funded service budget. Citizens asked for a tax-fairness hearing. ${TAX_BANNER}`
    : `Saved fictional universal tax rates. Parks, schools, bridges, and clean water stay tied to the visible budget. ${TAX_BANNER}`
  const dilemma = {
    id: 'dilemma-tax-fairness',
    title: 'Tax fairness hearing',
    prompt: 'Brightvane can keep steep fictional fees, or pair fair rates with visible parks, schools, bridges, and clean water.',
    placeId: councilId,
    placeName: world.settlements.find((item) => item.id === councilId)?.name ?? 'Brightvane',
    scope: 'town' as const,
    goodLabel: 'Fund parks, schools, and clean water',
    selfishLabel: 'Keep steep fees without new services',
    status: 'open' as const,
    choice: '' as const,
  }
  const dilemmas = steep && !funded && !(world.dilemmas ?? []).some((item) => item.id === dilemma.id)
    ? [dilemma, ...(world.dilemmas ?? [])].slice(0, 24)
    : world.dilemmas
  return {
    note,
    world: {
      ...world,
      universalTaxRates: { ...(world.universalTaxRates ?? {}), [councilId]: { ...rates } },
      taxSplit: split,
      taxExemptPantry: exempt.pantry,
      taxExemptAid: exempt.aid,
      mood: setMood(world.mood, steep && !funded ? 'Concerned' : 'Curious', note.slice(0, 180)),
      communitySpirit: Math.max(0, Math.min(100, (world.communitySpirit ?? 64) + (steep && !funded ? -2 : 1))),
      dilemmas,
      dramaLog: steep && !funded ? [{ at: Date.now(), text: note.slice(0, 180) }, ...(world.dramaLog ?? [])].slice(0, 40) : world.dramaLog,
    },
  }
}

export function chargeHomeLevy<T extends TaxWorld>(world: T): { world?: T; error?: string; note?: string } {
  const settlement = world.settlements.find((item) => item.id === world.activeSettlementId) ?? world.settlements[0]
  if (!settlement) return { error: 'No fictional settlement is ready for a housing levy.' }
  const houses = settlement.houses.filter((house) => house.householdId)
  const targets = houses.length ? houses : settlement.houses.slice(0, 1)
  if (!targets.length) return { error: 'No occupied fictional home is ready for a housing levy.' }
  let next: T = world
  let taxSum = 0
  for (const house of targets.slice(0, 8)) {
    if ((world.mortgages ?? []).some((item) => item.escrow && item.settlementId === settlement.id && item.houseId === house.id && (item.status === 'active' || item.status === 'grace' || item.status === 'deferred'))) continue
    const household = settlement.households.find((item) => item.id === house.householdId) ?? world.households.find((item) => item.id === house.householdId)
    const citizenId = household?.memberIds[0] ?? ''
    const citizenName = settlement.residents.find((item) => item.id === citizenId)?.name ?? household?.name ?? house.name
    const account = (next.bankAccounts ?? []).find((item) => item.kind === 'checking' && household && item.ownerId === household.id)
    const charged = chargeWithTax(next, {
      kind: 'Property & Housing Levy',
      subtotal: 10,
      settlementId: settlement.id,
      citizenId,
      citizenName,
      label: `Housing levy for ${house.name}`,
      payer: account ? 'account' : 'regional',
      accountId: account?.id,
    })
    if (charged.error || !charged.world) {
      if (account) continue
      return { error: charged.error || 'Could not charge that fictional housing levy.' }
    }
    next = charged.world
    taxSum = round2(taxSum + charged.tax)
  }
  if (!taxSum) return { error: 'No occupied fictional home account could pay the housing levy.' }
  return { world: next, note: `Charged fictional housing levies to household accounts. Tax collected ${taxSum}. ${TAX_BANNER}` }
}

export function chargeBusinessTax<T extends TaxWorld>(world: T): T {
  let next = world
  for (const account of (world.bankAccounts ?? []).filter((item) => item.kind === 'business').slice(0, 6)) {
    const charged = chargeWithTax(next, {
      kind: 'Business & Enterprise Profit Tax',
      subtotal: Math.max(4, round1(account.checking * 0.1)),
      settlementId: account.settlementId,
      label: `Business profit tax for ${account.ownerName}`,
      payer: 'account',
      accountId: account.id,
    })
    if (charged.world) next = charged.world
  }
  return next
}

export function recordConstructionPurchase<T extends TaxWorld>(world: T, label = 'Fictional construction kit'): { world?: T; error?: string; note?: string } {
  return chargeWithTax(world, {
    kind: 'Land, Construction & Asset Purchase Fee',
    subtotal: 8,
    settlementId: world.activeSettlementId,
    label,
    payer: 'regional',
  })
}

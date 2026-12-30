import { findPii } from './pii'
import { MAX_CAREER_OPENINGS } from './careers'
import { WORLD_COLS, WORLD_ROWS, type TileId } from './world'
import { WORLD_ECONOMY_BANNER } from './worldEconomy'
import { chargeBusinessTax, chargeHomeLevy, chargeWithTax, depositWithTax, type TaxWorld } from './worldTax'
import { applyMortgageCycle, type MortgageWorld } from './worldMortgage'
import type { CareerOpening } from './careers'
import type { Household } from './community'
import type { CivicAlliance } from './alliances'
import type { CivicCouncil } from './civicCouncils'
import type { CommunityChurch } from './churches'
import type { School } from './schools'
import type { Settlement } from './settlements'
import type { FictionalCurrency } from './strategy'

export const WORLD_BANK_BANNER = WORLD_ECONOMY_BANNER
export const BANK_ROLES = ['Bank Teller', 'Loan Officer', 'Home Appraiser', 'Branch Manager', 'Savings Counselor', 'Currency Desk Clerk'] as const
export type BankRole = (typeof BANK_ROLES)[number]
export const BANK_KINDS = ['community', 'reserve', 'exchange', 'coop', 'micro'] as const
export type BankKind = (typeof BANK_KINDS)[number]
export const ACCOUNT_KINDS = ['checking', 'savings', 'treasury', 'business', 'school', 'pantry', 'alliance'] as const
export type AccountKind = (typeof ACCOUNT_KINDS)[number]
export const LOAN_KINDS = ['Home Loan', 'Small Business / Restaurant Loan', 'Clean-Water / Solar Infrastructure Bond', 'Farm Seed Loan'] as const
export type LoanKind = (typeof LOAN_KINDS)[number]
export const LEDGER_TYPES = ['paycheck', 'transfer', 'interest', 'loan', 'repay', 'exchange', 'reserve', 'branch', 'tax', 'mortgage'] as const
export type LedgerType = (typeof LEDGER_TYPES)[number]

export type BankBranch = {
  id: string
  name: string
  kind: BankKind
  settlementId: string
  row: number
  col: number
  atmRow: number
  atmCol: number
  note: string
}

export type BankAccount = {
  id: string
  tag: string
  kind: AccountKind
  ownerId: string
  ownerName: string
  settlementId: string
  checking: number
  savings: number
}

export type BankLoan = {
  id: string
  kind: LoanKind
  accountId: string
  principal: number
  remaining: number
  apr: number
  weeklyPayment: number
  paid: number
}

export type BankLedgerEntry = {
  id: string
  at: number
  tick: number
  accountId: string
  settlementId: string
  type: LedgerType
  amount: number
  text: string
}

export type BankWorld = {
  settlements: Settlement[]
  activeSettlementId: string
  tiles: TileId[][]
  households: Household[]
  careerOpenings?: CareerOpening[]
  currencies?: FictionalCurrency[]
  schools?: School[]
  churches?: CommunityChurch[]
  civicCouncils?: CivicCouncil[]
  civicAlliances?: CivicAlliance[]
  economyTick?: number
  banksReady?: boolean
  bankBranches?: BankBranch[]
  bankAccounts?: BankAccount[]
  bankLoans?: BankLoan[]
  bankLedger?: BankLedgerEntry[]
  bankPolicyRate?: number
  bankReserveRequirement?: number
  bankFocus?: string
  bankAccountFocus?: string
}

const MAX_BRANCHES = 64
const MAX_ACCOUNTS = 320
const MAX_LOANS = 16
const MAX_LEDGER = 40
const DEVELOPING = ['Tamarind Republic', 'Kora Plateau', 'Mirella Delta', 'Sunder Steppe']
const BLOCKED = /\b(routing|iban|ssn|swift|otp|password|login|credit card|debit card|pin code|brokerage|bitcoin|ethereum|stock ticker)\b/i
const STARTERS: { settlementId: string; name: string; kind: BankKind; note: string }[] = [
  { settlementId: 'brightvane', name: 'Brightvane Community Bank', kind: 'community', note: 'Town branch on Main Street with a drive-up and walk-up virtual ATM, a vault display, and friendly teller jobs.' },
  { settlementId: 'brightvane', name: 'Sunbasin Central Reserve', kind: 'reserve', note: 'Regional fictional reserve linked to currency stability, the reserve ratio, and a simulated policy-rate slider.' },
  { settlementId: 'spindlebay', name: 'Harbor Exchange Bank', kind: 'exchange', note: 'Spindlebay trade desk for fictional multi-currency exchange.' },
  { settlementId: 'cresthollow', name: 'Cresthollow Community Co-op', kind: 'coop', note: 'Local community co-op branch for household savings and small virtual grants.' },
  { settlementId: 'brambleford', name: 'Brambleford Community Co-op', kind: 'coop', note: 'Local community co-op branch for household savings and small virtual grants.' },
  { settlementId: 'quarryfen', name: 'Quarryfen Community Co-op', kind: 'coop', note: 'Local community co-op branch beside the clean-energy works.' },
]

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function clampMoney(value: number): number {
  return Math.max(0, Math.min(100000, round2(value)))
}

export function bankNameProblem(name: string): string {
  const trimmed = name.trim()
  if (!trimmed || trimmed.length > 48) return 'Enter a short fictional bank or co-op name.'
  if (findPii(trimmed).length || BLOCKED.test(trimmed) || /\d{6,}/.test(trimmed)) return 'That name must stay fictional and free of real banking details.'
  return ''
}

function tagFor(index: number): string {
  return `DEMO-ACCT-${String(index).padStart(2, '0')}`
}

function ledgerEntry(world: BankWorld, type: LedgerType, account: BankAccount | undefined, amount: number, text: string): BankLedgerEntry {
  return {
    id: `bank-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    at: Date.now(),
    tick: world.economyTick ?? 0,
    accountId: account?.id ?? '',
    settlementId: account?.settlementId ?? world.activeSettlementId,
    type,
    amount: round1(amount),
    text: text.slice(0, 240),
  }
}

function withLedger<T extends BankWorld>(world: T, entry: BankLedgerEntry): T {
  return { ...world, bankLedger: [entry, ...(world.bankLedger ?? [])].slice(0, MAX_LEDGER) }
}

function findSpot(tiles: TileId[][]): [number, number] | null {
  for (let row = 0; row < WORLD_ROWS; row += 1) {
    for (let col = 0; col < WORLD_COLS; col += 1) {
      if (tiles[row]?.[col] === 'empty') return [row, col]
    }
  }
  for (let row = 0; row < WORLD_ROWS; row += 1) {
    for (let col = 0; col < WORLD_COLS; col += 1) {
      if (tiles[row]?.[col] === 'garden' || tiles[row]?.[col] === 'pavilion' || tiles[row]?.[col] === 'kiosk') return [row, col]
    }
  }
  return null
}

function stamp(tiles: TileId[][], row: number, col: number, tile: TileId): TileId[][] {
  return tiles.map((line, rowIndex) => line.map((cell, colIndex) => rowIndex === row && colIndex === col ? tile : cell))
}

function tilesOf(world: BankWorld, settlementId: string): TileId[][] {
  if (settlementId === world.activeSettlementId) return world.tiles
  return world.settlements.find((item) => item.id === settlementId)?.tiles ?? world.tiles
}

function writeTiles<T extends BankWorld>(world: T, settlementId: string, tiles: TileId[][]): T {
  return {
    ...world,
    settlements: world.settlements.map((item) => item.id === settlementId ? { ...item, tiles } : item),
    tiles: settlementId === world.activeSettlementId ? tiles : world.tiles,
  }
}

function starterFor(settlement: Settlement): { name: string; kind: BankKind; note: string } {
  if (DEVELOPING.includes(settlement.country || '')) {
    return { name: `${settlement.name} Micro-Savings Co-op`, kind: 'micro', note: 'Starter micro-savings co-op for small solar, farm, and clean-water starter grants. Virtual credits only.' }
  }
  return { name: `${settlement.name} Community Co-op`, kind: 'coop', note: 'Local community co-op branch for fictional household savings.' }
}

function placeBranch<T extends BankWorld>(world: T, settlementId: string, spec: { name: string; kind: BankKind; note: string }): T {
  if ((world.bankBranches ?? []).length >= MAX_BRANCHES) return world
  const settlement = world.settlements.find((item) => item.id === settlementId)
  if (!settlement) return world
  let tiles = tilesOf(world, settlementId)
  const spot = findSpot(tiles)
  if (!spot) return world
  tiles = stamp(tiles, spot[0], spot[1], 'bank')
  const atm = findSpot(tiles)
  const atmRow = atm?.[0] ?? spot[0]
  const atmCol = atm?.[1] ?? spot[1]
  if (atm) tiles = stamp(tiles, atm[0], atm[1], 'atm')
  const branch: BankBranch = {
    id: `bank-${settlementId}-${spec.kind}-${spot[0]}-${spot[1]}`,
    name: spec.name.slice(0, 48),
    kind: spec.kind,
    settlementId,
    row: spot[0],
    col: spot[1],
    atmRow,
    atmCol,
    note: spec.note.slice(0, 180),
  }
  return { ...writeTiles(world, settlementId, tiles), bankBranches: [...(world.bankBranches ?? []), branch] }
}

function restamp<T extends BankWorld>(world: T): T {
  let next = world
  for (const branch of next.bankBranches ?? []) {
    const source = tilesOf(next, branch.settlementId)
    let tiles = source
    if (tiles[branch.row]?.[branch.col] !== 'bank') {
      if (tiles[branch.row]?.[branch.col] === 'empty' || tiles[branch.row]?.[branch.col] === 'garden' || tiles[branch.row]?.[branch.col] === 'pavilion') tiles = stamp(tiles, branch.row, branch.col, 'bank')
      else {
        const spot = findSpot(tiles)
        if (spot) {
          tiles = stamp(tiles, spot[0], spot[1], 'bank')
          next = { ...next, bankBranches: (next.bankBranches ?? []).map((item) => item.id === branch.id ? { ...item, row: spot[0], col: spot[1] } : item) }
        }
      }
    }
    const current = (next.bankBranches ?? []).find((item) => item.id === branch.id) ?? branch
    if (tiles[current.atmRow]?.[current.atmCol] !== 'atm') {
      const atm = findSpot(tiles)
      if (atm) {
        tiles = stamp(tiles, atm[0], atm[1], 'atm')
        next = { ...next, bankBranches: (next.bankBranches ?? []).map((item) => item.id === branch.id ? { ...item, atmRow: atm[0], atmCol: atm[1] } : item) }
      }
    }
    next = writeTiles(next, branch.settlementId, tiles)
  }
  return next
}

function nextTag(accounts: BankAccount[]): string {
  return tagFor(accounts.length + 1)
}

function addAccount(accounts: BankAccount[], draft: Omit<BankAccount, 'id' | 'tag'>): void {
  if (accounts.length >= MAX_ACCOUNTS) return
  if (accounts.some((item) => item.kind === draft.kind && item.ownerId === draft.ownerId)) return
  accounts.push({ ...draft, id: `acct-${draft.kind}-${draft.ownerId}`.slice(0, 80), tag: nextTag(accounts), checking: clampMoney(draft.checking), savings: clampMoney(draft.savings) })
}

function seedAccounts(world: BankWorld): BankAccount[] {
  const accounts = [...(world.bankAccounts ?? [])]
  const households = world.households.length ? world.households : world.settlements.flatMap((item) => item.households).slice(0, 16)
  for (const household of households) {
    addAccount(accounts, { kind: 'checking', ownerId: household.id, ownerName: household.name, settlementId: world.activeSettlementId || 'brightvane', checking: 36, savings: 0 })
    addAccount(accounts, { kind: 'savings', ownerId: household.id, ownerName: `${household.name} savings`, settlementId: world.activeSettlementId || 'brightvane', checking: 0, savings: 14 })
  }
  for (const settlement of world.settlements) {
    const household = settlement.households[0]
    if (!household) continue
    addAccount(accounts, { kind: 'checking', ownerId: household.id, ownerName: household.name, settlementId: settlement.id, checking: 28, savings: 0 })
    addAccount(accounts, { kind: 'savings', ownerId: `${household.id}-savings`, ownerName: `${household.name} savings`, settlementId: settlement.id, checking: 0, savings: 12 })
  }
  for (const settlement of world.settlements) {
    addAccount(accounts, { kind: 'treasury', ownerId: settlement.id, ownerName: `${settlement.name} treasury`, settlementId: settlement.id, checking: 48, savings: 12 })
    if (settlement.restaurants[0]) addAccount(accounts, { kind: 'business', ownerId: `${settlement.id}-${settlement.restaurants[0].id}`, ownerName: settlement.restaurants[0].name, settlementId: settlement.id, checking: 28, savings: 6 })
  }
  for (const school of (world.schools ?? []).slice(0, 16)) {
    addAccount(accounts, { kind: 'school', ownerId: school.id, ownerName: school.name, settlementId: school.settlementId, checking: 18, savings: 4 })
  }
  const pantry = (world.churches ?? [])[0]
  if (pantry) addAccount(accounts, { kind: 'pantry', ownerId: pantry.id, ownerName: `${pantry.name} pantry drive`, settlementId: pantry.settlementId, checking: 16, savings: 0 })
  for (const alliance of (world.civicAlliances ?? []).slice(0, 8)) {
    addAccount(accounts, { kind: 'alliance', ownerId: alliance.id, ownerName: `${alliance.name} pool`, settlementId: alliance.memberIds[0] || world.activeSettlementId, checking: clampMoney(alliance.budget || 10), savings: 0 })
  }
  return accounts.slice(0, MAX_ACCOUNTS).map((item, index) => ({ ...item, tag: tagFor(index + 1) }))
}

function bankJobs(world: BankWorld): CareerOpening[] {
  const openings = [...(world.careerOpenings ?? [])]
  for (const branch of world.bankBranches ?? []) {
    const settlement = world.settlements.find((item) => item.id === branch.settlementId)
    if (!settlement) continue
    const country = settlement.country && settlement.country !== 'Brightvane Region' ? settlement.country : 'Brightvane Region'
    const continent = settlement.continent === 'Fictional' ? 'Fictional' : settlement.country && settlement.country !== 'Brightvane Region' ? (settlement.continent || 'Global') : 'Home Region'
    for (const role of BANK_ROLES) {
      if (role === 'Currency Desk Clerk' && branch.kind !== 'exchange' && branch.kind !== 'reserve') continue
      if (openings.some((job) => job.settlementId === branch.settlementId && job.title === role)) continue
      if (openings.length >= MAX_CAREER_OPENINGS) return openings
      openings.push({
        id: `job-${branch.settlementId}-${role.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        title: role,
        category: 'Banking & Savings',
        settlementId: branch.settlementId,
        country,
        continent,
        status: 'open',
        remote: role === 'Savings Counselor',
        wage: role === 'Branch Manager' ? 7 : role === 'Loan Officer' ? 6 : 5,
        assigneeId: '',
        assigneeName: '',
        commute: '',
        skill: 'Apprentice',
        shifts: 0,
        custom: false,
        training: false,
      })
    }
  }
  return openings
}

export function savingsYield(world: BankWorld): number {
  const rate = world.bankPolicyRate ?? 3
  const reserve = world.bankReserveRequirement ?? 10
  return round1(Math.max(0.2, rate * 0.6 - reserve * 0.02))
}

export function loanApr(world: BankWorld, slider = world.bankPolicyRate ?? 3): number {
  const reserve = world.bankReserveRequirement ?? 10
  return round1(Math.max(1, Math.min(18, slider + 2 + reserve * 0.05)))
}

export function reserveExplanation(world: BankWorld): string {
  const rate = world.bankPolicyRate ?? 3
  const reserve = world.bankReserveRequirement ?? 10
  const yieldNow = savingsYield(world)
  const apr = loanApr(world)
  if (rate >= 6 || reserve >= 20) {
    return `A higher simulated policy rate (${rate}%) and reserve requirement (${reserve}%) lift the savings yield to about ${yieldNow}% and the sample loan APR to about ${apr}%. Households earn a bit more on savings, loan payments rise, and toy prices cool as growth slows.`
  }
  if (rate <= 2 && reserve <= 8) {
    return `A lower simulated policy rate (${rate}%) and reserve requirement (${reserve}%) ease the savings yield to about ${yieldNow}% and the sample loan APR to about ${apr}%. Loans cost less, spending can rise, and the toy price index may drift up.`
  }
  return `The fictional reserve is near a middle setting: policy rate ${rate}%, reserve requirement ${reserve}%, savings yield about ${yieldNow}%, sample loan APR about ${apr}%. Small slider moves gently nudge savings, loan payments, and growth.`
}

export function ensureBanks<T extends BankWorld>(world: T): T {
  let next: T = {
    ...world,
    bankBranches: Array.isArray(world.bankBranches) ? world.bankBranches.filter((item) => !branchProblem(item)) : [],
    bankAccounts: Array.isArray(world.bankAccounts) ? world.bankAccounts.filter((item) => !accountProblem(item)) : [],
    bankLoans: Array.isArray(world.bankLoans) ? world.bankLoans.filter((item) => !loanProblem(item)) : [],
    bankLedger: Array.isArray(world.bankLedger) ? world.bankLedger.filter((item) => item && typeof item.text === 'string' && !BLOCKED.test(item.text)).slice(0, MAX_LEDGER) : [],
    bankPolicyRate: typeof world.bankPolicyRate === 'number' ? Math.max(0, Math.min(12, world.bankPolicyRate)) : 3,
    bankReserveRequirement: typeof world.bankReserveRequirement === 'number' ? Math.max(0, Math.min(40, world.bankReserveRequirement)) : 10,
  }
  if (world.banksReady !== true) {
    for (const spec of STARTERS) {
      if ((next.bankBranches ?? []).some((branch) => branch.name === spec.name)) continue
      next = placeBranch(next, spec.settlementId, spec)
    }
  }
  for (const settlement of next.settlements) {
    if ((next.bankBranches ?? []).some((branch) => branch.settlementId === settlement.id)) continue
    next = placeBranch(next, settlement.id, starterFor(settlement))
  }
  next = restamp(next)
  const accounts = seedAccounts(next)
  const focus = accounts.some((item) => item.id === world.bankAccountFocus) ? world.bankAccountFocus! : (accounts.find((item) => item.kind === 'checking')?.id ?? accounts[0]?.id ?? '')
  const branchFocus = (next.bankBranches ?? []).some((item) => item.id === world.bankFocus) ? world.bankFocus! : ((next.bankBranches ?? []).find((item) => item.settlementId === next.activeSettlementId)?.id ?? next.bankBranches?.[0]?.id ?? '')
  return {
    ...next,
    banksReady: true,
    bankAccounts: accounts,
    bankFocus: branchFocus,
    bankAccountFocus: focus,
    careerOpenings: bankJobs({ ...next, bankAccounts: accounts }),
  }
}

function branchProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A fictional bank branch is not valid.'
  const branch = value as BankBranch
  if (typeof branch.id !== 'string' || !branch.id || branch.id.length > 80) return 'A fictional bank branch id is not valid.'
  if (bankNameProblem(branch.name)) return 'A fictional bank branch name is not valid.'
  if (!BANK_KINDS.includes(branch.kind)) return 'A fictional bank branch kind is not valid.'
  if (typeof branch.settlementId !== 'string' || !branch.settlementId) return 'A fictional bank settlement is not valid.'
  if (![branch.row, branch.col, branch.atmRow, branch.atmCol].every((item) => Number.isInteger(item) && item >= 0 && item < 16)) return 'A fictional bank tile is not valid.'
  if (typeof branch.note !== 'string' || branch.note.length > 180) return 'A fictional bank note is not valid.'
  return ''
}

function accountProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A fictional virtual account is not valid.'
  const account = value as BankAccount
  if (typeof account.id !== 'string' || !account.id || account.id.length > 80) return 'A fictional virtual account id is not valid.'
  if (typeof account.tag !== 'string' || !/^DEMO-ACCT-\d{2,3}$/.test(account.tag)) return 'A fictional virtual account tag is not valid.'
  if (!ACCOUNT_KINDS.includes(account.kind)) return 'A fictional virtual account kind is not valid.'
  if (typeof account.ownerName !== 'string' || !account.ownerName || account.ownerName.length > 64) return 'A fictional virtual account owner is not valid.'
  if (typeof account.checking !== 'number' || account.checking < 0 || account.checking > 100000) return 'A fictional checking balance is not valid.'
  if (typeof account.savings !== 'number' || account.savings < 0 || account.savings > 100000) return 'A fictional savings balance is not valid.'
  return ''
}

function loanProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'A fictional virtual loan is not valid.'
  const loan = value as BankLoan
  if (typeof loan.id !== 'string' || !loan.id) return 'A fictional virtual loan id is not valid.'
  if (!LOAN_KINDS.includes(loan.kind)) return 'A fictional virtual loan kind is not valid.'
  if (typeof loan.principal !== 'number' || loan.principal <= 0 || loan.principal > 5000) return 'A fictional virtual loan principal is not valid.'
  if (typeof loan.remaining !== 'number' || loan.remaining < 0 || loan.remaining > 5000) return 'A fictional virtual loan balance is not valid.'
  if (typeof loan.apr !== 'number' || loan.apr < 0 || loan.apr > 18) return 'A fictional virtual loan APR is not valid.'
  return ''
}

export function worldBankProblem(world: {
  banksReady?: unknown
  bankBranches?: unknown
  bankAccounts?: unknown
  bankLoans?: unknown
  bankLedger?: unknown
  bankPolicyRate?: unknown
  bankReserveRequirement?: unknown
  bankFocus?: unknown
  bankAccountFocus?: unknown
}): string {
  if (world.banksReady !== undefined && typeof world.banksReady !== 'boolean') return 'Bank migration flag is not valid.'
  if (world.bankPolicyRate !== undefined && (typeof world.bankPolicyRate !== 'number' || world.bankPolicyRate < 0 || world.bankPolicyRate > 12)) return 'Simulated policy rate is not valid.'
  if (world.bankReserveRequirement !== undefined && (typeof world.bankReserveRequirement !== 'number' || world.bankReserveRequirement < 0 || world.bankReserveRequirement > 40)) return 'Simulated reserve requirement is not valid.'
  if (world.bankFocus !== undefined && (typeof world.bankFocus !== 'string' || world.bankFocus.length > 80)) return 'Bank focus is not valid.'
  if (world.bankAccountFocus !== undefined && (typeof world.bankAccountFocus !== 'string' || world.bankAccountFocus.length > 80)) return 'Virtual account focus is not valid.'
  if (world.bankBranches !== undefined) {
    if (!Array.isArray(world.bankBranches) || world.bankBranches.length > MAX_BRANCHES) return 'Fictional bank branch list is not valid.'
    for (const item of world.bankBranches) {
      const problem = branchProblem(item)
      if (problem) return problem
    }
  }
  if (world.bankAccounts !== undefined) {
    if (!Array.isArray(world.bankAccounts) || world.bankAccounts.length > MAX_ACCOUNTS) return 'Fictional virtual account list is not valid.'
    for (const item of world.bankAccounts) {
      const problem = accountProblem(item)
      if (problem) return problem
    }
  }
  if (world.bankLoans !== undefined) {
    if (!Array.isArray(world.bankLoans) || world.bankLoans.length > MAX_LOANS) return 'Fictional virtual loan list is not valid.'
    for (const item of world.bankLoans) {
      const problem = loanProblem(item)
      if (problem) return problem
    }
  }
  if (world.bankLedger !== undefined) {
    if (!Array.isArray(world.bankLedger) || world.bankLedger.length > MAX_LEDGER) return 'Simulated bank ledger is not valid.'
    for (const item of world.bankLedger) {
      if (!item || typeof item !== 'object' || typeof (item as BankLedgerEntry).text !== 'string' || (item as BankLedgerEntry).text.length > 240) return 'A simulated bank ledger entry is not valid.'
      if (BLOCKED.test((item as BankLedgerEntry).text)) return 'The simulated bank ledger cannot include real banking details.'
    }
  }
  return ''
}

export function renameBranch<T extends BankWorld>(world: T, branchId: string, name: string): { world?: T; error?: string; note?: string } {
  const problem = bankNameProblem(name)
  if (problem) return { error: problem }
  const branch = (world.bankBranches ?? []).find((item) => item.id === branchId)
  if (!branch) return { error: 'Choose a fictional bank branch.' }
  if ((world.bankBranches ?? []).some((item) => item.id !== branchId && item.name.toLowerCase() === name.trim().toLowerCase())) return { error: 'That fictional bank name is already in use.' }
  const next = { ...world, bankBranches: (world.bankBranches ?? []).map((item) => item.id === branchId ? { ...item, name: name.trim() } : item) }
  return { world: withLedger(next, ledgerEntry(next, 'branch', undefined, 0, `Renamed a fictional branch to ${name.trim()}. ${WORLD_BANK_BANNER}`)), note: `Renamed the fictional branch to ${name.trim()}.` }
}

export function placeCustomBranch<T extends BankWorld>(world: T, name: string, kind: BankKind = 'coop'): { world?: T; error?: string; note?: string } {
  const problem = bankNameProblem(name)
  if (problem) return { error: problem }
  if (!BANK_KINDS.includes(kind)) return { error: 'Choose a fictional branch kind.' }
  if ((world.bankBranches ?? []).length >= MAX_BRANCHES) return { error: 'The fictional world already has the maximum number of bank branches.' }
  const placed = placeBranch(world, world.activeSettlementId, { name: name.trim(), kind, note: 'Player-placed fictional branch. Virtual credits only.' })
  if ((placed.bankBranches ?? []).length === (world.bankBranches ?? []).length) return { error: 'No open tile is free for a fictional bank branch.' }
  const ready = ensureBanks(placed)
  return { world: withLedger(ready, ledgerEntry(ready, 'branch', undefined, 0, `Placed ${name.trim()} in the active fictional settlement. ${WORLD_BANK_BANNER}`)), note: `Placed fictional ${name.trim()} and a virtual ATM.` }
}

export function placeAtm<T extends BankWorld>(world: T, branchId: string): { world?: T; error?: string; note?: string } {
  const branch = (world.bankBranches ?? []).find((item) => item.id === branchId)
  if (!branch) return { error: 'Choose a fictional bank branch.' }
  let tiles = tilesOf(world, branch.settlementId)
  const spot = findSpot(tiles)
  if (!spot) return { error: 'No open tile is free for a virtual ATM.' }
  tiles = stamp(tiles, spot[0], spot[1], 'atm')
  const next = writeTiles({ ...world, bankBranches: (world.bankBranches ?? []).map((item) => item.id === branchId ? { ...item, atmRow: spot[0], atmCol: spot[1] } : item) }, branch.settlementId, tiles)
  return { world: withLedger(next, ledgerEntry(next, 'branch', undefined, 0, `Placed a virtual ATM for ${branch.name}. ${WORLD_BANK_BANNER}`)), note: `Placed a virtual ATM for ${branch.name}.` }
}

function patchAccount(accounts: BankAccount[], id: string, patch: Partial<BankAccount>): BankAccount[] {
  return accounts.map((item) => item.id === id ? { ...item, ...patch, checking: clampMoney(patch.checking ?? item.checking), savings: clampMoney(patch.savings ?? item.savings) } : item)
}

export function transferCredits<T extends BankWorld>(world: T, fromId: string, toId: string, amount: number): { world?: T; error?: string; note?: string } {
  const from = (world.bankAccounts ?? []).find((item) => item.id === fromId)
  const to = (world.bankAccounts ?? []).find((item) => item.id === toId)
  const value = round1(amount)
  if (!from || !to) return { error: 'Choose two fictional virtual accounts.' }
  if (from.id === to.id) return { error: 'Choose two different fictional virtual accounts.' }
  if (!Number.isFinite(value) || value <= 0) return { error: 'Enter a positive virtual-credit amount.' }
  const fromBalance = from.kind === 'savings' ? from.savings : from.checking
  if (fromBalance < value) return { error: 'That fictional account does not have enough virtual credits.' }
  let accounts = world.bankAccounts ?? []
  accounts = patchAccount(accounts, from.id, from.kind === 'savings' ? { savings: from.savings - value } : { checking: from.checking - value })
  accounts = patchAccount(accounts, to.id, to.kind === 'savings' ? { savings: to.savings + value } : { checking: to.checking + value })
  const next = { ...world, bankAccounts: accounts }
  const note = `Transferred ${value} virtual credits from ${from.tag} to ${to.tag}.`
  return { world: withLedger(next, ledgerEntry(next, 'transfer', from, value, `${note} ${WORLD_BANK_BANNER}`)), note }
}

export function depositPaychecks<T extends BankWorld>(world: T): { world?: T; error?: string; note?: string } {
  let next: T & TaxWorld = world as T & TaxWorld
  let paid = 0
  let grossTotal = 0
  let taxTotal = 0
  let netTotal = 0
  let sample = ''
  for (const job of world.careerOpenings ?? []) {
    if (job.status !== 'filled' || !job.assigneeId || job.assigneeId === 'owen-vane') continue
    const settlement = next.settlements.find((item) => item.id === job.settlementId)
    const household = settlement?.households.find((item) => item.memberIds.includes(job.assigneeId))
      ?? next.households.find((item) => item.memberIds.includes(job.assigneeId))
    const account = (next.bankAccounts ?? []).find((item) => item.kind === 'checking' && household && item.ownerId === household.id)
      ?? (next.bankAccounts ?? []).find((item) => item.kind === 'checking' && item.settlementId === job.settlementId)
    if (!account) continue
    const deposited = depositWithTax(next, {
      gross: job.wage,
      settlementId: job.settlementId,
      citizenId: job.assigneeId,
      citizenName: job.assigneeName || household?.name || 'A fictional citizen',
      accountId: account.id,
    })
    if (!deposited.world) continue
    next = deposited.world as T & TaxWorld
    paid += 1
    grossTotal += job.wage
    taxTotal += deposited.tax
    netTotal += deposited.net
    if (!sample) sample = deposited.note || ''
  }
  if (!paid) return { error: 'No filled fictional jobs are ready for a virtual paycheck deposit.' }
  const note = `Auto-deposited ${paid} fictional paychecks. Gross Pay ${round1(grossTotal)} − Income Tax ${round1(taxTotal)} = Net Deposit ${round1(netTotal)}. ${sample}`
  return { world: withLedger(next as T, ledgerEntry(next, 'paycheck', next.bankAccounts?.find((item) => item.kind === 'checking'), netTotal, `${note} ${WORLD_BANK_BANNER}`)), note }
}

function accrueInterest<T extends BankWorld>(world: T): T {
  const yieldNow = savingsYield(world) / 1000
  let next: T & TaxWorld = { ...world, bankAccounts: (world.bankAccounts ?? []).map((item) => ({ ...item, savings: clampMoney(item.savings * (1 + yieldNow)) })) } as T & TaxWorld
  for (const account of (world.bankAccounts ?? []).filter((item) => item.savings > 0).slice(0, 8)) {
    const earnedAmount = Math.max(1, round2(account.savings * Math.max(yieldNow, 0.01)))
    const taxed = chargeWithTax(next, {
      kind: 'Bank Savings Interest Tax',
      subtotal: earnedAmount,
      settlementId: account.settlementId,
      label: `Savings interest on ${account.tag}`,
      withheld: true,
      accountId: account.id,
    })
    if (!taxed.world) continue
    next = {
      ...taxed.world,
      bankAccounts: (taxed.world.bankAccounts ?? []).map((item) => item.id === account.id ? { ...item, savings: clampMoney(item.savings - taxed.tax) } : item),
    } as T & TaxWorld
  }
  return next as T
}

export function applyInterestTax<T extends BankWorld>(world: T): T {
  return accrueInterest(world)
}

export function applyBankDay<T extends BankWorld>(world: T): T {
  const deposited = depositPaychecks(world)
  const base = deposited.world ?? world
  const earned = accrueInterest(base)
  const levied = chargeHomeLevy(earned as T & TaxWorld)
  const taxedBusiness = chargeBusinessTax((levied.world ?? earned) as T & TaxWorld)
  const mortgaged = applyMortgageCycle(taxedBusiness as T & MortgageWorld)
  return withLedger(mortgaged as T, ledgerEntry(mortgaged, 'interest', mortgaged.bankAccounts?.find((item) => item.kind === 'savings'), savingsYield(mortgaged), `Savings yield ${savingsYield(mortgaged)}% applied, then fictional interest tax withheld. ${WORLD_BANK_BANNER}`))
}

export function applyBankSpan<T extends BankWorld>(world: T, days: number): T {
  let next = world
  const steps = Math.max(1, Math.min(12, Math.round(days)))
  for (let step = 0; step < steps; step += 1) next = applyBankDay(next)
  return next
}

export function openLoan<T extends BankWorld>(world: T, accountId: string, kind: LoanKind, principal: number, aprSlider: number): { world?: T; error?: string; note?: string } {
  if (!LOAN_KINDS.includes(kind)) return { error: 'Choose a fictional virtual loan type.' }
  if ((world.bankLoans ?? []).length >= MAX_LOANS) return { error: 'The fictional loan book is full.' }
  const account = (world.bankAccounts ?? []).find((item) => item.id === accountId)
  if (!account) return { error: 'Choose a fictional virtual account for the loan.' }
  const amount = round1(principal)
  if (!Number.isFinite(amount) || amount < 10 || amount > 400) return { error: 'Enter a fictional principal between 10 and 400 virtual credits.' }
  const apr = loanApr(world, aprSlider)
  const weeklyPayment = round1(amount / 16 + amount * (apr / 100) / 52)
  const loan: BankLoan = { id: `loan-${Date.now().toString(36)}`, kind, accountId, principal: amount, remaining: amount, apr, weeklyPayment, paid: 0 }
  const accounts = patchAccount(world.bankAccounts ?? [], account.id, { checking: account.checking + amount })
  const next = { ...world, bankAccounts: accounts, bankLoans: [...(world.bankLoans ?? []), loan] }
  const note = `Opened a fictional ${kind} for ${amount} virtual credits at ${apr}% simulated APR. Weekly payment ${weeklyPayment}.`
  return { world: withLedger(next, ledgerEntry(next, 'loan', account, amount, `${note} ${WORLD_BANK_BANNER}`)), note }
}

export function repayLoan<T extends BankWorld>(world: T, loanId: string, amount?: number): { world?: T; error?: string; note?: string } {
  const loan = (world.bankLoans ?? []).find((item) => item.id === loanId)
  if (!loan || loan.remaining <= 0) return { error: 'Choose an open fictional virtual loan.' }
  const account = (world.bankAccounts ?? []).find((item) => item.id === loan.accountId)
  if (!account) return { error: 'That fictional loan account is missing.' }
  const pay = round1(Math.min(loan.remaining, amount && amount > 0 ? amount : loan.weeklyPayment, account.checking))
  if (pay <= 0) return { error: 'That fictional account needs virtual credits to repay the loan.' }
  const remaining = round1(loan.remaining - pay)
  const accounts = patchAccount(world.bankAccounts ?? [], account.id, { checking: account.checking - pay })
  const loans = (world.bankLoans ?? []).map((item) => item.id === loanId ? { ...item, remaining, paid: round1(item.paid + pay) } : item)
  const next = { ...world, bankAccounts: accounts, bankLoans: loans }
  const note = remaining <= 0 ? `Paid off the fictional ${loan.kind}.` : `Paid down ${pay} virtual credits on the fictional ${loan.kind}. Remaining ${remaining}.`
  return { world: withLedger(next, ledgerEntry(next, 'repay', account, pay, `${note} ${WORLD_BANK_BANNER}`)), note }
}

export function exchangeCurrency<T extends BankWorld>(world: T, accountId: string, fromId: string, toId: string, amount: number): { world?: T; error?: string; note?: string } {
  const account = (world.bankAccounts ?? []).find((item) => item.id === accountId)
  const from = (world.currencies ?? []).find((item) => item.id === fromId)
  const to = (world.currencies ?? []).find((item) => item.id === toId)
  const value = round1(amount)
  if (!account) return { error: 'Choose a fictional virtual account for the exchange.' }
  if (!from || !to) return { error: 'Choose two fictional currencies.' }
  if (from.id === to.id) return { error: 'Choose two different fictional currencies.' }
  if (!Number.isFinite(value) || value <= 0) return { error: 'Enter a positive fictional currency amount.' }
  const credits = round1(value / Math.max(0.2, from.rate))
  if (account.checking < credits) return { error: 'That fictional account does not have enough virtual credits for this exchange.' }
  const received = round1(credits * to.rate)
  const back = round1(received / Math.max(0.2, to.rate))
  const accounts = patchAccount(world.bankAccounts ?? [], account.id, { checking: account.checking - credits + back })
  const exchanged = { ...world, bankAccounts: accounts }
  const taxed = chargeWithTax(exchanged as T & TaxWorld, {
    kind: 'Currency Exchange Fee / Levy',
    subtotal: credits,
    settlementId: account.settlementId,
    label: `Currency exchange fee on ${account.tag}`,
    payer: 'account',
    accountId: account.id,
  })
  if (taxed.error || !taxed.world) return { error: taxed.error || 'Could not apply the fictional exchange levy.' }
  const note = `Exchanged ${value} ${from.symbol} ${from.name} for ${received} ${to.symbol} ${to.name}. ${taxed.note}`
  return { world: withLedger(taxed.world as T, ledgerEntry(taxed.world, 'exchange', account, credits, `${note} ${WORLD_BANK_BANNER}`)), note }
}

export function setReserveControls<T extends BankWorld>(world: T, patch: { policyRate?: number; reserveRequirement?: number }): T {
  const next = {
    ...world,
    bankPolicyRate: patch.policyRate === undefined ? (world.bankPolicyRate ?? 3) : Math.max(0, Math.min(12, patch.policyRate)),
    bankReserveRequirement: patch.reserveRequirement === undefined ? (world.bankReserveRequirement ?? 10) : Math.max(0, Math.min(40, patch.reserveRequirement)),
  }
  return withLedger(next, ledgerEntry(next, 'reserve', undefined, next.bankPolicyRate, `${reserveExplanation(next)} ${WORLD_BANK_BANNER}`))
}

export function exportBankLedger(world: BankWorld): string {
  return JSON.stringify({
    format: 'gantryvane-fictional-bank-ledger',
    banner: WORLD_BANK_BANNER,
    policyRate: world.bankPolicyRate ?? 3,
    reserveRequirement: world.bankReserveRequirement ?? 10,
    accounts: (world.bankAccounts ?? []).map((item) => ({ tag: item.tag, kind: item.kind, ownerName: item.ownerName, checking: item.checking, savings: item.savings })),
    loans: world.bankLoans ?? [],
    ledger: world.bankLedger ?? [],
  }, null, 2)
}

export function banksFor(world: BankWorld, settlementId: string): BankBranch[] {
  return (world.bankBranches ?? []).filter((item) => item.settlementId === settlementId)
}

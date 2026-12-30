import { neighborhoodFor, neighborhoodScores, type House } from './houses'
import { chargeWithTax, ratesFor, treasuryBalances, type TaxWorld } from './worldTax'
import type { BankAccount, BankBranch, BankLedgerEntry } from './worldBank'
import type { Household } from './community'
import type { Settlement } from './settlements'
import type { School } from './schools'

export const MORTGAGE_BANNER = 'Simulated Virtual Mortgages — Educational Only (No Real Lending, Credit Pulls, or Financial Advice)'
export const MORTGAGE_TERMS = [10, 15, 20, 30] as const
export type MortgageTerm = (typeof MORTGAGE_TERMS)[number]
export type MortgageRateType = 'Fixed' | 'Adjustable'
export type MortgageStatus = 'active' | 'grace' | 'deferred' | 'paid' | 'sold'

export type MortgagePayment = {
  n: number
  principal: number
  interest: number
  escrow: number
  care: number
  extra: number
  total: number
  balance: number
}

export type VirtualMortgage = {
  id: string
  houseId: string
  houseName: string
  settlementId: string
  householdId: string
  householdName: string
  citizenId: string
  citizenName: string
  lenderId: string
  lenderName: string
  price: number
  downPayment: number
  originalLoan: number
  balance: number
  termYears: MortgageTerm
  paymentsLeft: number
  rateType: MortgageRateType
  apr: number
  escrow: boolean
  careReserve: boolean
  autoPay: boolean
  status: MortgageStatus
  missed: number
  homeValue: number
  interestPaid: number
  extraPaid: number
  escrowHeld: number
  careHeld: number
  history: MortgagePayment[]
}

export type MortgageWorld = Omit<TaxWorld, 'mortgages'> & {
  mortgages?: VirtualMortgage[]
  settlements: Settlement[]
  households: Household[]
  houses?: House[]
  schools?: School[]
  bankBranches?: BankBranch[]
  bankAccounts?: BankAccount[]
  bankLedger?: BankLedgerEntry[]
  bankPolicyRate?: number
  economyTick?: number
  economyCondition?: string
  mortgagesReady?: boolean
  mortgageFocus?: string
}

const MAX_MORTGAGES = 16
const MAX_HISTORY = 12
const STYLE_PRICE: Record<House['style'], number> = {
  cottage: 64,
  workshop: 72,
  duplex: 88,
  ecohome: 96,
  courtyard: 104,
  apartment: 112,
}
const BIOME_PRICE: Record<string, number> = {
  Coastal: 1.25,
  Mountain: 1.15,
  River: 1.05,
  Valley: 1,
  'High-Desert Solar': 0.9,
  'Desert Oasis': 0.85,
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function clampMoney(value: number): number {
  return Math.max(0, Math.min(100000, round2(value)))
}

export function mortgageApr(world: MortgageWorld, rateType: MortgageRateType, settlementId: string): number {
  const policy = world.bankPolicyRate ?? 3
  const settlement = world.settlements.find((item) => item.id === settlementId)
  const developing = Boolean(settlement?.country && settlement.country !== 'Brightvane Region')
  const base = rateType === 'Adjustable' ? policy + 1.8 : 3.2 + policy * 0.35
  return round2(Math.max(1.5, Math.min(12, base + (developing ? 0.4 : 0))))
}

export function homePrice(world: MortgageWorld, settlementId: string, house: House): number {
  const settlement = world.settlements.find((item) => item.id === settlementId)
  const biome = BIOME_PRICE[settlement?.biome ?? 'Valley'] ?? 1
  const developing = settlement?.country && settlement.country !== 'Brightvane Region' ? 0.72 : 1
  return round2((STYLE_PRICE[house.style] ?? 72) * biome * developing)
}

export function currentHomeValue(world: MortgageWorld, mortgage: Pick<VirtualMortgage, 'settlementId' | 'houseId' | 'price'>): number {
  const settlement = world.settlements.find((item) => item.id === mortgage.settlementId)
  const house = settlement?.houses.find((item) => item.id === mortgage.houseId)
  const hood = house && settlement ? neighborhoodFor(settlement.neighborhoods, house.row, house.col) : undefined
  const scores = hood && settlement ? neighborhoodScores(settlement.tiles, hood) : { livability: settlement?.livability ?? 60, walkability: 50, solar: 40 }
  const parks = settlement?.parks.length ?? 0
  const schools = (world.schools ?? []).filter((item) => item.settlementId === mortgage.settlementId).length
  const trees = settlement ? settlement.tiles.flat().filter((tile) => tile === 'trees').length : 0
  const cycle = world.economyCondition === 'Steady Growth' || world.economyCondition === 'Clean-Energy Dividend' ? 1 : 0
  const nudge = 1 + ((scores.livability - 60) / 500) + parks * 0.008 + schools * 0.006 + Math.min(12, trees) * 0.002 + (world.economyTick ?? 0) * 0.001 + cycle * 0.01
  return round2(Math.max(mortgage.price * 0.8, mortgage.price * nudge))
}

export function cyclePayment(balance: number, apr: number, paymentsLeft: number): number {
  if (balance <= 0 || paymentsLeft <= 0) return 0
  const rate = apr / 100 / 12
  if (rate <= 0) return round2(balance / paymentsLeft)
  const factor = (1 + rate) ** paymentsLeft
  return round2(balance * rate * factor / (factor - 1))
}

export function levyEscrow(world: MortgageWorld, settlementId: string): number {
  const rate = ratesFor(world, settlementId)['Property & Housing Levy']
  return round2(10 + round2(10 * rate / 100))
}

export function paymentBreakdown(world: MortgageWorld, mortgage: VirtualMortgage): { principal: number; interest: number; escrow: number; care: number; total: number; payment: number } {
  const payment = cyclePayment(mortgage.balance, mortgage.apr, mortgage.paymentsLeft)
  const interest = round2(mortgage.balance * (mortgage.apr / 100 / 12))
  const principal = round2(Math.min(mortgage.balance, Math.max(0, payment - interest)))
  const escrow = mortgage.escrow ? levyEscrow(world, mortgage.settlementId) : 0
  const care = mortgage.careReserve ? 0.4 : 0
  const total = round2(principal + interest + escrow + care)
  return { principal, interest, escrow, care, total, payment }
}

export function remainingInterest(balance: number, apr: number, paymentsLeft: number): number {
  let left = balance
  let interest = 0
  const payment = cyclePayment(balance, apr, paymentsLeft)
  for (let step = 0; step < paymentsLeft && left > 0.009; step += 1) {
    const slice = round2(left * (apr / 100 / 12))
    const principal = round2(Math.min(left, Math.max(0, payment - slice)))
    interest = round2(interest + slice)
    left = round2(left - principal)
  }
  return interest
}

export function amortizationPreview(balance: number, apr: number, paymentsLeft: number): { rows: MortgagePayment[]; years: { year: number; principal: number; interest: number; balance: number }[]; totalInterest: number; chart: { month: number; balance: number; interest: number }[] } {
  const rows: MortgagePayment[] = []
  const years: { year: number; principal: number; interest: number; balance: number }[] = []
  const chart: { month: number; balance: number; interest: number }[] = [{ month: 0, balance, interest: 0 }]
  let left = balance
  let paidInterest = 0
  let yearPrincipal = 0
  let yearInterest = 0
  const payment = cyclePayment(balance, apr, paymentsLeft)
  for (let n = 1; n <= paymentsLeft && left > 0.009; n += 1) {
    const interest = round2(left * (apr / 100 / 12))
    const principal = round2(Math.min(left, n === paymentsLeft ? left : Math.max(0, payment - interest)))
    left = round2(left - principal)
    paidInterest = round2(paidInterest + interest)
    yearPrincipal = round2(yearPrincipal + principal)
    yearInterest = round2(yearInterest + interest)
    const row = { n, principal, interest, escrow: 0, care: 0, extra: 0, total: round2(principal + interest), balance: left }
    if (n <= 12) rows.push(row)
    if (n % 12 === 0 || left <= 0.009) {
      years.push({ year: Math.ceil(n / 12), principal: yearPrincipal, interest: yearInterest, balance: left })
      yearPrincipal = 0
      yearInterest = 0
      chart.push({ month: n, balance: left, interest: paidInterest })
    }
  }
  return { rows, years, totalInterest: paidInterest, chart }
}

function householdAccounts(world: MortgageWorld, householdId: string): BankAccount[] {
  return (world.bankAccounts ?? []).filter((item) => item.ownerId === householdId || item.ownerId === `${householdId}-savings`)
}

export function householdFunds(world: MortgageWorld, householdId: string): number {
  return round2(householdAccounts(world, householdId).reduce((sum, item) => sum + item.checking + item.savings, 0))
}

function debitHousehold(accounts: BankAccount[], householdId: string, amount: number): BankAccount[] | null {
  let left = round2(amount)
  const next = accounts.map((item) => ({ ...item }))
  const order = next.filter((item) => item.ownerId === householdId || item.ownerId === `${householdId}-savings`)
  for (const account of order) {
    if (left <= 0) break
    const fromChecking = Math.min(account.checking, left)
    account.checking = clampMoney(account.checking - fromChecking)
    left = round2(left - fromChecking)
    const fromSavings = Math.min(account.savings, left)
    account.savings = clampMoney(account.savings - fromSavings)
    left = round2(left - fromSavings)
  }
  return left > 0.001 ? null : next
}

function creditHousehold(accounts: BankAccount[], householdId: string, amount: number): BankAccount[] {
  const checking = accounts.find((item) => item.kind === 'checking' && item.ownerId === householdId)
  if (!checking) return accounts
  return accounts.map((item) => item.id === checking.id ? { ...item, checking: clampMoney(item.checking + amount) } : item)
}

function lenderAccountId(branchId: string): string {
  return `acct-business-lender-${branchId}`.slice(0, 80)
}

function ensureLenderAccounts(world: MortgageWorld): BankAccount[] {
  const accounts = [...(world.bankAccounts ?? [])]
  for (const branch of world.bankBranches ?? []) {
    if (branch.kind === 'reserve') continue
    const id = lenderAccountId(branch.id)
    if (accounts.some((item) => item.id === id)) continue
    if (accounts.length >= 320) break
    accounts.push({
      id,
      tag: `DEMO-ACCT-${String(accounts.length + 1).padStart(2, '0')}`,
      kind: 'business',
      ownerId: `lender-${branch.id}`.slice(0, 80),
      ownerName: `${branch.name} mortgage desk`,
      settlementId: branch.settlementId,
      checking: 24,
      savings: 0,
    })
  }
  return accounts
}

function appendLedger(world: MortgageWorld, accountId: string, settlementId: string, amount: number, text: string): BankLedgerEntry[] {
  const entry: BankLedgerEntry = {
    id: `mortgage-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    at: Date.now(),
    tick: world.economyTick ?? 0,
    accountId,
    settlementId,
    type: 'mortgage',
    amount: round2(amount),
    text: text.slice(0, 240),
  }
  return [entry, ...(world.bankLedger ?? [])].slice(0, 40)
}

function findHouse(world: MortgageWorld, settlementId: string, houseId: string): { settlement: Settlement; house: House } | null {
  const settlement = world.settlements.find((item) => item.id === settlementId)
  const house = settlement?.houses.find((item) => item.id === houseId)
  return settlement && house ? { settlement, house } : null
}

function writeHouse(world: MortgageWorld, settlementId: string, houseId: string, householdId: string, residentIds: string[]): MortgageWorld {
  const settlements = world.settlements.map((settlement) => settlement.id !== settlementId ? settlement : {
    ...settlement,
    houses: settlement.houses.map((house) => house.id === houseId ? { ...house, householdId, residentIds } : house),
  })
  const houses = world.activeSettlementId === settlementId && world.houses
    ? world.houses.map((house) => house.id === houseId ? { ...house, householdId, residentIds } : house)
    : world.houses
  return { ...world, settlements, houses }
}

export function lenderChoices(world: MortgageWorld): BankBranch[] {
  return (world.bankBranches ?? []).filter((branch) => branch.kind === 'community' || branch.kind === 'exchange' || branch.kind === 'coop' || branch.kind === 'micro')
}

export function ensureMortgages<T extends MortgageWorld>(world: T): T {
  const mortgages = Array.isArray(world.mortgages) ? world.mortgages.filter((item) => item && typeof item.id === 'string').slice(0, MAX_MORTGAGES).map((item) => ({
    ...item,
    history: Array.isArray(item.history) ? item.history.slice(0, MAX_HISTORY) : [],
    homeValue: typeof item.homeValue === 'number' ? item.homeValue : item.price,
  })) : []
  const focus = mortgages.some((item) => item.id === world.mortgageFocus) ? world.mortgageFocus! : (mortgages[0]?.id ?? '')
  return {
    ...world,
    mortgagesReady: true,
    mortgages,
    mortgageFocus: focus,
    bankAccounts: ensureLenderAccounts(world),
  }
}

export function worldMortgageProblem(world: { mortgagesReady?: unknown; mortgages?: unknown; mortgageFocus?: unknown }): string {
  if (world.mortgagesReady !== undefined && typeof world.mortgagesReady !== 'boolean') return 'Mortgage migration flag is not valid.'
  if (world.mortgageFocus !== undefined && (typeof world.mortgageFocus !== 'string' || world.mortgageFocus.length > 80)) return 'Mortgage focus is not valid.'
  if (world.mortgages === undefined) return ''
  if (!Array.isArray(world.mortgages) || world.mortgages.length > MAX_MORTGAGES) return 'Virtual mortgage list is not valid.'
  for (const item of world.mortgages) {
    if (!item || typeof item !== 'object') return 'A virtual mortgage is not valid.'
    const mortgage = item as VirtualMortgage
    if (typeof mortgage.id !== 'string' || !mortgage.id || mortgage.id.length > 80) return 'A virtual mortgage id is not valid.'
    if (typeof mortgage.balance !== 'number' || mortgage.balance < 0 || mortgage.balance > 100000) return 'A virtual mortgage balance is not valid.'
    if (typeof mortgage.apr !== 'number' || mortgage.apr < 0 || mortgage.apr > 18) return 'A virtual mortgage APR is not valid.'
    if (!MORTGAGE_TERMS.includes(mortgage.termYears)) return 'A virtual mortgage term is not valid.'
    if (mortgage.history !== undefined && (!Array.isArray(mortgage.history) || mortgage.history.length > MAX_HISTORY)) return 'A virtual mortgage history is not valid.'
  }
  return ''
}

export function openMortgage<T extends MortgageWorld>(world: T, input: {
  settlementId: string
  houseId: string
  householdId: string
  lenderId: string
  downPercent: number
  termYears: number
  rateType: MortgageRateType
  escrow: boolean
  careReserve: boolean
  closingFee: boolean
}): { world?: T; error?: string; note?: string } {
  const found = findHouse(world, input.settlementId, input.houseId)
  if (!found) return { error: 'Choose a fictional house to finance.' }
  if ((world.mortgages ?? []).some((item) => item.settlementId === input.settlementId && item.houseId === input.houseId && (item.status === 'active' || item.status === 'grace' || item.status === 'deferred'))) {
    return { error: 'That fictional house already has an active virtual mortgage.' }
  }
  if ((world.mortgages ?? []).length >= MAX_MORTGAGES) return { error: 'The fictional mortgage book is full.' }
  const household = found.settlement.households.find((item) => item.id === input.householdId) ?? world.households.find((item) => item.id === input.householdId)
  if (!household) return { error: 'Choose a fictional household borrower.' }
  if (found.house.householdId && found.house.householdId !== household.id) return { error: 'That fictional house is already assigned to another household.' }
  const lender = lenderChoices(world).find((item) => item.id === input.lenderId)
  if (!lender) return { error: 'Choose a fictional lender bank.' }
  if (!MORTGAGE_TERMS.includes(input.termYears as MortgageTerm)) return { error: 'Choose a 10, 15, 20, or 30 year simulated term.' }
  const downPercent = Math.max(5, Math.min(50, Math.round(input.downPercent)))
  const price = homePrice(world, found.settlement.id, found.house)
  const downPayment = round2(price * downPercent / 100)
  const principal = round2(price - downPayment)
  if (householdFunds(world, household.id) < downPayment + (input.closingFee ? 3.2 : 0)) return { error: 'That fictional household needs more virtual checking or savings for the down payment and closing fee.' }
  let accounts = debitHousehold(ensureLenderAccounts(world), household.id, downPayment)
  if (!accounts) return { error: 'That fictional household account could not cover the virtual down payment.' }
  let next: T = { ...world, bankAccounts: accounts }
  if (input.closingFee) {
    const checking = (next.bankAccounts ?? []).find((item) => item.kind === 'checking' && item.ownerId === household.id)
    if (!checking || checking.checking < 3.2) {
      const savings = (next.bankAccounts ?? []).find((item) => item.kind === 'savings' && item.ownerId === household.id && item.savings > 0)
      if (!checking || !savings) return { error: 'That fictional household needs virtual credits for the closing fee.' }
      const move = round2(Math.min(savings.savings, 3.2 - checking.checking))
      next = {
        ...next,
        bankAccounts: (next.bankAccounts ?? []).map((item) => item.id === savings.id ? { ...item, savings: clampMoney(item.savings - move) } : item.id === checking.id ? { ...item, checking: clampMoney(item.checking + move) } : item),
      }
    }
    const payer = (next.bankAccounts ?? []).find((item) => item.kind === 'checking' && item.ownerId === household.id)
    const taxed = chargeWithTax(next, {
      kind: 'Land, Construction & Asset Purchase Fee',
      subtotal: 3,
      settlementId: found.settlement.id,
      citizenId: household.memberIds[0] ?? '',
      citizenName: household.name,
      label: `Mortgage closing fee for ${found.house.name}`,
      payer: 'account',
      accountId: payer?.id,
    })
    if (taxed.error || !taxed.world) return { error: taxed.error || 'Could not record the fictional closing fee.' }
    next = taxed.world as T
  }
  const citizenId = household.memberIds[0] ?? ''
  const citizenName = found.settlement.residents.find((item) => item.id === citizenId)?.name ?? household.name
  const apr = mortgageApr(next, input.rateType, found.settlement.id)
  const paymentsLeft = input.termYears * 12
  const mortgage: VirtualMortgage = {
    id: `mortgage-${Date.now().toString(36)}`,
    houseId: found.house.id,
    houseName: found.house.name,
    settlementId: found.settlement.id,
    householdId: household.id,
    householdName: household.name,
    citizenId,
    citizenName,
    lenderId: lender.id,
    lenderName: lender.name,
    price,
    downPayment,
    originalLoan: principal,
    balance: principal,
    termYears: input.termYears as MortgageTerm,
    paymentsLeft,
    rateType: input.rateType,
    apr,
    escrow: input.escrow,
    careReserve: input.careReserve,
    autoPay: true,
    status: 'active',
    missed: 0,
    homeValue: price,
    interestPaid: 0,
    extraPaid: 0,
    escrowHeld: 0,
    careHeld: 0,
    history: [],
  }
  mortgage.homeValue = currentHomeValue(next, mortgage)
  const assigned = writeHouse(next, found.settlement.id, found.house.id, household.id, household.memberIds.slice(0, 6))
  const note = `${household.name} financed fictional ${found.house.name} for ${price} virtual credits. Down payment ${downPayment}. Loan ${principal} at ${apr}% ${input.rateType}. ${MORTGAGE_BANNER}`
  return {
    world: {
      ...assigned,
      mortgages: [mortgage, ...(next.mortgages ?? [])].slice(0, MAX_MORTGAGES),
      mortgageFocus: mortgage.id,
      bankLedger: appendLedger(assigned, lenderAccountId(lender.id), found.settlement.id, principal, note),
    } as T,
    note,
  }
}

function replaceMortgage<T extends MortgageWorld>(world: T, mortgage: VirtualMortgage): T {
  return { ...world, mortgages: (world.mortgages ?? []).map((item) => item.id === mortgage.id ? mortgage : item), mortgageFocus: mortgage.id }
}

export function payMortgage<T extends MortgageWorld>(world: T, mortgageId: string, extra = 0): { world?: T; error?: string; note?: string } {
  const current = (world.mortgages ?? []).find((item) => item.id === mortgageId)
  if (!current || current.status === 'paid' || current.status === 'sold') return { error: 'Choose an active fictional mortgage.' }
  const live = current.rateType === 'Adjustable' ? { ...current, apr: mortgageApr(world, 'Adjustable', current.settlementId) } : current
  const quote = paymentBreakdown(world, live)
  const extraPay = round2(Math.max(0, extra))
  const due = round2(quote.total + extraPay)
  if (householdFunds(world, live.householdId) < due) {
    const missed = live.missed + 1
    const note = `${live.householdName} missed a fictional mortgage cycle. A grace period is open, and Restructure or Deferment can ease the next virtual payment. ${MORTGAGE_BANNER}`
    return { world: replaceMortgage(world, { ...live, missed, status: 'grace', homeValue: currentHomeValue(world, live) }), note }
  }
  const borrowerShare = round2(due - quote.escrow)
  const accounts = debitHousehold(world.bankAccounts ?? [], live.householdId, borrowerShare)
  if (!accounts) return { error: 'That fictional household account could not cover the virtual mortgage payment.' }
  let next: T = { ...world, bankAccounts: accounts }
  const interest = quote.interest
  const principalPaid = round2(Math.min(live.balance, quote.principal + extraPay))
  const lenderId = lenderAccountId(live.lenderId)
  next = {
    ...next,
    bankAccounts: (next.bankAccounts ?? []).map((item) => item.id === lenderId ? { ...item, checking: clampMoney(item.checking + interest) } : item),
  }
  if (interest > 0) {
    const taxed = chargeWithTax(next, {
      kind: 'Business & Enterprise Profit Tax',
      subtotal: Math.max(interest, 1),
      settlementId: live.settlementId,
      label: `Mortgage interest revenue for ${live.lenderName}`,
      payer: 'account',
      accountId: lenderId,
    })
    if (taxed.world) next = taxed.world as T
  }
  if (live.escrow) {
    const levyTotal = levyEscrow(next, live.settlementId)
    const checking = (next.bankAccounts ?? []).find((item) => item.kind === 'checking' && item.ownerId === live.householdId)
    if (!checking || checking.checking < levyTotal) {
      const savings = (next.bankAccounts ?? []).find((item) => item.kind === 'savings' && (item.ownerId === live.householdId || item.ownerId === `${live.householdId}-savings`) && item.savings > 0)
      if (checking && savings) {
        const move = round2(Math.min(savings.savings, levyTotal - checking.checking))
        next = {
          ...next,
          bankAccounts: (next.bankAccounts ?? []).map((item) => item.id === savings.id ? { ...item, savings: clampMoney(item.savings - move) } : item.id === checking.id ? { ...item, checking: clampMoney(item.checking + move) } : item),
        }
      }
    }
    const payer = (next.bankAccounts ?? []).find((item) => item.kind === 'checking' && item.ownerId === live.householdId)
    const levied = chargeWithTax(next, {
      kind: 'Property & Housing Levy',
      subtotal: 10,
      settlementId: live.settlementId,
      citizenId: live.citizenId,
      citizenName: live.citizenName,
      label: `Mortgage escrow levy for ${live.houseName}`,
      payer: payer ? 'account' : undefined,
      accountId: payer?.id,
    })
    if (levied.error || !levied.world) return { error: levied.error || 'Could not send the fictional property-tax escrow.' }
    next = levied.world as T
  }
  const balance = round2(Math.max(0, live.balance - principalPaid))
  const paymentsLeft = balance <= 0.009 ? 0 : Math.max(0, live.paymentsLeft - 1)
  const payment: MortgagePayment = {
    n: live.termYears * 12 - live.paymentsLeft + 1,
    principal: quote.principal,
    interest,
    escrow: quote.escrow,
    care: quote.care,
    extra: extraPay,
    total: due,
    balance,
  }
  const updated: VirtualMortgage = {
    ...live,
    balance,
    paymentsLeft,
    status: balance <= 0.009 ? 'paid' : 'active',
    missed: 0,
    homeValue: currentHomeValue(next, live),
    interestPaid: round2(live.interestPaid + interest),
    extraPaid: round2(live.extraPaid + extraPay),
    escrowHeld: round2(live.escrowHeld + quote.escrow),
    careHeld: round2(live.careHeld + quote.care),
    history: [payment, ...live.history].slice(0, MAX_HISTORY),
    apr: live.apr,
  }
  const beforeInterest = remainingInterest(live.balance, live.apr, live.paymentsLeft)
  const afterInterest = remainingInterest(balance, live.apr, Math.max(1, paymentsLeft))
  const saved = extraPay > 0 ? round2(Math.max(0, beforeInterest - afterInterest)) : 0
  const note = extraPay > 0
    ? `Paid ${due} virtual credits, including ${extraPay} extra toward principal. Interest saved about ${saved}. Remaining balance ${balance}. ${MORTGAGE_BANNER}`
    : `Paid ${due} virtual credits: Principal ${quote.principal} + Interest ${interest} + Property Tax Escrow ${quote.escrow} + Care Reserve ${quote.care} = Total Payment ${quote.total}. Remaining balance ${balance}. ${MORTGAGE_BANNER}`
  const savedWorld = replaceMortgage(next, updated)
  return {
    world: { ...savedWorld, bankLedger: appendLedger(savedWorld, lenderId, live.settlementId, due, note) },
    note,
  }
}

export function refinanceMortgage<T extends MortgageWorld>(world: T, mortgageId: string, termYears: number, rateType: MortgageRateType): { world?: T; error?: string; note?: string } {
  const current = (world.mortgages ?? []).find((item) => item.id === mortgageId)
  if (!current || (current.status !== 'active' && current.status !== 'grace' && current.status !== 'deferred')) return { error: 'Choose an active fictional mortgage to refinance.' }
  if (!MORTGAGE_TERMS.includes(termYears as MortgageTerm)) return { error: 'Choose a 10, 15, 20, or 30 year simulated term.' }
  const apr = mortgageApr(world, rateType, current.settlementId)
  const checking = (world.bankAccounts ?? []).find((item) => item.kind === 'checking' && item.ownerId === current.householdId)
  let next: T = world
  if (checking && checking.checking >= 2.1) {
    const taxed = chargeWithTax(world, {
      kind: 'Land, Construction & Asset Purchase Fee',
      subtotal: 2,
      settlementId: current.settlementId,
      citizenId: current.citizenId,
      citizenName: current.citizenName,
      label: `Refinance closing fee for ${current.houseName}`,
      payer: 'account',
      accountId: checking.id,
    })
    if (taxed.world) next = taxed.world as T
  }
  const paymentsLeft = termYears * 12
  const payment = cyclePayment(current.balance, apr, paymentsLeft)
  const note = `Refinanced fictional ${current.houseName} to ${apr}% ${rateType} for ${termYears} years. New cycle principal and interest ${payment}. Previous APR ${current.apr}%. ${MORTGAGE_BANNER}`
  const updated: VirtualMortgage = { ...current, termYears: termYears as MortgageTerm, paymentsLeft, rateType, apr, status: 'active', missed: 0, homeValue: currentHomeValue(next, current) }
  const saved = replaceMortgage(next, updated)
  return { world: { ...saved, bankLedger: appendLedger(saved, lenderAccountId(current.lenderId), current.settlementId, current.balance, note) }, note }
}

export function restructureMortgage<T extends MortgageWorld>(world: T, mortgageId: string, mode: 'restructure' | 'defer'): { world?: T; error?: string; note?: string } {
  const current = (world.mortgages ?? []).find((item) => item.id === mortgageId)
  if (!current || current.status === 'paid' || current.status === 'sold') return { error: 'Choose a fictional mortgage that needs a gentler payment plan.' }
  if (mode === 'defer') {
    const note = `Deferred one fictional cycle for ${current.houseName}. The balance stays educational and no real collection step was used. ${MORTGAGE_BANNER}`
    return { world: replaceMortgage(world, { ...current, status: 'deferred', missed: 0 }), note }
  }
  const termYears: MortgageTerm = current.termYears === 30 ? 30 : current.termYears === 20 ? 30 : current.termYears === 15 ? 20 : 15
  const paymentsLeft = Math.max(current.paymentsLeft + 24, termYears * 12)
  const note = `Restructured fictional ${current.houseName} onto a longer simulated term so the cycle payment is gentler. ${MORTGAGE_BANNER}`
  return { world: replaceMortgage(world, { ...current, termYears, paymentsLeft, status: 'active', missed: 0 }), note }
}

export function sellMortgagedHome<T extends MortgageWorld>(world: T, mortgageId: string): { world?: T; error?: string; note?: string } {
  const current = (world.mortgages ?? []).find((item) => item.id === mortgageId)
  if (!current || current.status === 'sold') return { error: 'Choose a fictional mortgaged home to sell.' }
  const value = currentHomeValue(world, current)
  const closing = 3
  const equity = round2(Math.max(0, value - current.balance - closing))
  let next: T = world
  const checking = (world.bankAccounts ?? []).find((item) => item.kind === 'checking' && item.ownerId === current.householdId)
  if (checking) {
    const taxed = chargeWithTax(world, {
      kind: 'Land, Construction & Asset Purchase Fee',
      subtotal: closing,
      settlementId: current.settlementId,
      citizenId: current.citizenId,
      citizenName: current.citizenName,
      label: `Home sale closing fee for ${current.houseName}`,
      payer: checking.checking >= closing * 1.1 ? 'account' : undefined,
      accountId: checking.id,
    })
    if (taxed.world) next = taxed.world as T
  }
  next = { ...next, bankAccounts: creditHousehold(next.bankAccounts ?? [], current.householdId, equity) }
  const note = `Sold fictional ${current.houseName}. Paid off ${current.balance} and returned equity ${equity} to ${current.householdName}. ${MORTGAGE_BANNER}`
  const saved = replaceMortgage(next, { ...current, balance: 0, paymentsLeft: 0, status: 'sold', homeValue: value })
  return { world: { ...saved, bankLedger: appendLedger(saved, checking?.id ?? '', current.settlementId, equity, note) }, note }
}

export function applyMortgageCycle<T extends MortgageWorld>(world: T): T {
  let next: T = world
  for (const mortgage of world.mortgages ?? []) {
    if (!mortgage.autoPay || (mortgage.status !== 'active' && mortgage.status !== 'grace')) continue
    const paid = payMortgage(next, mortgage.id)
    if (paid.world) next = paid.world
  }
  const refreshed = (next.mortgages ?? []).map((item) => item.status === 'sold' || item.status === 'paid' ? item : { ...item, homeValue: currentHomeValue(next, item) })
  return { ...next, mortgages: refreshed }
}

export function mortgagePortfolio(world: MortgageWorld): { count: number; balance: number; treasury: number } {
  const active = (world.mortgages ?? []).filter((item) => item.status === 'active' || item.status === 'grace' || item.status === 'deferred')
  return {
    count: active.length,
    balance: round2(active.reduce((sum, item) => sum + item.balance, 0)),
    treasury: treasuryBalances(world).all,
  }
}

export function escrowedHouse(world: { mortgages?: VirtualMortgage[] }, settlementId: string, houseId: string): boolean {
  return (world.mortgages ?? []).some((item) => item.escrow && item.settlementId === settlementId && item.houseId === houseId && (item.status === 'active' || item.status === 'grace' || item.status === 'deferred'))
}

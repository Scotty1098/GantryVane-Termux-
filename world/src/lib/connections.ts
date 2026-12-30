import { loadJson, saveJson, uid } from './storage'

export const SAMPLE_ONLY_LABEL = 'Sample / Demo Only — Not Connected to Real Accounts'

export type BankLink = {
  id: string
  label: string
  masked: string
  balance: number
  scopes: string[]
  connectedAt: number
}

export type BrokerageLink = {
  id: string
  label: string
  masked: string
  holdings: { symbol: string; name: string; shares: number; price: number }[]
  draftApproval: boolean
  connectedAt: number
}

export type PhonePermission = 'links' | 'alerts' | 'voice'

export type PhonePair = {
  id: string
  nickname: string
  permissions: PhonePermission[]
  active: boolean
  pairedAt: number
}

export const SAMPLE_BANKS = [
  { id: 'checking', label: 'Sample Checking Bank', masked: '••••1024', balance: 4280.42 },
  { id: 'credit', label: 'Sample Credit Union', masked: '••••7740', balance: 2160.18 },
  { id: 'savings', label: 'Sample Savings Bank', masked: '••••3391', balance: 12640 },
] as const

export const SAMPLE_BROKERS = [
  {
    id: 'brokerage',
    label: 'Sample Growth Account',
    masked: '••••4821',
    holdings: [
      { symbol: 'SMPA', name: 'Sample Market ETF', shares: 18, price: 112.4 },
      { symbol: 'EVTX', name: 'Sample EV Index', shares: 12, price: 46.2 },
    ],
  },
  {
    id: 'retirement',
    label: 'Sample Retirement Account',
    masked: '••••1906',
    holdings: [
      { symbol: 'RBOT', name: 'Sample Robotics Fund', shares: 9, price: 38.75 },
      { symbol: 'CASH', name: 'Sample Treasury Fund', shares: 40, price: 25.1 },
    ],
  },
] as const

const BANK_KEY = 'fl-bank-links'
const BROKER_KEY = 'fl-brokerage-links'
const PHONE_KEY = 'fl-phone-pairs'

export function loadBankLinks(): BankLink[] {
  return loadJson<BankLink[]>(BANK_KEY, [])
}

export function saveBankLinks(links: BankLink[]): void {
  saveJson(BANK_KEY, links)
}

export function loadBrokerageLinks(): BrokerageLink[] {
  return loadJson<BrokerageLink[]>(BROKER_KEY, [])
}

export function saveBrokerageLinks(links: BrokerageLink[]): void {
  saveJson(BROKER_KEY, links)
}

export function loadPhonePairs(): PhonePair[] {
  return loadJson<PhonePair[]>(PHONE_KEY, [])
}

export function savePhonePairs(pairs: PhonePair[]): void {
  saveJson(PHONE_KEY, pairs)
}

export function createBankLink(bankId: string, scopes: string[]): BankLink {
  const bank = SAMPLE_BANKS.find((item) => item.id === bankId) ?? SAMPLE_BANKS[0]
  return {
    id: uid('bank'),
    label: bank.label,
    masked: bank.masked,
    balance: bank.balance,
    scopes,
    connectedAt: Date.now(),
  }
}

export function createBrokerageLink(brokerId: string, draftApproval: boolean): BrokerageLink {
  const broker = SAMPLE_BROKERS.find((item) => item.id === brokerId) ?? SAMPLE_BROKERS[0]
  return {
    id: uid('broker'),
    label: broker.label,
    masked: broker.masked,
    holdings: broker.holdings.map((item) => ({ ...item })),
    draftApproval,
    connectedAt: Date.now(),
  }
}

export function looksLikePhoneNumber(value: string): boolean {
  const digits = value.replace(/\D/g, '')
  return digits.length >= 7 || /\b(?:imei|otp|password)\b/i.test(value)
}

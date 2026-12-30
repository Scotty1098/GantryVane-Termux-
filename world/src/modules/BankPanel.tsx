import { useMemo, useState } from 'react'
import { autoSaveNote, recordEvent } from '../lib/aiLog'
import {
  BANK_KINDS,
  LOAN_KINDS,
  WORLD_BANK_BANNER,
  depositPaychecks,
  exchangeCurrency,
  exportBankLedger,
  loanApr,
  openLoan,
  placeAtm,
  placeCustomBranch,
  renameBranch,
  repayLoan,
  reserveExplanation,
  savingsYield,
  setReserveControls,
  transferCredits,
  type BankKind,
  type BankWorld,
  type LoanKind,
} from '../lib/worldBank'
import { SAFETY_EMERGENCY } from '../lib/worldModel'
import type { WorldSave } from '../lib/worldModel'
import { MortgageDesk } from './MortgagePanel'

export function BankPanel({ world, persist, setStatus }: { world: WorldSave; persist: (world: WorldSave) => void; setStatus: (note: string) => void }) {
  const bank = world as WorldSave & BankWorld
  const [note, setNote] = useState('')
  const [rename, setRename] = useState('')
  const [placeName, setPlaceName] = useState('Brightvane Neighborhood Co-op')
  const [placeKind, setPlaceKind] = useState<BankKind>('coop')
  const [fromId, setFromId] = useState('')
  const [toId, setToId] = useState('')
  const [amount, setAmount] = useState('6')
  const [loanKind, setLoanKind] = useState<LoanKind>('Home Loan')
  const [principal, setPrincipal] = useState('40')
  const [aprSlider, setAprSlider] = useState(bank.bankPolicyRate ?? 3)
  const [fromCurrency, setFromCurrency] = useState('')
  const [toCurrency, setToCurrency] = useState('')
  const [fxAmount, setFxAmount] = useState('10')
  const [accountFilter, setAccountFilter] = useState('all')
  const [townFilter, setTownFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const branches = bank.bankBranches ?? []
  const accounts = bank.bankAccounts ?? []
  const loans = bank.bankLoans ?? []
  const currencies = bank.currencies ?? []
  const focus = branches.find((item) => item.id === bank.bankFocus) ?? branches[0]
  const account = accounts.find((item) => item.id === (fromId || bank.bankAccountFocus)) ?? accounts[0]
  const ledger = useMemo(() => (bank.bankLedger ?? []).filter((item) => {
    if (accountFilter !== 'all' && item.accountId !== accountFilter) return false
    if (townFilter !== 'all' && item.settlementId !== townFilter) return false
    if (typeFilter !== 'all' && item.type !== typeFilter) return false
    return true
  }), [accountFilter, bank.bankLedger, townFilter, typeFilter])

  const finish = (result: { world?: WorldSave; error?: string; note?: string }, title: string) => {
    if (result.error || !result.world) {
      const error = result.error || 'Could not update that fictional bank action.'
      setNote(error)
      setStatus(error)
      return
    }
    persist(result.world)
    const text = result.note || title
    setNote(text)
    recordEvent('Civic', title, text)
    autoSaveNote(title, `${WORLD_BANK_BANNER} ${text}`, 'Village & Jobs', 'world')
    setStatus(text)
  }

  const download = () => {
    const blob = new Blob([exportBankLedger(bank)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'fictional-bank-ledger.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="panel stack" id="bank-panel">
      <h2 style={{ margin: 0 }}>Fictional Banks & Virtual Accounts</h2>
      <span className="alliance-banner">{WORLD_BANK_BANNER}</span>
      <p className="muted">Toy classroom banks for the fictional AI World. Virtual credits only. Account tags look like DEMO-ACCT-01. No real banks, logins, routing numbers, cards, or payment processing. {SAFETY_EMERGENCY}</p>
      {note && <p className="banner" id="bank-action-note">{note}</p>}

      <h3 style={{ margin: 0 }}>Bank Branches & ATM Kiosks</h3>
      <div className="economy-cards">
        {branches.map((branch) => (
          <article className="card" key={branch.id}>
            <strong>{branch.name}</strong>
            <p className="muted">{bank.settlements.find((item) => item.id === branch.settlementId)?.name ?? branch.settlementId} · {branch.kind}</p>
            <p>{branch.note}</p>
            {branch.kind === 'community' && <div className="bank-vault" aria-label="Fictional vault display">Vault</div>}
            <button className="ghost" onClick={() => persist({ ...world, bankFocus: branch.id })}>Open branch</button>
          </article>
        ))}
      </div>
      {focus && (
        <div className="card stack">
          <strong>{focus.name}</strong>
          <p className="muted">Virtual ATM at row {focus.atmRow + 1}, column {focus.atmCol + 1}. Editable fictional name.</p>
          <label className="field">Rename branch
            <input aria-label="Rename fictional bank" value={rename} onChange={(event) => setRename(event.target.value)} placeholder={focus.name} />
          </label>
          <div className="row">
            <button onClick={() => finish(renameBranch(world, focus.id, rename || focus.name), 'Rename fictional bank')}>Save fictional name</button>
            <button className="ghost" onClick={() => finish(placeAtm(world, focus.id), 'Place virtual ATM')}>Place virtual ATM</button>
          </div>
        </div>
      )}
      <div className="row">
        <label className="field">New fictional branch
          <input aria-label="New fictional bank name" value={placeName} onChange={(event) => setPlaceName(event.target.value)} />
        </label>
        <label className="field">Branch kind
          <select aria-label="Fictional branch kind" value={placeKind} onChange={(event) => setPlaceKind(event.target.value as BankKind)}>
            {BANK_KINDS.map((kind) => <option key={kind} value={kind}>{kind}</option>)}
          </select>
        </label>
        <button onClick={() => finish(placeCustomBranch(world, placeName, placeKind), 'Place fictional bank')}>Place bank branch</button>
      </div>

      <h3 style={{ margin: 0 }}>Virtual Household & Council Accounts</h3>
      <div className="economy-table economy-stack">
        <table>
          <thead><tr><th>Tag</th><th>Owner</th><th>Kind</th><th>Checking</th><th>Savings</th></tr></thead>
          <tbody>
            {accounts.slice(0, 24).map((item) => (
              <tr key={item.id}>
                <td data-label="Tag">{item.tag}</td>
                <td data-label="Owner">{item.ownerName}</td>
                <td data-label="Kind">{item.kind}</td>
                <td data-label="Checking">{item.checking}</td>
                <td data-label="Savings">{item.savings}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row">
        <button onClick={() => finish(depositPaychecks(world), 'Deposit fictional paychecks')}>Auto-Deposit Paychecks</button>
      </div>

      <h3 style={{ margin: 0 }}>Transfers</h3>
      <div className="row">
        <label className="field">From
          <select aria-label="Transfer from account" value={fromId || account?.id || ''} onChange={(event) => setFromId(event.target.value)}>
            {accounts.map((item) => <option key={item.id} value={item.id}>{item.tag} · {item.ownerName}</option>)}
          </select>
        </label>
        <label className="field">To
          <select aria-label="Transfer to account" value={toId || accounts[1]?.id || ''} onChange={(event) => setToId(event.target.value)}>
            {accounts.map((item) => <option key={item.id} value={item.id}>{item.tag} · {item.ownerName}</option>)}
          </select>
        </label>
        <label className="field">Virtual credits
          <input aria-label="Transfer amount" value={amount} onChange={(event) => setAmount(event.target.value)} />
        </label>
        <button onClick={() => finish(transferCredits(world, fromId || account?.id || '', toId || accounts[1]?.id || '', Number(amount)), 'Transfer virtual credits')}>Transfer virtual credits</button>
      </div>

      <h3 style={{ margin: 0 }}>Educational Loans & Mortgages</h3>
      <div className="row">
        <label className="field">Loan type
          <select aria-label="Virtual loan type" value={loanKind} onChange={(event) => setLoanKind(event.target.value as LoanKind)}>
            {LOAN_KINDS.map((kind) => <option key={kind} value={kind}>{kind}</option>)}
          </select>
        </label>
        <label className="field">Principal
          <input aria-label="Virtual loan principal" value={principal} onChange={(event) => setPrincipal(event.target.value)} />
        </label>
        <label className="field">Simulated APR {loanApr(bank, aprSlider)}%
          <input aria-label="Simulated APR slider" type="range" min={0} max={12} step={0.5} value={aprSlider} onChange={(event) => setAprSlider(Number(event.target.value))} />
        </label>
        <button onClick={() => finish(openLoan(world, account?.id || '', loanKind, Number(principal), aprSlider), 'Open virtual loan')}>Open virtual loan</button>
      </div>
      {loans.map((loan) => (
        <article className="card stack" key={loan.id}>
          <strong>{loan.kind}</strong>
          <p>Principal {loan.principal} · remaining {loan.remaining} · APR {loan.apr}% · weekly payment {loan.weeklyPayment}</p>
          <div className="bar-track" aria-label="Loan payoff bar"><div className="bar-fill" style={{ width: `${Math.max(0, Math.min(100, (loan.paid / Math.max(1, loan.principal)) * 100))}%` }} /></div>
          <button onClick={() => finish(repayLoan(world, loan.id), 'Repay virtual loan')}>Repay / Pay Down</button>
        </article>
      ))}

      <h3 style={{ margin: 0 }}>Multi-Currency Exchange Desk</h3>
      <div className="row">
        <label className="field">From currency
          <select aria-label="Exchange from currency" value={fromCurrency || currencies[0]?.id || ''} onChange={(event) => setFromCurrency(event.target.value)}>
            {currencies.map((item) => <option key={item.id} value={item.id}>{item.name} {item.symbol}</option>)}
          </select>
        </label>
        <label className="field">To currency
          <select aria-label="Exchange to currency" value={toCurrency || currencies[1]?.id || ''} onChange={(event) => setToCurrency(event.target.value)}>
            {currencies.map((item) => <option key={item.id} value={item.id}>{item.name} {item.symbol}</option>)}
          </select>
        </label>
        <label className="field">Amount
          <input aria-label="Exchange amount" value={fxAmount} onChange={(event) => setFxAmount(event.target.value)} />
        </label>
        <button onClick={() => finish(exchangeCurrency(world, account?.id || '', fromCurrency || currencies[0]?.id || '', toCurrency || currencies[1]?.id || '', Number(fxAmount)), 'Exchange fictional currency')}>Convert fictional currency</button>
      </div>

      <h3 style={{ margin: 0 }}>Sunbasin Central Reserve</h3>
      <p>{reserveExplanation(bank)}</p>
      <p className="muted">Savings yield {savingsYield(bank)}%. Sample loan APR {loanApr(bank)}%.</p>
      <label className="field">Policy rate {bank.bankPolicyRate ?? 3}%
        <input aria-label="Central Reserve policy rate" type="range" min={0} max={12} step={0.5} value={bank.bankPolicyRate ?? 3} onChange={(event) => persist(setReserveControls(world, { policyRate: Number(event.target.value) }))} />
      </label>
      <label className="field">Reserve requirement {bank.bankReserveRequirement ?? 10}%
        <input aria-label="Central Reserve requirement" type="range" min={0} max={40} step={1} value={bank.bankReserveRequirement ?? 10} onChange={(event) => persist(setReserveControls(world, { reserveRequirement: Number(event.target.value) }))} />
      </label>

      <h3 style={{ margin: 0 }}>Simulated Bank Ledger</h3>
      <div className="row">
        <label className="field">Account
          <select aria-label="Ledger account filter" value={accountFilter} onChange={(event) => setAccountFilter(event.target.value)}>
            <option value="all">All accounts</option>
            {accounts.map((item) => <option key={item.id} value={item.id}>{item.tag}</option>)}
          </select>
        </label>
        <label className="field">Town
          <select aria-label="Ledger town filter" value={townFilter} onChange={(event) => setTownFilter(event.target.value)}>
            <option value="all">All towns</option>
            {bank.settlements.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label className="field">Type
          <select aria-label="Ledger type filter" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="all">All types</option>
            {['paycheck', 'transfer', 'interest', 'loan', 'repay', 'exchange', 'reserve', 'branch', 'tax', 'mortgage'].map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <button className="ghost" onClick={download}>Export ledger .json</button>
      </div>
      {ledger.slice(0, 8).map((item) => <div className="card" key={item.id}>{item.text}</div>)}
      <MortgageDesk world={world} persist={persist} setStatus={setStatus} />
    </section>
  )
}

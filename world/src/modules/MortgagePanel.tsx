import { useMemo, useState } from 'react'
import {
  MORTGAGE_BANNER,
  MORTGAGE_TERMS,
  amortizationPreview,
  currentHomeValue,
  homePrice,
  householdFunds,
  lenderChoices,
  mortgageApr,
  mortgagePortfolio,
  openMortgage,
  payMortgage,
  paymentBreakdown,
  refinanceMortgage,
  remainingInterest,
  restructureMortgage,
  sellMortgagedHome,
  type MortgageRateType,
  type MortgageTerm,
  type MortgageWorld,
  type VirtualMortgage,
} from '../lib/worldMortgage'
import { SAFETY_EMERGENCY, type WorldSave } from '../lib/worldModel'

function AmortizationChart({ mortgage }: { mortgage: VirtualMortgage }) {
  const preview = amortizationPreview(mortgage.balance, mortgage.apr, Math.max(1, mortgage.paymentsLeft))
  const maxBalance = Math.max(1, ...preview.chart.map((item) => item.balance))
  const maxInterest = Math.max(1, ...preview.chart.map((item) => item.interest))
  const point = (value: number, max: number, index: number) => {
    const x = preview.chart.length <= 1 ? 8 : 8 + (index / (preview.chart.length - 1)) * 220
    const y = 78 - (value / max) * 64
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }
  return (
    <svg viewBox="0 0 240 90" role="img" aria-label="Amortization chart of principal versus interest" width="100%" height="120">
      <polyline fill="none" stroke="#7ee0a3" strokeWidth="2" points={preview.chart.map((item, index) => point(item.balance, maxBalance, index)).join(' ')} />
      <polyline fill="none" stroke="#f0b429" strokeWidth="2" points={preview.chart.map((item, index) => point(item.interest, maxInterest, index)).join(' ')} />
      <text x="8" y="12" fill="currentColor" fontSize="9">Principal balance</text>
      <text x="120" y="12" fill="currentColor" fontSize="9">Interest paid</text>
    </svg>
  )
}

export function MortgageDesk({ world, persist, setStatus, houseId, settlementId }: {
  world: WorldSave
  persist: (world: WorldSave) => void
  setStatus: (note: string) => void
  houseId?: string
  settlementId?: string
}) {
  const mortgageWorld = world as WorldSave & MortgageWorld
  const lenders = lenderChoices(mortgageWorld)
  const houses = mortgageWorld.settlements.flatMap((settlement) => settlement.houses.map((house) => ({ settlement, house })))
  const [placeId, setPlaceId] = useState(settlementId || mortgageWorld.activeSettlementId || 'brightvane')
  const [pickedHouse, setPickedHouse] = useState(houseId || '')
  const [householdId, setHouseholdId] = useState(mortgageWorld.households[0]?.id ?? '')
  const [lenderId, setLenderId] = useState(lenders[0]?.id ?? '')
  const [downPercent, setDownPercent] = useState(20)
  const [termYears, setTermYears] = useState<MortgageTerm>(30)
  const [rateType, setRateType] = useState<MortgageRateType>('Fixed')
  const [escrow, setEscrow] = useState(true)
  const [careReserve, setCareReserve] = useState(true)
  const [closingFee, setClosingFee] = useState(true)
  const [extra, setExtra] = useState('4')
  const [refiTerm, setRefiTerm] = useState<MortgageTerm>(15)
  const [refiType, setRefiType] = useState<MortgageRateType>('Fixed')
  const selectedHouseId = houseId || pickedHouse || houses.find((item) => item.settlement.id === placeId)?.house.id || ''
  const selected = houses.find((item) => item.house.id === selectedHouseId && item.settlement.id === (houseId ? (settlementId || mortgageWorld.activeSettlementId) : placeId))
    ?? houses.find((item) => item.house.id === selectedHouseId)
  const active = (mortgageWorld.mortgages ?? []).find((item) => item.id === mortgageWorld.mortgageFocus) ?? (mortgageWorld.mortgages ?? []).find((item) => item.status !== 'sold')
  const price = selected ? homePrice(mortgageWorld, selected.settlement.id, selected.house) : 0
  const apr = selected ? mortgageApr(mortgageWorld, rateType, selected.settlement.id) : 0
  const previewLoan = roundLoan(price, downPercent)
  const preview = useMemo(() => amortizationPreview(previewLoan, apr, termYears * 12), [previewLoan, apr, termYears])
  const quote = active ? paymentBreakdown(mortgageWorld, active) : null
  const portfolio = mortgagePortfolio(mortgageWorld)

  const run = (result: { world?: WorldSave; error?: string; note?: string }) => {
    if (result.error || !result.world) {
      setStatus(result.error || 'Could not update that fictional mortgage.')
      return
    }
    persist(result.world)
    setStatus(result.note || 'Updated a fictional virtual mortgage.')
  }

  return (
    <section className="panel stack" id="mortgage-panel">
      <h2 style={{ margin: 0 }}>Virtual Mortgages</h2>
      <span className="alliance-banner">{MORTGAGE_BANNER}</span>
      <p className="muted">Virtual credits only. No real lenders, applications, credit pulls, income documents, or addresses. {SAFETY_EMERGENCY}</p>
      <p>Active mortgages {portfolio.count} · Portfolio balance {portfolio.balance} · All treasuries {portfolio.treasury}</p>
      {!houseId && (
        <div className="row">
          <label className="field">Fictional town
            <select aria-label="Mortgage town" value={placeId} onChange={(event) => { setPlaceId(event.target.value); setPickedHouse('') }}>
              {mortgageWorld.settlements.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label className="field">Fictional house
            <select aria-label="Mortgage house" value={selectedHouseId} onChange={(event) => setPickedHouse(event.target.value)}>
              {houses.filter((item) => item.settlement.id === placeId).map((item) => <option key={`${item.settlement.id}-${item.house.id}`} value={item.house.id}>{item.house.name}</option>)}
            </select>
          </label>
        </div>
      )}
      {selected && <p>Biome-based virtual price for {selected.house.name}: {price}. Household funds {householdFunds(mortgageWorld, householdId)}.</p>}
      <div className="row">
        <label className="field">Borrower household
          <select aria-label="Mortgage borrower" value={householdId} onChange={(event) => setHouseholdId(event.target.value)}>
            {(selected?.settlement.households.length ? selected.settlement.households : mortgageWorld.households).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label className="field">Lender bank
          <select aria-label="Mortgage lender" value={lenderId} onChange={(event) => setLenderId(event.target.value)}>
            {lenders.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
      </div>
      <label className="field">Down payment {downPercent}%
        <input aria-label="Down payment percent" type="range" min={5} max={50} value={downPercent} onChange={(event) => setDownPercent(Number(event.target.value))} />
      </label>
      <div className="row">
        <label className="field">Loan term
          <select aria-label="Mortgage term" value={termYears} onChange={(event) => setTermYears(Number(event.target.value) as MortgageTerm)}>
            {MORTGAGE_TERMS.map((item) => <option key={item} value={item}>{item} simulated years</option>)}
          </select>
        </label>
        <label className="field">Rate type
          <select aria-label="Mortgage rate type" value={rateType} onChange={(event) => setRateType(event.target.value as MortgageRateType)}>
            <option value="Fixed">Fixed</option>
            <option value="Adjustable">Adjustable</option>
          </select>
        </label>
      </div>
      <p>Educational APR preview: {apr}% linked softly to the Sunbasin Central Reserve policy rate {mortgageWorld.bankPolicyRate ?? 3}%.</p>
      <label className="row"><input type="checkbox" checked={escrow} onChange={(event) => setEscrow(event.target.checked)} /> Property-tax escrow</label>
      <label className="row"><input type="checkbox" checked={careReserve} onChange={(event) => setCareReserve(event.target.checked)} /> Home care / insurance reserve</label>
      <label className="row"><input type="checkbox" checked={closingFee} onChange={(event) => setClosingFee(event.target.checked)} /> Optional virtual closing fee, taxed</label>
      <p>Preview loan {previewLoan}. Total interest over life of loan {preview.totalInterest}.</p>
      <button className="primary" onClick={() => selected && run(openMortgage(mortgageWorld, { settlementId: selected.settlement.id, houseId: selected.house.id, householdId, lenderId, downPercent, termYears, rateType, escrow, careReserve, closingFee }))}>Finance with Mortgage</button>
      {active && quote && (
        <div className="card stack" id="mortgage-tracker">
          <strong>Active Mortgage Tracker: {active.houseName}</strong>
          <span>{active.householdName} · {active.lenderName} · {active.apr}% {active.rateType} · {active.termYears} years · {active.paymentsLeft} payments left · {active.status}</span>
          <span>Original Loan {active.originalLoan} · Remaining Balance {active.balance} · Home Value {currentHomeValue(mortgageWorld, active)} · Estimated Equity {Math.round((currentHomeValue(mortgageWorld, active) - active.balance) * 100) / 100}</span>
          <div className="bar-track" aria-label="Payoff progress"><div className="bar-fill" style={{ width: `${Math.max(0, Math.min(100, (1 - active.balance / Math.max(active.originalLoan, 1)) * 100))}%` }} /></div>
          <span>Principal {quote.principal} + Interest {quote.interest} + Property Tax Escrow {quote.escrow} + Care Reserve {quote.care} = Total Payment {quote.total}</span>
          <span>Total Interest Over Life of Loan {remainingInterest(active.balance, active.apr, Math.max(1, active.paymentsLeft))}</span>
          <AmortizationChart mortgage={active} />
          <div className="economy-table economy-stack">
            <table>
              <thead><tr><th>Payment</th><th>Principal</th><th>Interest</th><th>Balance</th></tr></thead>
              <tbody>
                {amortizationPreview(active.balance, active.apr, Math.max(1, active.paymentsLeft)).rows.map((row) => (
                  <tr key={row.n}><td>{row.n}</td><td>{row.principal}</td><td>{row.interest}</td><td>{row.balance}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted">Yearly summary</p>
          {amortizationPreview(active.balance, active.apr, Math.max(1, active.paymentsLeft)).years.slice(0, 8).map((year) => (
            <span key={year.year}>Year {year.year}: principal {year.principal}, interest {year.interest}, balance {year.balance}</span>
          ))}
          <div className="row">
            <button className="primary" onClick={() => run(payMortgage(mortgageWorld, active.id))}>Make Payment</button>
            <label className="field">Extra principal
              <input aria-label="Extra principal amount" value={extra} onChange={(event) => setExtra(event.target.value)} />
            </label>
            <button className="ghost" onClick={() => run(payMortgage(mortgageWorld, active.id, Number(extra) || 0))}>Pay Extra Toward Principal</button>
          </div>
          <div className="row">
            <label className="field">Refinance term
              <select aria-label="Refinance term" value={refiTerm} onChange={(event) => setRefiTerm(Number(event.target.value) as MortgageTerm)}>
                {MORTGAGE_TERMS.map((item) => <option key={item} value={item}>{item} years</option>)}
              </select>
            </label>
            <label className="field">Refinance rate
              <select aria-label="Refinance rate type" value={refiType} onChange={(event) => setRefiType(event.target.value as MortgageRateType)}>
                <option value="Fixed">Fixed</option>
                <option value="Adjustable">Adjustable</option>
              </select>
            </label>
            <button className="ghost" onClick={() => run(refinanceMortgage(mortgageWorld, active.id, refiTerm, refiType))}>Refinance Loan</button>
          </div>
          <div className="row">
            <button className="ghost" onClick={() => run(restructureMortgage(mortgageWorld, active.id, 'restructure'))}>Restructure</button>
            <button className="ghost" onClick={() => run(restructureMortgage(mortgageWorld, active.id, 'defer'))}>Deferment</button>
            <button className="ghost" onClick={() => run(sellMortgagedHome(mortgageWorld, active.id))}>Sell Home / Pay Off Mortgage</button>
          </div>
          <p className="muted">Auto-pay follows Simulate Day, Week, and Quarter. A missed cycle opens a gentle grace period. Educational only.</p>
        </div>
      )}
    </section>
  )
}

function roundLoan(price: number, downPercent: number): number {
  return Math.round(price * (1 - downPercent / 100) * 100) / 100
}

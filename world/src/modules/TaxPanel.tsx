import { applyInterestTax } from '../lib/worldBank'
import { TAX_BANNER, chargeHomeLevy, recordConstructionPurchase, treasuryBalances, type TaxWorld } from '../lib/worldTax'
import { SAFETY_EMERGENCY, type WorldSave } from '../lib/worldModel'

export function TaxPanel({ world, persist, setStatus }: { world: WorldSave; persist: (world: WorldSave) => void; setStatus: (note: string) => void }) {
  const tax = world as WorldSave & TaxWorld
  const balances = treasuryBalances(tax)
  const receipts = tax.taxReceipts ?? []
  const run = (result: { world?: WorldSave; error?: string; note?: string }) => {
    if (result.error || !result.world) {
      setStatus(result.error || 'Could not record that fictional tax.')
      return
    }
    persist(result.world)
    setStatus(result.note || 'Recorded a fictional tax receipt.')
  }
  return (
    <section className="panel stack" id="tax-ledger">
      <h2 style={{ margin: 0 }}>Economy Tax Ledger</h2>
      <span className="alliance-banner">{TAX_BANNER}</span>
      <p className="muted">Virtual credits only. No real filing forms or real money. {SAFETY_EMERGENCY}</p>
      <p>Town treasury {balances.town} · State treasury {balances.state} · Country treasury {balances.country} · Local split {balances.total} · All treasuries {balances.all}</p>
      <p className="muted">Revenue split: Town {tax.taxSplit?.town ?? 60}% / State {tax.taxSplit?.state ?? 25}% / Country {tax.taxSplit?.country ?? 15}%. Pantry exemption {tax.taxExemptPantry ? 'on' : 'off'}. Aid-kit exemption {tax.taxExemptAid ? 'on' : 'off'}.</p>
      <div className="row">
        <button className="ghost" onClick={() => run(chargeHomeLevy(world))}>Charge Home Levy</button>
        <button className="ghost" onClick={() => {
          const next = applyInterestTax(world)
          const receipt = (next.taxReceipts ?? []).find((item) => item.kind === 'Bank Savings Interest Tax')
          run({ world: next, note: receipt?.text || 'Applied fictional savings interest tax.' })
        }}>Apply Savings Interest Tax</button>
        <button className="ghost" onClick={() => run(recordConstructionPurchase(world))}>Buy Construction Kit</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/village-gov?section=treasury' }}>Open Treasury & Taxes</button>
      </div>
      <h3 style={{ margin: 0 }}>Tax Receipts</h3>
      {receipts.slice(0, 16).map((item) => <div className="card" key={item.id}>{item.text}</div>)}
      {!receipts.length && <p className="muted">No fictional tax receipts yet. Paychecks, meals, flights, levies, interest, and construction will land here.</p>}
    </section>
  )
}

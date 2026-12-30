import { useMemo, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import {
  SAMPLE_BROKERS,
  SAMPLE_ONLY_LABEL,
  createBrokerageLink,
  loadBrokerageLinks,
  saveBrokerageLinks,
  type BrokerageLink,
} from '../lib/connections'
import { SAMPLE_ACCOUNTS, SAMPLE_HOLDINGS } from '../lib/financeData'

const BANNER = 'DEMO / SAMPLE DATA ONLY — Not Connected to Any Real Brokerage. Do not enter real credentials.'

const OAUTH_STEPS = [
  'App requests a read-only scope.',
  'User signs in directly on the broker or aggregator page.',
  'A short-lived token is stored server-side.',
  'The user can revoke access anytime.',
]

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Ideas', author: 'User', pinned: false, sourceRef: 'brokerage' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function money(value: number): string {
  return Number.isFinite(value) ? `$${value.toFixed(2)}` : '—'
}

export function BrokerageHub() {
  const [step, setStep] = useState(0)
  const [links, setLinks] = useState<BrokerageLink[]>(() => loadBrokerageLinks())
  const [symbol, setSymbol] = useState(SAMPLE_HOLDINGS[0]?.symbol ?? 'SMPA')
  const [amount, setAmount] = useState(100)
  const [preview, setPreview] = useState(false)
  const [status, setStatus] = useState('')
  const cash = SAMPLE_ACCOUNTS.find((item) => item.kind === 'Brokerage')?.balance ?? 0
  const holdingsValue = SAMPLE_HOLDINGS.reduce((sum, item) => sum + item.shares * item.price, 0)
  const total = holdingsValue + cash
  const holding = SAMPLE_HOLDINGS.find((item) => item.symbol === symbol) ?? SAMPLE_HOLDINGS[0]
  const safeAmount = Number.isFinite(amount) && amount > 0 ? Math.min(amount, 100000) : 0
  const blueprint = `${BANNER} Production pattern: read-only OAuth scope, sign-in on the official broker or aggregator page, server-side short-lived token, instant revoke. Sample portfolio uses the shared finance holdings and brokerage cash.`

  const allocation = useMemo(() => {
    const rows = SAMPLE_HOLDINGS.map((item) => ({ label: item.symbol, value: item.shares * item.price }))
    rows.push({ label: 'Cash', value: cash })
    return rows
  }, [cash])

  const persist = (next: BrokerageLink[]) => {
    setLinks(next)
    saveBrokerageLinks(next)
  }

  const connected = (brokerId: string) => links.some((link) => link.label === (SAMPLE_BROKERS.find((item) => item.id === brokerId)?.label ?? ''))

  return (
    <div className="stack">
      <div className="banner danger"><strong>{BANNER}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. {SAMPLE_ONLY_LABEL}. No brokerage logos, no sign-in form, and no credential fields.</p>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/connections?section=brokerage' }}>Open Connections</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/finance' }}>Open Sample Finance</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/security' }}>Open Security</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/notes' }}>Open Notes</button>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Read-Only OAuth Walkthrough</h2>
        <p className="muted">Simulated education only. This page never opens a broker sign-in screen and never asks for a username, password, code, or token.</p>
        <div className="wizard-steps">Step {step + 1} of {OAUTH_STEPS.length}</div>
        <article className="card"><strong>{OAUTH_STEPS[step]}</strong></article>
        <div className="row">
          <button className="ghost" onClick={() => setStep((value) => Math.max(0, value - 1))}>Previous step</button>
          <button className="primary" onClick={() => setStep((value) => Math.min(OAUTH_STEPS.length - 1, value + 1))}>Next step</button>
        </div>
        {SAMPLE_BROKERS.map((broker) => (
          <article className="card stack" key={broker.id}>
            <strong>{broker.label}</strong>
            <span className="muted">Fictional sample account · read-only demo</span>
            {connected(broker.id) ? (
              <button className="ghost" onClick={() => {
                persist(links.filter((link) => link.label !== broker.label))
                setStatus(`Disconnected ${broker.label}.`)
              }}>Demo Disconnect</button>
            ) : (
              <button className="primary" onClick={() => {
                persist([createBrokerageLink(broker.id, true), ...links.filter((link) => link.label !== broker.label)])
                setStatus(`Demo connected ${broker.label}. No brokerage was contacted.`)
              }}>Demo Connect</button>
            )}
          </article>
        ))}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Sample Portfolio</h2>
        <p>Sample brokerage cash {money(cash)} · Sample holdings {money(holdingsValue)} · Sample total {money(total)}</p>
        <div className="bars">
          {allocation.map((item) => (
            <div className="bar-row" key={item.label}>
              <span>{item.label}</span>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${total > 0 ? (item.value / total) * 100 : 0}%` }} /></div>
              <span>{money(item.value)}</span>
            </div>
          ))}
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Symbol</th><th>Name</th><th>Shares</th><th>Sample price</th><th>Value</th></tr></thead>
            <tbody>
              {SAMPLE_HOLDINGS.map((item) => (
                <tr key={item.symbol}>
                  <td>{item.symbol}</td>
                  <td>{item.name}</td>
                  <td>{item.shares}</td>
                  <td>{money(item.price)}</td>
                  <td>{money(item.shares * item.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">Prices are the shared sample finance figures, not live market quotes.</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Preview-Only Order Simulator</h2>
        <label className="field">Sample symbol
          <select value={symbol} onChange={(event) => { setSymbol(event.target.value); setPreview(false) }}>
            {SAMPLE_HOLDINGS.map((item) => <option key={item.symbol} value={item.symbol}>{item.symbol} · {item.name}</option>)}
          </select>
        </label>
        <label className="field">Sample dollar amount
          <input type="number" min={1} max={100000} value={amount} onChange={(event) => { setAmount(Number(event.target.value)); setPreview(false) }} />
        </label>
        <button className="ghost" onClick={() => setPreview(true)}>Review summary</button>
        {preview && holding && (
          <article className="card stack">
            <strong>Simulated preview only</strong>
            <p>{holding.symbol} · {holding.name} · sample amount {money(safeAmount)}. This does not place an order and does not use a live quote.</p>
            <div className="row">
              <button className="primary" onClick={() => { setStatus(`Approved simulated preview for ${holding.symbol}. No order was sent.`); setPreview(false) }}>Approve Simulated Preview</button>
              <button className="ghost" onClick={() => { setPreview(false); setStatus('Cancelled simulated preview.') }}>Cancel</button>
            </div>
          </article>
        )}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Production Security & Integration Blueprint</h2>
        <article className="card stack">
          <p>A production app would use server-side OAuth2 or a regulated aggregator such as SnapTrade, Plaid Investments, or a broker’s official OAuth API. Tokens would sit in a KMS-encrypted vault. Scopes would stay least-privilege and read-only by default. Any order would need human approval. Access could be revoked instantly.</p>
          <p>Check or revoke real connections in the broker’s official app or website. This prototype is not affiliated with any brokerage.</p>
        </article>
        <button className="ghost" onClick={() => {
          setStatus(note('Brokerage Hub blueprint', blueprint))
          recordEvent('Learning', 'Brokerage Hub', 'Saved the brokerage blueprint.')
        }}>Save Blueprint to AI Notes</button>
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

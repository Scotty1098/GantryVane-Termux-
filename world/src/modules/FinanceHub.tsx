import { SAMPLE_ACCOUNTS, SAMPLE_CASHFLOW, SAMPLE_HOLDINGS, SAMPLE_SPENDING } from '../lib/financeData'

export function FinanceHub() {
  const maxSpend = Math.max(...SAMPLE_SPENDING.map((item) => item.amount))
  const maxFlow = Math.max(...SAMPLE_CASHFLOW.flatMap((item) => [item.inflow, item.outflow]))
  const holdingsValue = SAMPLE_HOLDINGS.reduce((sum, item) => sum + item.shares * item.price, 0)

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Sample / Demo Data — Not Connected to Real Accounts.</strong> Balances, holdings, and cash flow are fictional figures for the prototype.
      </div>
      <div className="grid grid-3">
        {SAMPLE_ACCOUNTS.map((account) => (
          <div className="card" key={account.name}>
            <span className="muted">{account.kind}</span>
            <h3 style={{ margin: '6px 0' }}>{account.name}</h3>
            <strong>${account.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
          </div>
        ))}
      </div>
      <div className="grid grid-2">
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Spending categories</h2>
          <div className="bars">
            {SAMPLE_SPENDING.map((item) => (
              <div className="bar-row" key={item.label}>
                <span>{item.label}</span>
                <div className="bar-track"><div className="bar-fill" style={{ width: `${(item.amount / maxSpend) * 100}%` }} /></div>
                <span>${item.amount}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Cash-flow chart</h2>
          <svg viewBox="0 0 360 180" width="100%" role="img" aria-label="Sample cash flow">
            {SAMPLE_CASHFLOW.map((item, index) => {
              const x = 24 + index * 56
              const inH = (item.inflow / maxFlow) * 120
              const outH = (item.outflow / maxFlow) * 120
              return (
                <g key={item.month}>
                  <rect x={x} y={150 - inH} width="16" height={inH} fill="#3dd6c6" />
                  <rect x={x + 18} y={150 - outH} width="16" height={outH} fill="#f0b429" />
                  <text x={x} y="170" fill="currentColor" fontSize="11">{item.month}</text>
                </g>
              )
            })}
          </svg>
          <p className="muted">Teal is sample inflow. Amber is sample outflow.</p>
        </section>
      </div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Mock brokerage holdings · ${holdingsValue.toFixed(2)}</h2>
        <div className="holding-cards">
          {SAMPLE_HOLDINGS.map((item) => (
            <div className="card" key={item.symbol}>
              <strong>{item.symbol}</strong>
              <p className="muted" style={{ margin: '4px 0' }}>{item.name}</p>
              <span>{item.shares} shares · ${item.price.toFixed(2)} · ${(item.shares * item.price).toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div className="table-wrap finance-table">
        <table className="table">
          <thead>
            <tr><th>Symbol</th><th>Name</th><th>Shares</th><th>Price</th><th>Value</th></tr>
          </thead>
          <tbody>
            {SAMPLE_HOLDINGS.map((item) => (
              <tr key={item.symbol}>
                <td>{item.symbol}</td>
                <td>{item.name}</td>
                <td>{item.shares}</td>
                <td>${item.price.toFixed(2)}</td>
                <td>${(item.shares * item.price).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Integrations roadmap</h2>
        <p>
          A production backend could connect regulated aggregators or brokerage OAuth2/PKCE after the user approves access. Tokens would stay on the server. Any future trade would need explicit human approval. This prototype never asks for bank passwords, card numbers, or SSNs, and it is not connected to any institution.
        </p>
        <button className="ghost" onClick={() => { window.location.hash = '#/connections' }}>Open Bank and Brokerage sample hubs</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/brokerage' }}>Open Brokerage Hub</button>
      </section>
    </div>
  )
}

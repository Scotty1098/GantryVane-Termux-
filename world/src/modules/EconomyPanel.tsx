import { useEffect, useRef, useState } from 'react'
import { autoSaveNote, recordEvent } from '../lib/aiLog'
import {
  COOP_PROJECTS,
  ECONOMY_CONDITIONS,
  WORLD_ECONOMY_BANNER,
  WORLD_ECONOMY_NOTE,
  activeCurrencyLabel,
  comparisonRows,
  economyScopeOptions,
  fixShortage,
  fundCoopProject,
  productionChains,
  setCoopRate,
  setEconomyControls,
  setEconomyScope,
  setHouseholdFocus,
  simulateEconomy,
  spendHousehold,
  type CoopProject,
  type EconomyGood,
  type WorldEconomyWorld,
} from '../lib/worldEconomy'
import { applyBankSpan } from '../lib/worldBank'
import { SAFETY_EMERGENCY, type WorldSave } from '../lib/worldModel'
import { BankPanel } from './BankPanel'
import { mortgagePortfolio, type MortgageWorld } from '../lib/worldMortgage'
import { TaxPanel } from './TaxPanel'

function Sparkline({ values }: { values: number[] }) {
  const series = values.length ? values : [0]
  const min = Math.min(...series)
  const max = Math.max(...series)
  const span = Math.max(0.4, max - min)
  const points = series.map((value, index) => {
    const x = series.length === 1 ? 60 : (index / (series.length - 1)) * 120
    const y = 28 - ((value - min) / span) * 24
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')
  return (
    <svg className="economy-spark" viewBox="0 0 120 32" role="img" aria-label="Fictional price sparkline">
      <polyline fill="none" stroke="currentColor" strokeWidth="2" points={points} />
    </svg>
  )
}

export function EconomyPanel({ world, persist, setStatus }: { world: WorldSave; persist: (world: WorldSave) => void; setStatus: (note: string) => void }) {
  const [note, setNote] = useState('')
  const economy = world as WorldSave & WorldEconomyWorld
  const overview = economy.economyOverview
  const goods = economy.economyGoods ?? []
  const households = economy.economyHouseholds ?? []
  const focus = households.find((item) => item.householdId === economy.economyHouseholdFocus) ?? households[0]
  const scopes = economyScopeOptions(economy)
  const worldRef = useRef(world)
  useEffect(() => { worldRef.current = world }, [world])

  const finish = (result: { world?: WorldSave; error?: string; note?: string }, title: string) => {
    if (result.error || !result.world) {
      const error = result.error || 'Could not update that fictional economy action.'
      setNote(error)
      setStatus(error)
      return
    }
    persist(result.world)
    const text = result.note || title
    setNote(text)
    recordEvent('Civic', title, text)
    autoSaveNote(title, `${WORLD_ECONOMY_BANNER} ${text}`, 'Village & Jobs', 'world')
    setStatus(text)
  }

  const simulateWithBank = (span: 'day' | 'week' | 'quarter') => {
    const result = simulateEconomy(world, span)
    if (!result.world) return result
    const days = span === 'day' ? 1 : span === 'week' ? 7 : 12
    return { ...result, world: applyBankSpan(result.world, days) }
  }

  useEffect(() => {
    if (!economy.economyAutoSim || economy.economyPaused) return
    const timer = window.setInterval(() => {
      const result = simulateEconomy(worldRef.current, 'day')
      finish(result.world ? { ...result, world: applyBankSpan(result.world, 1) } : result, 'Economy auto day')
    }, 4000)
    return () => window.clearInterval(timer)
  }, [economy.economyAutoSim, economy.economyPaused])

  return (
    <>
    <section className="panel stack" id="economy-panel">
      <h2 style={{ margin: 0 }}>AI World Economy</h2>
      <span className="alliance-banner">{WORLD_ECONOMY_BANNER}</span>
      <p className="muted">{WORLD_ECONOMY_NOTE} {SAFETY_EMERGENCY}</p>
      {note && <p className="banner" id="economy-action-note">{note}</p>}
      <label className="field">Economy view
        <select aria-label="Economy view" value={economy.economyScope ?? 'brightvane-region'} onChange={(event) => persist(setEconomyScope(world, event.target.value))}>
          {scopes.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>
      <p className="muted">Active fictional currency: {activeCurrencyLabel(economy)}. Condition: {economy.economyCondition ?? 'Steady Growth'}. Sim tick {economy.economyTick ?? 0}.</p>
      <p>{economy.economyEventNote}</p>
      {overview && (
        <div className="economy-cards">
          <article className="card stack"><span className="muted">Total Output (Virtual GDP)</span><strong>{overview.gdp}</strong></article>
          <article className="card stack"><span className="muted">Avg Household Income</span><strong>{overview.avgIncome}</strong></article>
          <article className="card stack"><span className="muted">Jobs Filled %</span><strong>{overview.jobsFilled}%</strong></article>
          <article className="card stack"><span className="muted">Inflation / Price Index</span><strong>{overview.priceIndex}</strong></article>
          <article className="card stack"><span className="muted">Trade Balance</span><strong>{overview.tradeBalance}</strong></article>
          <article className="card stack"><span className="muted">Treasury Reserve</span><strong>{overview.treasury}</strong></article>
          <article className="card stack"><span className="muted">Clean-Energy Share</span><strong>{overview.cleanEnergy}%</strong></article>
          <article className="card stack"><span className="muted">Weather Solar Potential</span><strong>{(world as WorldSave & { weatherSolar?: number }).weatherSolar ?? 78}%</strong></article>
          <article className="card stack"><span className="muted">Prosperity Score</span><strong>{overview.prosperity}</strong></article>
        </div>
      )}
      <div className="row">
        <button className="primary" onClick={() => finish(simulateWithBank('day'), 'Simulate Day')}>Simulate Day</button>
        <button className="ghost" onClick={() => finish(simulateWithBank('week'), 'Simulate Week')}>Simulate Week</button>
        <button className="ghost" onClick={() => finish(simulateWithBank('quarter'), 'Simulate Quarter')}>Simulate Quarter</button>
        <label className="row"><input type="checkbox" checked={economy.economyAutoSim === true} onChange={(event) => persist(setEconomyControls(world, { auto: event.target.checked }))} /> Auto-Sim</label>
        <button className="ghost" onClick={() => persist(setEconomyControls(world, { paused: !economy.economyPaused }))}>{economy.economyPaused ? 'Resume' : 'Pause'}</button>
      </div>
      <p className="muted">Auto-Sim advances one fictional market day while Pause is off. A quarter is shown as 12 compressed market days.</p>
      <p>Virtual mortgage portfolio: {mortgagePortfolio(world as WorldSave & MortgageWorld).count} active · balance {mortgagePortfolio(world as WorldSave & MortgageWorld).balance}. Simulate Day also runs mortgage auto-pay.</p>
      <h3 style={{ margin: 0 }}>Supply, Demand & Live Toy Prices</h3>
      <div className="economy-table economy-stack">
        <table>
          <thead>
            <tr><th>Good or service</th><th>Supply</th><th>Demand</th><th>Balance</th><th>Local price</th><th>History</th><th></th></tr>
          </thead>
          <tbody>
            {goods.map((item) => (
              <tr key={item.good}>
                <td data-label="Good or service">{item.good}</td>
                <td data-label="Supply">{item.supply}</td>
                <td data-label="Demand">{item.demand}</td>
                <td data-label="Balance"><span className="mood-pill">{item.badge}</span></td>
                <td data-label="Local price">{item.localPrice}</td>
                <td data-label="History"><Sparkline values={economy.economyPriceHistory?.[item.good] ?? [item.price]} /></td>
                <td><button className="ghost" onClick={() => finish(fixShortage(world, item.good as EconomyGood), 'Fix Shortage')}>Fix Shortage</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 style={{ margin: 0 }}>Connected Production Chains</h3>
      <div className="economy-flow">
        {productionChains(economy).map((item) => (
          <article className="card stack" key={item.title}>
            <strong>{item.title}</strong>
            <span className="muted">{item.detail}</span>
          </article>
        ))}
      </div>
      <h3 style={{ margin: 0 }}>Citizen Household Budgets</h3>
      <label className="field">Household
        <select aria-label="Household budget" value={focus?.householdId ?? ''} onChange={(event) => persist(setHouseholdFocus(world, event.target.value))}>
          {households.map((item) => <option key={item.householdId} value={item.householdId}>{item.name}</option>)}
        </select>
      </label>
      {focus && (
        <article className="card stack">
          <strong>{focus.name}</strong>
          <span>Virtual wages {focus.wages}</span>
          <span>Housing {focus.housing} · Food/Dining {focus.food} · Transit/Flights {focus.transit} · Taxes {focus.taxes}</span>
          <span>Savings / Discretionary {focus.savings}</span>
          <div className="row">
            <button className="ghost" onClick={() => finish(spendHousehold(world, focus.householdId, 'upgrade'), 'Home upgrade')}>Home upgrade</button>
            <button className="ghost" onClick={() => finish(spendHousehold(world, focus.householdId, 'trip'), 'Household trip')}>Plan a trip</button>
            <button className="ghost" onClick={() => finish(spendHousehold(world, focus.householdId, 'pantry'), 'Pantry contribution')}>Pantry contribution</button>
          </div>
        </article>
      )}
      <h3 style={{ margin: 0 }}>Simulated Businesses & Community Co-op</h3>
      <div className="economy-cards">
        {(economy.economyBusinesses ?? []).map((item) => (
          <article className="card stack" key={item.id}>
            <strong>{item.name}</strong>
            <span className="muted">{item.kind}</span>
            <span>Virtual revenue {item.revenue}</span>
            <span className="muted">{item.note}</span>
          </article>
        ))}
      </div>
      <label className="field">Virtual Community Savings Co-op reserve rate · {economy.economyCoopRate ?? 3}
        <input type="range" min={0} max={12} value={economy.economyCoopRate ?? 3} onChange={(event) => persist(setCoopRate(world, Number(event.target.value)))} />
      </label>
      <p>Co-op reserve: {economy.economyCoopReserve ?? 24} virtual credits. Educational interest only.</p>
      <div className="row">
        {COOP_PROJECTS.map((project) => (
          <button key={project} className="ghost" onClick={() => finish(fundCoopProject(world, project as CoopProject), 'Co-op project')}>Fund {project}</button>
        ))}
      </div>
      <h3 style={{ margin: 0 }}>Economic Conditions</h3>
      <div className="economy-flow">
        {ECONOMY_CONDITIONS.map((item) => (
          <span key={item} className={`mood-pill ${economy.economyCondition === item ? 'active' : ''}`}>{item}</span>
        ))}
      </div>
      <h3 style={{ margin: 0 }}>Global Comparison</h3>
      <div className="economy-table">
        <table>
          <thead>
            <tr><th>Place</th><th>Virtual GDP / resident</th><th>Currency</th><th>Tax rate</th><th>Open jobs</th><th>Clean water %</th><th>Solar %</th><th>Trade balance</th></tr>
          </thead>
          <tbody>
            {comparisonRows(economy).map((item) => (
              <tr key={item.name}>
                <td>{item.name}</td>
                <td>{item.gdpPerResident}</td>
                <td>{item.currency}</td>
                <td>{item.taxRate}</td>
                <td>{item.openJobs}</td>
                <td>{item.water}</td>
                <td>{item.solar}</td>
                <td>{item.tradeBalance}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 style={{ margin: 0 }}>Trade & Treasury Ledger</h3>
      {(economy.economyLedger ?? []).slice(0, 8).map((item) => <div className="card" key={item.id}>{item.text}</div>)}
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/village-gov?section=economy' }}>Open Economy in Village Gov</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/world?section=economy' }}>Open Economy in AI World</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/notes' }}>Open AI Log & Notes</button>
        <button className="ghost" onClick={() => document.getElementById('bank-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Open Fictional Banks</button>
      </div>
    </section>
    <TaxPanel world={world} persist={persist} setStatus={setStatus} />
    <BankPanel world={world} persist={persist} setStatus={setStatus} />
    </>
  )
}

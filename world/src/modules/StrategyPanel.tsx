import { useState } from 'react'
import { autoSaveNote, recordEvent } from '../lib/aiLog'
import {
  BUDGET_KEYS,
  BYLAW_EXAMPLES,
  DISPUTE_KINDS,
  GOODS,
  RESOLUTIONS,
  STRATEGY_BANNER,
  TRADE_MODES,
  claimLand,
  convertCredits,
  createTradeRoute,
  draftBylaw,
  enactBylaw,
  enactedBylaws,
  exchangeTable,
  launchDispute,
  localPrice,
  negotiateLand,
  openTradeRoute,
  priceIndex,
  repealBylaw,
  resolveDispute,
  saveCurrency,
  saveTaxes,
  supplyDemand,
  tradeBalance,
  voteBylaw,
  type BudgetKey,
  type DisputeKind,
  type GoodId,
  type Resolution,
  type TaxKey,
  type TradeMode,
} from '../lib/strategy'
import { setDramaMode } from '../lib/drama'
import { TAX_BANNER, UNIVERSAL_TAX_KEYS, ratesFor, saveUniversalTaxes, splitFor } from '../lib/worldTax'
import type { WorldSave } from '../lib/worldModel'

type Section = 'lands' | 'trade' | 'laws' | 'treasury' | 'currency'

export function StrategyPanel({ world, persist, setStatus, section }: { world: WorldSave; persist: (world: WorldSave) => void; setStatus: (note: string) => void; section: Section }) {
  const councilId = world.councilFocus || world.activeSettlementId || 'brightvane'
  const parcel = (world.frontierParcels ?? []).find((item) => item.id === world.strategyFocus) ?? world.frontierParcels?.[0]
  const book = (world.taxBooks ?? []).find((item) => item.councilId === councilId) ?? (world.taxBooks ?? [])[0]
  const currency = (world.currencies ?? []).find((item) => item.placeId === 'brightvane-region') ?? world.currencies?.[0]
  const [customLaw, setCustomLaw] = useState('Lantern Path Courtesy Rule')
  const [neighbor, setNeighbor] = useState(world.settlements.find((item) => item.id !== world.activeSettlementId)?.id ?? 'brambleford')
  const [routeId, setRouteId] = useState(world.tradeRoutes?.[0]?.id ?? '')
  const [tariff, setTariff] = useState(world.tradeRoutes?.[0]?.tariff ?? 8)
  const [embargo, setEmbargo] = useState(false)
  const [universal, setUniversal] = useState(ratesFor(world, councilId))
  const [split, setSplit] = useState(splitFor(world))
  const [exemptPantry, setExemptPantry] = useState(world.taxExemptPantry === true)
  const [exemptAid, setExemptAid] = useState(world.taxExemptAid === true)
  const [budget, setBudget] = useState(book?.budget ?? { Schools: 18, 'Parks & Dog Parks': 12, 'Roads & Bridges': 16, 'Clean Water & Solar': 18, 'Community Safety': 10, 'Developing-Nation Grants': 12, 'Savings Reserve': 14 })
  const [currencyName, setCurrencyName] = useState('Lantern Mark')
  const [symbol, setSymbol] = useState('LM✦')
  const [rate, setRate] = useState(1.2)
  const [mint, setMint] = useState(42)
  const [reserve, setReserve] = useState(58)
  const [disputeKind, setDisputeKind] = useState<DisputeKind>('Territorial Claim Dispute')
  const [resolution, setResolution] = useState<Resolution>('Treaty Vote')
  const [note, setNote] = useState('')
  const [routeFrom, setRouteFrom] = useState(world.activeSettlementId)
  const [routeTo, setRouteTo] = useState(world.settlements.find((item) => item.id !== world.activeSettlementId)?.id ?? 'brambleford')
  const [routeMode, setRouteMode] = useState<TradeMode>('Highway & Bridge')
  const [routeGood, setRouteGood] = useState<GoodId>('Food & Orchards')
  const [currencyPlace, setCurrencyPlace] = useState(world.activeSettlementId || 'brightvane-region')
  const finish = (result: { world?: WorldSave; error?: string; note?: string }, title: string) => {
    if (result.error || !result.world) {
      const error = result.error || 'Could not update that fictional civic strategy.'
      setNote(error)
      setStatus(error)
      return
    }
    persist(result.world)
    const text = result.note || title
    setNote(text)
    recordEvent('Civic', title, text)
    autoSaveNote(title, `${STRATEGY_BANNER} ${text}`, 'Village & Jobs', 'village-gov')
    setStatus(text)
  }
  const balance = tradeBalance(world)
  return (
    <section className="panel stack" id={`strategy-${section}`}>
      <h2 style={{ margin: 0 }}>{section === 'lands' ? 'New Lands & Peaceful Expansion' : section === 'trade' ? 'Trade Routes, Goods & Tariffs' : section === 'laws' ? 'Laws' : section === 'treasury' ? 'Treasury & Taxes' : 'Currency'}</h2>
      <span className="alliance-banner">{STRATEGY_BANNER}</span>
      {note && <p className="banner" id="strategy-action-note">{note}</p>}
      {section === 'lands' && parcel && (
        <>
          <div className="row">
            {(world.frontierParcels ?? []).map((item) => (
              <button key={item.id} className={`chip ${parcel.id === item.id ? 'active' : ''}`} onClick={() => persist({ ...world, strategyFocus: item.id })}>{item.name} · {item.status}</button>
            ))}
          </div>
          <article className="card stack">
            <strong>{parcel.name}</strong>
            <span>{parcel.terrain} · {parcel.status} · state {parcel.stateId}</span>
            <button className="primary" onClick={() => finish(claimLand(world, parcel.id, councilId), 'Claim & Settle Unclaimed Land')}>Claim & Settle Unclaimed Land</button>
            <label className="field">Neighbor council
              <select value={neighbor} onChange={(event) => setNeighbor(event.target.value)}>
                {world.settlements.filter((item) => item.id !== world.activeSettlementId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <div className="row">
              <button className="ghost" onClick={() => finish(negotiateLand(world, parcel.id, neighbor, 'Land Swap'), 'Land Swap')}>Negotiate Land Swap</button>
              <button className="ghost" onClick={() => finish(negotiateLand(world, parcel.id, neighbor, 'Shared Corridor'), 'Shared Corridor Treaty')}>Shared Corridor Treaty</button>
              <button className="ghost" onClick={() => finish(negotiateLand(world, parcel.id, neighbor, 'Border Treaty'), 'Border Treaty')}>Diplomatic Mediation / Border Treaty</button>
            </div>
          </article>
          <h3 style={{ margin: 0 }}>Non-violent disputes</h3>
          <p className="muted">World Drama: {world.dramaMode}. Disputes stay fictional, non-violent, and separate from real countries.</p>
          {world.dramaMode !== 'Good & Rival Drama' && <button className="ghost" onClick={() => persist(setDramaMode(world, 'Good & Rival Drama'))}>Switch to Good & Rival Drama</button>}
          <div className="row">
            <select aria-label="Dispute kind" value={disputeKind} onChange={(event) => setDisputeKind(event.target.value as DisputeKind)}>
              {DISPUTE_KINDS.map((item) => <option key={item}>{item}</option>)}
            </select>
            <button className="ghost" onClick={() => finish(launchDispute(world, disputeKind, parcel.id, neighbor), 'Open Dispute')}>Open Non-Violent Dispute</button>
          </div>
          {(world.civicDisputes ?? []).map((dispute) => (
            <article className="card stack" key={dispute.id}>
              <strong>{dispute.kind}</strong>
              <span>{dispute.status} · tension {dispute.tension}</span>
              <p style={{ margin: 0 }}>{dispute.note}</p>
              {dispute.status === 'open' && (
                <div className="row">
                  <select aria-label="Dispute resolution" value={resolution} onChange={(event) => setResolution(event.target.value as Resolution)}>
                    {RESOLUTIONS.map((item) => <option key={item}>{item}</option>)}
                  </select>
                  <button className="primary" onClick={() => finish(resolveDispute(world, dispute.id, resolution), 'Resolve Dispute')}>Resolve Dispute</button>
                </div>
              )}
            </article>
          ))}
          {(world.landTreaties ?? []).slice(0, 3).map((treaty) => <div className="card" key={treaty.id}>{treaty.note}</div>)}
        </>
      )}
      {section === 'trade' && (
        <>
          <p>Simulated export balance {balance.exports}. Import balance {balance.imports.toFixed(1)}. Price index {priceIndex(world)}%. Sample basket {localPrice(world, 10)} virtual credits. {convertCredits(world, localPrice(world, 10))}</p>
          <div className="row">
            {supplyDemand(world).map((item) => <span className="chip" key={item.good}>{item.good}: supply {item.supply} · demand {item.demand} · surplus {item.surplus}</span>)}
          </div>
          <div className="row">
            <select aria-label="Trade from" value={routeFrom} onChange={(event) => setRouteFrom(event.target.value)}>{world.settlements.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
            <select aria-label="Trade to" value={routeTo} onChange={(event) => setRouteTo(event.target.value)}>{world.settlements.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
            <select aria-label="Trade mode" value={routeMode} onChange={(event) => setRouteMode(event.target.value as TradeMode)}>{TRADE_MODES.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="Trade good" value={routeGood} onChange={(event) => setRouteGood(event.target.value as GoodId)}>{GOODS.map((item) => <option key={item}>{item}</option>)}</select>
            <button className="ghost" onClick={() => finish(createTradeRoute(world, { fromId: routeFrom, toId: routeTo, mode: routeMode, good: routeGood }), 'Create Trade Route')}>Create Trade Route</button>
          </div>
          <div className="row">
            <select aria-label="Trade route" value={routeId} onChange={(event) => { setRouteId(event.target.value); const route = world.tradeRoutes?.find((item) => item.id === event.target.value); if (route) { setTariff(route.tariff); setEmbargo(route.embargo) } }}>
              {(world.tradeRoutes ?? []).map((route) => <option key={route.id} value={route.id}>{route.good} · {route.mode} · {route.open ? 'open' : 'paused'}</option>)}
            </select>
          </div>
          <label className="field">Tariff / Embargo slider: {tariff}%
            <input type="range" min={0} max={50} value={tariff} onChange={(event) => setTariff(Number(event.target.value))} />
          </label>
          <label className="row"><input type="checkbox" checked={embargo} onChange={(event) => setEmbargo(event.target.checked)} /> Temporary trade embargo / paused</label>
          <button className="primary" onClick={() => finish(openTradeRoute(world, routeId, tariff, embargo), 'Open Trade Route')}>Open Trade Route & Apply Tariff</button>
          {(world.tradeRoutes ?? []).map((route) => (
            <article className="card" key={route.id}>{route.good} · {route.mode} · surplus {route.surplus} · tariff {route.tariff}% · {route.embargo ? 'embargo' : route.open ? 'open' : 'closed'}</article>
          ))}
          <p className="muted">Goods: {GOODS.join(', ')}. Modes: {TRADE_MODES.join(', ')}.</p>
        </>
      )}
      {section === 'laws' && (
        <>
          <p className="muted">Fictional town bylaws only. Examples: {BYLAW_EXAMPLES.join(', ')}.</p>
          <p>Simulation meters — safety {world.strategyMeters?.safety ?? 62}, canopy {world.strategyMeters?.canopy ?? 48}, cleanliness {world.strategyMeters?.cleanliness ?? 58}, mood {world.mood.gantry}.</p>
          <div className="row">
            <input value={customLaw} onChange={(event) => setCustomLaw(event.target.value)} aria-label="Custom bylaw" />
            <button className="primary" onClick={() => finish(draftBylaw(world, councilId, customLaw), 'Write Custom Bylaw')}>+ Write Custom Bylaw</button>
          </div>
          {(world.bylaws ?? []).filter((item) => item.councilId === councilId).map((bylaw) => (
            <article className="card stack" key={bylaw.id}>
              <strong>{bylaw.title}</strong>
              <span>{bylaw.status} · Yes {bylaw.votesYes} · No {bylaw.votesNo}</span>
              <div className="row">
                <button className="ghost" onClick={() => finish(voteBylaw(world, bylaw.id, true), 'Vote Bylaw')}>Vote Yes</button>
                <button className="ghost" onClick={() => finish(voteBylaw(world, bylaw.id, false), 'Vote Bylaw')}>Vote No</button>
                {bylaw.status !== 'enacted' && <button className="primary" onClick={() => finish(enactBylaw(world, bylaw.id), 'Enact Bylaw')}>Enact / Toggle On</button>}
                {bylaw.status === 'enacted' && <button className="ghost" onClick={() => finish(repealBylaw(world, bylaw.id), 'Repeal Bylaw')}>Repeal</button>}
              </div>
            </article>
          ))}
          <p>Enacted here: {enactedBylaws(world, councilId).map((item) => item.title).join(', ') || 'None yet'}.</p>
        </>
      )}
      {section === 'treasury' && (
        <>
          <span className="alliance-banner">{TAX_BANNER}</span>
          {UNIVERSAL_TAX_KEYS.map((key) => (
            <label className="field" key={key}>{key}: {universal[key]}%
              <input aria-label={key} type="range" min={0} max={35} value={universal[key]} onChange={(event) => setUniversal({ ...universal, [key]: Number(event.target.value) })} />
            </label>
          ))}
          <label className="field">Town share {split.town}%
            <input aria-label="Town revenue share" type="range" min={0} max={100} value={split.town} onChange={(event) => setSplit({ ...split, town: Number(event.target.value) })} />
          </label>
          <label className="field">State share {split.state}%
            <input aria-label="State revenue share" type="range" min={0} max={100} value={split.state} onChange={(event) => setSplit({ ...split, state: Number(event.target.value) })} />
          </label>
          <label className="field">Country share {split.country}%
            <input aria-label="Country revenue share" type="range" min={0} max={100} value={split.country} onChange={(event) => setSplit({ ...split, country: Number(event.target.value) })} />
          </label>
          <label className="row"><input type="checkbox" checked={exemptPantry} onChange={(event) => setExemptPantry(event.target.checked)} /> Exempt community pantry drives</label>
          <label className="row"><input type="checkbox" checked={exemptAid} onChange={(event) => setExemptAid(event.target.checked)} /> Exempt developing-country aid kits</label>
          <button className="primary" onClick={() => finish(saveUniversalTaxes(world, councilId, universal, split, { pantry: exemptPantry, aid: exemptAid }), 'Save Universal Taxes')}>Save Universal Taxes</button>
          {BUDGET_KEYS.map((key) => (
            <label className="field" key={key}>{key}: {budget[key]}
              <input type="range" min={0} max={40} value={budget[key]} onChange={(event) => setBudget({ ...budget, [key]: Number(event.target.value) })} />
            </label>
          ))}
          <p>Collected Virtual Revenue: {book?.revenue ?? 0}. Safety {world.strategyMeters?.safety ?? 62}, canopy {world.strategyMeters?.canopy ?? 48}, cleanliness {world.strategyMeters?.cleanliness ?? 58}. Community Safety funds fictional check-ins only. For real emergencies, call 911 or contact your local law enforcement.</p>
          <button className="primary" onClick={() => finish(saveTaxes(world, councilId, book?.rates ?? { 'Local Sales/Market Fee': 6, 'Property/Land Care Levy': 4, 'Transit/Airport Fee': 3, 'Green-Energy Credit/Rebate': 2 }, budget), 'Save Treasury')}>Save Taxes & Budget</button>
        </>
      )}
      {section === 'currency' && (
        <>
          <p className="muted">Educational toy exchange only. Not real economics, financial advice, or crypto.</p>
          <h3 style={{ margin: 0 }}>Simulated Exchange Rate Table</h3>
          {exchangeTable(world).map((item) => (
            <article className="card" key={`${item.name}-${item.symbol}`}>{item.name} {item.symbol} · rate {item.rate.toFixed(2)} · vs Brightvane Sol {item.vsSol.toFixed(2)} · mint/reserve toy math · {item.stability}</article>
          ))}
          {(world.currencies ?? []).map((item) => (
            <article className="card" key={item.id}>{item.name} {item.symbol} · rate {item.rate.toFixed(2)} · mint {item.mint} · reserve {item.reserve} · {item.stability}</article>
          ))}
          <label className="field">Fictional country or region
            <select value={currencyPlace} onChange={(event) => setCurrencyPlace(event.target.value)}>
              <option value="brightvane-region">Brightvane Region</option>
              {(world.fictionalCountries ?? []).map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
              {world.settlements.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label className="field">Currency name<input value={currencyName} onChange={(event) => setCurrencyName(event.target.value)} /></label>
          <label className="field">Symbol<input value={symbol} onChange={(event) => setSymbol(event.target.value)} /></label>
          <label className="field">Starting exchange rate {rate.toFixed(2)}
            <input type="range" min={0.2} max={5} step={0.1} value={rate} onChange={(event) => setRate(Number(event.target.value))} />
          </label>
          <label className="field">Virtual mint {mint}
            <input type="range" min={0} max={100} value={mint} onChange={(event) => setMint(Number(event.target.value))} />
          </label>
          <label className="field">Virtual reserve {reserve}
            <input type="range" min={0} max={100} value={reserve} onChange={(event) => setReserve(Number(event.target.value))} />
          </label>
          <button className="primary" onClick={() => finish(saveCurrency(world, { placeId: currencyPlace, name: currencyName, symbol, rate, mint, reserve }), 'Create Currency')}>Create & Customize Currency</button>
          <p>Live conversion preview: {convertCredits(world, 12)} · tariff-adjusted {localPrice(world, 12)}. Current local currency: {currency?.name ?? 'Brightvane Sol'}.</p>
        </>
      )}
    </section>
  )
}

export type { GoodId, TradeMode, TaxKey, BudgetKey }

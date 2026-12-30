import { useState } from 'react'
import { ACCESS_PLAN, PLAN_FAQ } from '../lib/plans'
import { ACCESS_POLICY_BODY, ACCESS_POLICY_ENFORCEMENT, ACCESS_POLICY_LABEL } from '../lib/policy'

export function PlansPage() {
  const [note, setNote] = useState('')

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Free for Everyone — Open Independent Prototype.</strong> Every module stays $0. No paywall, no fee, no subscription, and no credit card. Synced accounts are for companies and employees only.
      </div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>{ACCESS_PLAN.name}</h2>
        <p className="mission">{ACCESS_PLAN.price} {ACCESS_PLAN.cadence}</p>
        <p>{ACCESS_PLAN.audience}</p>
        <ul>
          {ACCESS_PLAN.features.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>
        <button
          className="primary"
          onClick={() => setNote('Every module stays open at $0. No charge was required.')}
        >
          Continue with free access for everyone
        </button>
        {note && <div className="banner">{note}</div>}
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>{ACCESS_POLICY_LABEL}</h2>
        <p>{ACCESS_POLICY_BODY}</p>
        <p>{ACCESS_POLICY_ENFORCEMENT}</p>
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Independent prototype</h2>
        <p>
          GantryVane is an independent prototype. It is not affiliated with Tesla or any other company, and it is not a government or military product. It uses no official logos or seals, includes no street address, and does not claim affiliation or endorsement.
        </p>
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>FAQ</h2>
        {PLAN_FAQ.map((item) => (
          <div className="card" key={item.q}>
            <strong>{item.q}</strong>
            <p>{item.a}</p>
          </div>
        ))}
      </section>
    </div>
  )
}

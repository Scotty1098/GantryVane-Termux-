import { useState } from 'react'
import { ACCESS_PLAN, PLAN_FAQ } from '../lib/plans'
import { ACCESS_POLICY_BODY, ACCESS_POLICY_ENFORCEMENT, ACCESS_POLICY_LABEL } from '../lib/policy'

export function PlansPage() {
  const [note, setNote] = useState('')

  return (
    <div className="stack">
      <div className="banner">
        <strong>Free Explorer is available now — $0.</strong> Explore the current public GANTRYVANE experience without a subscription or credit card. Paid memberships are not required to get started and are not being activated by this page.
      </div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Free Explorer</h2>
        <p className="mission">$0 · Free forever</p>
        <p>Start with the public website and current AI World experience. Explore available destinations, learn about the project, and try the features that are currently implemented.</p>
        <ul>
          <li>Public GANTRYVANE website and project information</li>
          <li>Access to the current AI World starter experience</li>
          <li>Available learning, building, and exploration areas</li>
          <li>No subscription or credit card required</li>
        </ul>
        <button className="primary" onClick={() => { window.location.hash = '#/world'; setNote('Opening the current AI World experience.') }}>
          Enter AI World free
        </button>
        {note && <div className="banner">{note}</div>}
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>AI World membership preview</h2>
        <p>GANTRY AI World has a separate proposed membership model for research capacity, engineering tools, and simulation resources. It does not change GANTRY Personal AI pricing or access.</p>
        <button onClick={() => { window.location.hash = '#/ai-world-membership' }}>View AI World pricing and VR access</button>
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Optional membership — future</h2>
        <p>GANTRY may introduce optional Basic, Advanced, and Premium memberships after the AI World experience is ready. No future membership is needed to use Free Explorer, and no paid tier is being sold here.</p>
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>{ACCESS_POLICY_LABEL}</h2>
        <p>{ACCESS_POLICY_BODY}</p>
        <p>{ACCESS_POLICY_ENFORCEMENT}</p>
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Independent prototype</h2>
        <p>GantryVane is an independent prototype. It is not affiliated with any other company, and it is not a government or military product. It uses no official logos or seals, includes no street address, and does not claim affiliation or endorsement.</p>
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

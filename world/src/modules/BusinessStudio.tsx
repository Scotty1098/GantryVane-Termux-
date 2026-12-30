import { useMemo, useState } from 'react'
import { CANVAS_FIELDS, CHECKLIST_ITEMS, IDEAS } from '../lib/businessData'
import { loadJson, saveJson } from '../lib/storage'
import type { BusinessPlan } from '../types'

const DEFAULT_PLAN: BusinessPlan = {
  ideasDomain: 'all',
  ideasBudget: 'all',
  ideasSkill: 'all',
  checklist: {},
  canvas: {},
  price: 49,
  variableCost: 18,
  fixedCost: 2400,
  updatedAt: Date.now(),
}

export function BusinessStudio() {
  const [plan, setPlan] = useState<BusinessPlan>(() => loadJson('fl-business', DEFAULT_PLAN))
  const [seed, setSeed] = useState(0)

  const update = (patch: Partial<BusinessPlan>) => {
    const next = { ...plan, ...patch, updatedAt: Date.now() }
    setPlan(next)
    saveJson('fl-business', next)
  }

  const ideas = useMemo(() => {
    return IDEAS.filter((idea) => {
      const domainOk = plan.ideasDomain === 'all' || idea.domain === plan.ideasDomain
      const budgetOk = plan.ideasBudget === 'all' || idea.budget === plan.ideasBudget
      const skillOk = plan.ideasSkill === 'all' || idea.skills.includes(plan.ideasSkill)
      return domainOk && budgetOk && skillOk
    })
  }, [plan.ideasDomain, plan.ideasBudget, plan.ideasSkill])

  const featured = ideas.length ? ideas[seed % ideas.length] : null
  const contribution = Number.isFinite(plan.price) && Number.isFinite(plan.variableCost) ? plan.price - plan.variableCost : Number.NaN
  const breakEven = contribution > 0 && Number.isFinite(plan.fixedCost) ? Math.ceil(plan.fixedCost / contribution) : null
  const done = CHECKLIST_ITEMS.filter((item) => plan.checklist[item.id]).length

  return (
    <div className="stack">
      <div className="banner">Plans save in this browser with localStorage so you can iterate without an account.</div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Idea generator</h2>
        <div className="grid grid-3">
          <label className="field">Domain
            <select value={plan.ideasDomain} onChange={(e) => update({ ideasDomain: e.target.value })}>
              <option value="all">All</option>
              <option>EV</option>
              <option>Robotics</option>
              <option>Software</option>
              <option>E-commerce</option>
            </select>
          </label>
          <label className="field">Budget
            <select value={plan.ideasBudget} onChange={(e) => update({ ideasBudget: e.target.value })}>
              <option value="all">All</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label className="field">Skill
            <select value={plan.ideasSkill} onChange={(e) => update({ ideasSkill: e.target.value })}>
              <option value="all">All</option>
              <option value="software">Software</option>
              <option value="operations">Operations</option>
              <option value="sales">Sales</option>
              <option value="robotics">Robotics</option>
              <option value="engineering">Engineering</option>
              <option value="teaching">Teaching</option>
            </select>
          </label>
        </div>
        {featured ? (
          <div className="card">
            <strong>{featured.title}</strong>
            <p>{featured.summary}</p>
            <p className="muted">{featured.domain} · {featured.budget} budget · {featured.skills.join(', ')}</p>
          </div>
        ) : (
          <div className="card">No idea matches those filters. Broaden domain, budget, or skill.</div>
        )}
        <button className="primary" onClick={() => setSeed((value) => value + 1)}>Generate another idea</button>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Launch checklist · {done}/{CHECKLIST_ITEMS.length}</h2>
        {CHECKLIST_ITEMS.map((item) => (
          <label className="check-row" key={item.id}>
            <input
              type="checkbox"
              checked={Boolean(plan.checklist[item.id])}
              onChange={(event) => update({ checklist: { ...plan.checklist, [item.id]: event.target.checked } })}
            />
            {item.label}
          </label>
        ))}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Lean business model canvas</h2>
        <div className="grid grid-3">
          {CANVAS_FIELDS.map((field) => (
            <label className="field" key={field.id}>
              {field.label}
              <textarea
                value={plan.canvas[field.id] ?? ''}
                onChange={(event) => update({ canvas: { ...plan.canvas, [field.id]: event.target.value } })}
              />
            </label>
          ))}
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Unit economics and break-even</h2>
        <div className="grid grid-3">
          <label className="field">Price<input type="number" value={plan.price} onChange={(e) => update({ price: Number(e.target.value) })} /></label>
          <label className="field">Variable cost<input type="number" value={plan.variableCost} onChange={(e) => update({ variableCost: Number(e.target.value) })} /></label>
          <label className="field">Fixed cost<input type="number" value={plan.fixedCost} onChange={(e) => update({ fixedCost: Number(e.target.value) })} /></label>
        </div>
        <div className="telemetry">
          <div className="metric"><span>Contribution</span><strong>{Number.isFinite(contribution) ? contribution.toFixed(2) : 'Enter valid numbers'}</strong></div>
          <div className="metric"><span>Break-even units</span><strong>{breakEven ?? 'n/a'}</strong></div>
        </div>
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Village economy study</h2>
        <p className="muted">The AI World Virtual Economy uses fictional Virtual Civic Credits only. It is not real money or a real company ledger.</p>
        <button className="ghost" onClick={() => { window.location.hash = '#/world' }}>Open AI World economy</button>
      </section>
    </div>
  )
}

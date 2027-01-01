import { getAIWorldPlanCatalog } from '../../server/ai-world-plans.js'

const DEVICE_PATHS = [
  { name: 'Meta Quest', path: 'WebXR where supported; native OpenXR client planned' },
  { name: 'PICO', path: 'WebXR where supported; native OpenXR client planned' },
  { name: 'HTC Vive / Valve Index', path: 'Compatible PC VR browser or native OpenXR client planned' },
  { name: 'Apple Vision Pro', path: 'Dedicated visionOS client or supported browser path planned' },
  { name: 'PlayStation VR2', path: 'Separate PlayStation integration and approval required' },
]

export function AIWorldMembershipPage() {
  const plans = getAIWorldPlanCatalog()
  return (
    <div className="stack">
      <section className="panel stack">
        <span className="eyebrow">GANTRY AI WORLD · MEMBERSHIP</span>
        <h2 style={{ margin: 0 }}>One membership. Your supported devices.</h2>
        <p>Explore the research world, collaborate with AI, and build projects across desktop, mobile, and supported VR clients. Headset compatibility is not restricted by subscription tier.</p>
        <div className="banner"><strong>Preview only — subscriptions are not on sale.</strong> These are proposed prices. Checkout, usage limits, and headset certification must be completed before paid memberships launch.</div>
      </section>
      <section className="grid-cards">
        {plans.map((plan) => (
          <article className="panel stack" key={plan.code}>
            <div className="row-between"><h3 style={{ margin: 0 }}>{plan.name}</h3>{plan.code === 'world_free' && <span className="pill">Free forever</span>}</div>
            <div className="price">{plan.priceCents === 0 ? '$0' : '$' + (plan.priceCents / 100).toFixed(2)}<small>/month</small></div>
            {plan.annualPriceCents > 0 && <p className="muted">Proposed annual: ${' + (plan.annualPriceCents / 100).toFixed(2) + '} (10 months' price)</p>}
            <ul>{plan.features.map((feature) => <li key={feature}>{feature.replaceAll('-', ' ')}</li>)}</ul>
            <p className="muted">Same device-access policy on every tier.</p>
            <button className={plan.code === 'world_free' ? 'primary' : ''} disabled={plan.priceCents > 0} onClick={() => { window.location.hash = '#/world' }}>{plan.priceCents === 0 ? 'Enter AI World free' : 'Coming after launch'}</button>
          </article>
        ))}
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Headset compatibility roadmap</h2>
        <p>We are targeting broad headset support, but compatibility is verified per headset, operating system, browser, and runtime. These are development paths, not claims of current certification.</p>
        <div className="stack">{DEVICE_PATHS.map((device) => <div className="card" key={device.name}><strong>{device.name}</strong><p>{device.path}</p></div>)}</div>
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>What paid memberships support</h2>
        <ul><li>More AI collaboration and research capacity.</li><li>Advanced engineering, blueprint, and simulation tools.</li><li>Additional saved-project capacity and priority resources.</li></ul>
        <p className="muted">No tier promises unlimited AI processing. Allowances will be published before checkout opens.</p>
        <p className="muted">GANTRY Personal AI remains a separate product. This AI World membership does not change Personal AI pricing or account access.</p>
      </section>
    </div>
  )
}

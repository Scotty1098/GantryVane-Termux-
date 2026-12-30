type Props = {
  onExplore: () => void
  onPlans: () => void
  onTeam: () => void
}

export function WelcomePage({ onExplore, onPlans, onTeam }: Props) {
  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Free for Everyone — Open Independent Prototype.</strong> Every module stays $0. No paywall, no fee, no subscription, and no credit card. Local guest mode stays open. Synced accounts are for companies and employees only.
      </div>
      <section className="panel stack welcome-hero">
        <p className="mission">Built so people can learn and make practical technology</p>
        <h2 style={{ margin: 0 }}>Free for Everyone — Open Independent Prototype</h2>
        <p>
          This studio stays free. Local guest mode can use every module with sample data. Synced accounts are limited to companies and employees. Email verification and MFA are not connected yet. GantryVane is an independent prototype and does not claim official endorsement or affiliation.
        </p>
        <div className="row">
          <button className="primary" onClick={onPlans}>View free access for everyone</button>
          <button className="ghost" onClick={onTeam}>Open Team Ideas & Review</button>
          <button className="ghost" onClick={onExplore}>Explore the studio preview</button>
        </div>
      </section>
      <div className="grid grid-2">
        <article className="card">
          <strong>Free for everyone</strong>
          <p>Every module stays open at $0. There is no paywall, no subscription, and no credit card. Use sample data only.</p>
        </article>
        <article className="card">
          <strong>Team review preview</strong>
          <p>Any team can save ideas locally. Managers can review them with a prototype role switcher.</p>
        </article>
        <article className="card">
          <strong>Independent prototype</strong>
          <p>No official logos, no street address, and no claim of company or agency endorsement.</p>
        </article>
        <article className="card">
          <strong>Sample connections</strong>
          <p>Bank, brokerage, and phone hubs are demo only. They never ask for real credentials or account numbers.</p>
        </article>
        <article className="card">
          <strong>Teach GantryVane</strong>
          <p>Local Memory & Custom Q&A Trainer — Not Live Neural-Weight Retraining.</p>
        </article>
      </div>
    </div>
  )
}

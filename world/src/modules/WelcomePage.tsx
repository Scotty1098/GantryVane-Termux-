import { PublicAnnouncements } from './PublicAnnouncements'

type Props = { onExplore: () => void; onPlans: () => void; onTeam: () => void }

const destinations = [
  { number: '01', title: 'Living world', detail: 'Explore realistic towns, major cities, neighborhoods, infrastructure, and a connected world of residents.', action: 'Enter the world', route: 'world' },
  { number: '02', title: 'Beyond Earth', detail: 'Discover the solar system, orbital infrastructure, and imagined worlds.', action: 'Explore space', route: 'space' },
  { number: '03', title: 'Academy & studios', detail: 'Learn, experiment, design, and build across connected disciplines.', action: 'Open the academy', route: 'knowledge' },
]

export function WelcomePage({ onExplore, onPlans, onTeam }: Props) {
  return (
    <div className="world-landing">
      <section className="world-hero">
        <div className="world-hero-copy">
          <div className="world-eyebrow"><span /> GANTRY VANE · DIGITAL FRONTIER</div>
          <h2>One world.<br /><em>Infinite</em> possibilities.</h2>
          <p>Explore a living simulation. Build communities, discover new frontiers, and shape the future of a connected world.</p>
          <div className="world-hero-actions"><button className="primary world-enter" onClick={onExplore}>Enter AI World <span>↗</span></button><button className="ghost" onClick={onPlans}>Explore access</button></div>
          <div className="world-hero-meta"><span><i /> WORLD SIMULATION</span><span>EXPLORE · CREATE · DISCOVER</span></div>
        </div>
        <div className="world-hero-planet" role="img" aria-label="A luminous blue planet above a futuristic horizon"><div className="world-planet-glow" /><div className="world-planet" /><div className="world-planet-ring" /><div className="world-planet-horizon" /><div className="world-planet-label"><span>GV / 01</span><strong>THE WORLD AWAITS</strong></div></div>
      </section>
      <section className="world-destination-section">
        <div className="world-section-heading"><div><span className="world-kicker">CHOOSE YOUR FRONTIER</span><h3>Start exploring</h3></div><span className="world-section-note">A connected universe of experiences</span></div>
        <div className="world-destinations">
          {destinations.map((item, index) => (
            <article className={`world-destination world-destination-${index + 1}`} key={item.number}>
              <div className="world-destination-art"><span>{item.number}</span><div className="world-art-core" /></div>
              <div className="world-destination-copy"><span className="world-kicker">FRONTIER / {item.number}</span><h4>{item.title}</h4><p>{item.detail}</p></div>
              <button className="world-destination-link" onClick={item.route === 'world' ? onExplore : () => { window.location.hash = `#/${item.route}` }}>{item.action} <span>↗</span></button>
            </article>
          ))}
        </div>
      </section>
      <section className="world-connection-strip"><div><span className="world-kicker">CONNECTED BY DESIGN</span><h3>Your journey, your progress.</h3><p>AI World is its own web experience. Supported identity and account features connect with GANTRY Personal AI, which remains a separate product.</p></div><button className="ghost" onClick={onTeam}>Team workspace ↗</button></section>
      <PublicAnnouncements />
    </div>
  )
}

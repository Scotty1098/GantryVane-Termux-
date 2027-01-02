type WorkforceRole = {
  name: string
  focus: string
  stage: number
}

const ROLES: WorkforceRole[] = [
  { name: 'Site planning specialist', focus: 'Site access, work zones, surveying concepts, and sequencing.', stage: 0 },
  { name: 'Civil infrastructure specialist', focus: 'Grading concepts, drainage corridors, and access-road coordination.', stage: 1 },
  { name: 'Structural design specialist', focus: 'Preliminary building frames and structural coordination.', stage: 2 },
  { name: 'Building-envelope specialist', focus: 'Roof, façade, glazing, and weather-protection concepts.', stage: 3 },
  { name: 'MEP and utilities specialist', focus: 'Illustrative power, water, climate, and communications systems.', stage: 4 },
  { name: 'Safety and compliance reviewer', focus: 'Review checkpoints, open risks, and professional approval requirements.', stage: 5 },
]

function roleStatus(roleStage: number, activeStage: number) {
  if (activeStage < 0 || roleStage > activeStage) return 'Queued'
  if (roleStage === activeStage) return 'Working in simulation'
  if (roleStage === 5) return 'Awaiting human sign-off'
  return 'Stage complete'
}

export function ConstructionWorkforcePanel({ activeStage }: { activeStage: number }) {
  return (
    <section className="card stack" aria-label="Simulated AI construction workforce">
      <div>
        <p className="eyebrow">AI WORKFORCE · SIMULATED COORDINATION</p>
        <strong>Specialist coordination board</strong>
        <p className="muted">These are illustrative role assignments inside this local simulation. They do not invoke live AI providers, perform engineering review, or direct real construction work.</p>
      </div>
      <div className="stack" style={{ gap: 10 }}>
        {ROLES.map((role) => {
          const status = roleStatus(role.stage, activeStage)
          return (
            <article className="card stack" key={role.name} style={{ gap: 5 }}>
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                <strong>{role.name}</strong>
                <span className="muted">{status}</span>
              </div>
              <span className="muted">{role.focus}</span>
            </article>
          )
        })}
      </div>
      <div className="banner warn">
        Human approval remains mandatory. The safety and compliance role is a simulated checkpoint, not a substitute for licensed professionals, inspections, permits, or authority approval.
      </div>
    </section>
  )
}

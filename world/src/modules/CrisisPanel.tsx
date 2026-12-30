import { useState } from 'react'
import { api, currentUser } from '../lib/api'
import { autoSaveNote, recordEvent } from '../lib/aiLog'
import {
  COACH_KEYS,
  CRISIS_BANNER,
  CRISIS_NOTE,
  CRISIS_OUTCOMES,
  CRISIS_ROLES,
  CRISIS_SCENARIOS,
  CRISIS_STAGES,
  allianceCrisisSupport,
  applyCrisisTurn,
  crisisCoachPrompt,
  crisisTextProblem,
  replayCrisis,
  resolveCrisis,
  setCrisisMode,
  startCrisisScenario,
  type CrisisOutcome,
  type CrisisRole,
  type CrisisScenarioId,
} from '../lib/crisis'
import { SAFETY_EMERGENCY, type WorldSave } from '../lib/worldModel'

const STAGE_COLORS = ['#7ee0a3', '#f0b429', '#e0a15a', '#d9896a', '#7aa2ff']

export function CrisisPanel({ world, persist, setStatus }: { world: WorldSave; persist: (world: WorldSave) => void; setStatus: (note: string) => void }) {
  const [scenario, setScenario] = useState<CrisisScenarioId>(world.crisisScenario || CRISIS_SCENARIOS[0])
  const [role, setRole] = useState<CrisisRole>(world.crisisRole || 'Mediator')
  const [draft, setDraft] = useState('Please verify the water report, keep the school corridor open, and pause the trade friction while we talk.')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const counters = world.crisisCounters
  const stageIndex = Math.max(0, CRISIS_STAGES.indexOf(world.crisisStage ?? 'Stable & Cooperative'))

  const finish = (result: { world?: WorldSave; error?: string; note?: string }, title: string) => {
    if (result.error || !result.world) {
      const error = result.error || 'Could not update that fictional crisis practice.'
      setNote(error)
      setStatus(error)
      return
    }
    persist(result.world)
    const text = result.note || title
    setNote(text)
    recordEvent('Civic', title, text)
    autoSaveNote(title, `${CRISIS_BANNER} ${text}`, 'Village & Jobs', 'village-gov')
    setStatus(text)
  }

  const sendTurn = async () => {
    const problem = crisisTextProblem(draft)
    if (problem) {
      setNote(problem)
      setStatus(problem)
      return
    }
    setBusy(true)
    let actor: string | undefined
    if (currentUser()) {
      const remote = await api<{ reply: string }>('/api/ai/chat', { method: 'POST', body: { message: crisisCoachPrompt(world, draft) } })
      if (remote.ok && remote.data.reply && !crisisTextProblem(remote.data.reply, 900)) actor = `Fictional scenario actor: ${remote.data.reply}`
    }
    finish(applyCrisisTurn(world, draft, actor), 'Crisis practice turn')
    setBusy(false)
  }

  return (
    <section className="panel stack" id="crisis-panel">
      <h2 style={{ margin: 0 }}>Crisis & Conflict Sim</h2>
      <span className="alliance-banner">{CRISIS_BANNER}</span>
      <p className="muted">{CRISIS_NOTE} {SAFETY_EMERGENCY}</p>
      {note && <p className="banner" id="crisis-action-note">{note}</p>}
      <label className="row"><input type="checkbox" checked={world.crisisMode === true} onChange={(event) => persist(setCrisisMode(world, event.target.checked))} /> Abstract escalation mode</label>
      <div className="crisis-ladder" aria-label="Escalation stage ladder">
        {CRISIS_STAGES.map((stage, index) => (
          <span key={stage} className={index === stageIndex ? 'active' : ''} style={{ background: STAGE_COLORS[index] }}>{index + 1}. {stage}</span>
        ))}
      </div>
      <div className="row">
        <select aria-label="Crisis scenario" value={scenario} onChange={(event) => setScenario(event.target.value as CrisisScenarioId)}>{CRISIS_SCENARIOS.map((item) => <option key={item}>{item}</option>)}</select>
        <select aria-label="Crisis role" value={role} onChange={(event) => setRole(event.target.value as CrisisRole)}>{CRISIS_ROLES.map((item) => <option key={item}>{item}</option>)}</select>
        <button className="primary" onClick={() => finish(startCrisisScenario(world, scenario, role), 'Start Crisis Scenario')}>Start Training Scenario</button>
      </div>
      {counters && (
        <div className="row">
          <span className="chip">Tension Level {counters.tension}</span>
          <span className="chip">Territory Influence {counters.influence}</span>
          <span className="chip">Supply & Reserve {counters.supply}</span>
          <span className="chip">Civilian Safety {counters.civilianSafety}</span>
          <span className="chip">Infrastructure Resilience {counters.infrastructure}</span>
          <span className="chip">Diplomatic Trust {counters.trust}</span>
          <span className="chip">Peace Readiness {counters.peace}</span>
        </div>
      )}
      <button className="ghost" onClick={() => finish(allianceCrisisSupport(world), 'Alliance Support')}>Request Alliance Support</button>
      <h3 style={{ margin: 0 }}>AI Crisis Coach & Scenario Partner</h3>
      <p className="muted">The coach uses server AI when you are signed in and a key is configured. Otherwise it uses the built-in practice partner. Replies stay labeled as fictional scenario actors.</p>
      <textarea value={draft} onChange={(event) => setDraft(event.target.value)} aria-label="Crisis message" rows={3} />
      <button className="primary" disabled={busy} onClick={() => void sendTurn()}>Send to Scenario Partner</button>
      {(world.crisisTurns ?? []).slice(0, 4).map((turn) => (
        <article className="card stack" key={turn.id}>
          <strong>{turn.role} · {turn.stage}</strong>
          <span>You: {turn.user}</span>
          <span>{turn.actor}</span>
          <span className="muted">{turn.coach}</span>
          <span className="muted">{COACH_KEYS.map((key) => `${key} ${turn.scores[key]}`).join(' · ')}</span>
        </article>
      ))}
      <div className="row">
        {CRISIS_OUTCOMES.map((outcome) => (
          <button key={outcome} className={outcome === 'Treaty Signed' ? 'primary' : 'ghost'} onClick={() => finish(resolveCrisis(world, outcome as CrisisOutcome), outcome)}>{outcome === 'Treaty Signed' ? 'Negotiate Ceasefire / Peace Treaty' : outcome}</button>
        ))}
      </div>
      {world.crisisDebrief && (
        <article className="card stack" id="crisis-debrief">
          <strong>After-Action Debrief · {world.crisisDebrief.outcome}</strong>
          <p style={{ margin: 0 }}>{world.crisisDebrief.summary}</p>
          <span>Lowered tension: {world.crisisDebrief.lowered.join(' · ')}</span>
          <span>Raised tension: {world.crisisDebrief.raised.join(' · ')}</span>
          <span>{world.crisisDebrief.worldImpact}</span>
          <button className="ghost" onClick={() => finish(replayCrisis(world), 'Replay Crisis Scenario')}>Replay to Try a Better Outcome</button>
        </article>
      )}
    </section>
  )
}

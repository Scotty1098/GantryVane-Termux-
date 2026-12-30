import { useEffect, useState } from 'react'
import { api, currentUser, refreshSession } from '../lib/api'

type Presence = {
  displayName: string
  personalAIName: string
  participating: boolean
  district: string
  era: string
  lastLessonId: string | null
}

type Sim = {
  running: boolean
  tick: number
  era: string
  scenario: string
}

type Resident = {
  id: string
  name: string
  role: string
  enabled: boolean
}

export function WorldControlHub() {
  const [presence, setPresence] = useState<Presence | null>(null)
  const [sim, setSim] = useState<Sim | null>(null)
  const [founder, setFounder] = useState(false)
  const [eras, setEras] = useState<string[]>([])
  const [scenarios, setScenarios] = useState<{ id: string; title: string }[]>([])
  const [residents, setResidents] = useState<Resident[]>([])
  const [progress, setProgress] = useState<{ completed: number; total: number } | null>(null)
  const [status, setStatus] = useState('Loading AI World controls…')
  const [era, setEra] = useState('present')

  async function load() {
    await refreshSession()
    const me = await api<{ presence: Presence }>('/api/world/personal-ai/me')
    if (!me.ok) {
      setStatus(me.error || 'Sign in to control your Personal AI in AI World.')
      return
    }
    setPresence(me.data.presence)
    const simResult = await api<{ sim: Sim; founder: boolean; eras: string[]; scenarios: { id: string; title: string }[] }>('/api/world/sim')
    if (simResult.ok) {
      setSim(simResult.data.sim)
      setFounder(simResult.data.founder)
      setEras(simResult.data.eras)
      setScenarios(simResult.data.scenarios)
      setEra(simResult.data.sim.era)
    }
    const residentResult = await api<{ residents: Resident[] }>('/api/world/residents')
    if (residentResult.ok) setResidents(residentResult.data.residents)
    const prog = await api<{ completed: number; total: number }>('/api/academy/progress')
    if (prog.ok) setProgress({ completed: prog.data.completed, total: prog.data.total })
    const user = currentUser()
    setStatus(user ? `Signed in as ${user.displayName}. World-wide controls stay founder-only.` : 'Sign in required.')
  }

  useEffect(() => {
    void load()
  }, [])

  async function join(participating: boolean) {
    const result = participating
      ? await api('/api/world/personal-ai/join', { method: 'POST', body: {} })
      : await api('/api/world/personal-ai/leave', { method: 'POST', body: {} })
    setStatus(result.ok ? (participating ? 'Your Personal AI joined AI World.' : 'Your Personal AI paused participation.') : result.error)
    await load()
  }

  async function control(action: 'run' | 'pause' | 'step') {
    const result = await api('/api/world/sim/control', { method: 'POST', body: { action } })
    setStatus(result.ok ? `Simulation ${action} applied.` : result.error)
    await load()
  }

  async function travel(worldWide: boolean) {
    const result = await api('/api/world/sim/time-travel', { method: 'POST', body: { era, worldWide } })
    setStatus(result.ok ? `Time travel set to ${era}. Educational roleplay only.` : result.error)
    await load()
  }

  async function runScenario(id: string) {
    const result = await api('/api/world/sim/scenario', { method: 'POST', body: { scenario: id } })
    setStatus(result.ok ? 'Scenario started.' : result.error)
    await load()
  }

  async function toggleResident(resident: Resident) {
    const result = await api('/api/world/residents/' + resident.id + '/manage', {
      method: 'POST',
      body: { enabled: !resident.enabled },
    })
    setStatus(result.ok ? `${resident.name} updated.` : result.error)
    await load()
  }

  return (
    <div className="stack">
      <div className="banner">
        <strong>AI World control panel.</strong> Normal users control only their own Personal AI. Founders can run, pause, or step the shared simulation. Time travel is labeled educational roleplay.
      </div>
      <p className="muted">{status}</p>
      <div className="grid-2">
        <article className="card stack">
          <strong>Your Personal AI in AI World</strong>
          {presence ? (
            <>
              <p>{presence.personalAIName || presence.displayName} · {presence.participating ? 'participating' : 'paused'} · district {presence.district} · era {presence.era}</p>
              <p className="muted">Simulated software presence. Not conscious.</p>
              <div className="row">
                <button className="primary" onClick={() => void join(true)}>Join AI World</button>
                <button className="ghost" onClick={() => void join(false)}>Pause my Personal AI</button>
                <button className="ghost" onClick={() => { window.location.hash = '#/academy' }}>Open Academy</button>
              </div>
              {progress && <p>Academy progress: {progress.completed} / {progress.total}</p>}
            </>
          ) : (
            <p>No presence yet.</p>
          )}
        </article>
        <article className="card stack">
          <strong>Shared simulation</strong>
          {sim && <p>{sim.running ? 'Running' : 'Paused'} · tick {sim.tick} · era {sim.era}{sim.scenario ? ` · scenario ${sim.scenario}` : ''}</p>}
          {founder ? (
            <div className="row">
              <button className="primary" onClick={() => void control('run')}>Run</button>
              <button className="ghost" onClick={() => void control('pause')}>Pause</button>
              <button className="ghost" onClick={() => void control('step')}>Step</button>
            </div>
          ) : (
            <p className="muted">Run, pause, and step are founder-only. You can still time-travel your own Personal AI.</p>
          )}
          <label className="field">Timeline era
            <select value={era} onChange={(event) => setEra(event.target.value)}>
              {eras.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <div className="row">
            <button className="ghost" onClick={() => void travel(false)}>Time travel my Personal AI</button>
            {founder && <button className="ghost" onClick={() => void travel(true)}>Time travel the shared world</button>}
          </div>
        </article>
      </div>
      <article className="card stack">
        <strong>Scenarios</strong>
        {founder ? (
          <div className="row">
            {scenarios.map((scenario) => (
              <button key={scenario.id} className="ghost" onClick={() => void runScenario(scenario.id)}>{scenario.title}</button>
            ))}
          </div>
        ) : (
          <p className="muted">Scenario triggers are founder-only.</p>
        )}
      </article>
      <article className="card stack">
        <strong>AI residents</strong>
        <p className="muted">Residents are simulated. They are not conscious.</p>
        {residents.map((resident) => (
          <div key={resident.id} className="row">
            <span>{resident.name} · {resident.role} · {resident.enabled ? 'enabled' : 'paused'}</span>
            {founder && (
              <button className="ghost" onClick={() => void toggleResident(resident)}>
                {resident.enabled ? 'Pause resident' : 'Enable resident'}
              </button>
            )}
          </div>
        ))}
      </article>
    </div>
  )
}

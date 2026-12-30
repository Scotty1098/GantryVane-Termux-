import { useEffect, useState } from 'react'
import { api, currentUser, SESSION_EVENT } from '../lib/api'

const STEPS = [
  'Account & Company Ready',
  'Optional 2FA Setup',
  'Try Chat / AI Tools',
  'Explore Tab Library / Ctrl+K',
  'Save or Import a File',
  'Create a Note or Project',
]
const KEY = 'fl-onboarding'

type State = { skipped?: boolean; done?: string[] }

function loadLocal(): State {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') as State } catch { return {} }
}

export function OnboardingTour({ onOpenAccount }: { onOpenAccount: () => void }) {
  const [state, setState] = useState<State>(() => loadLocal())
  const [open, setOpen] = useState(() => !loadLocal().skipped)

  const persist = (next: State) => {
    setState(next)
    localStorage.setItem(KEY, JSON.stringify(next))
    if (currentUser()) void api('/api/prefs', { method: 'PATCH', body: { onboarding: next } })
  }

  useEffect(() => {
    const sync = () => {
      if (!currentUser()) return
      void api<{ onboarding: State | null }>('/api/prefs').then((result) => {
        if (result.ok && result.data.onboarding) {
          setState(result.data.onboarding)
          setOpen(!result.data.onboarding.skipped)
        }
      })
    }
    sync()
    window.addEventListener(SESSION_EVENT, sync)
    const reopen = () => { setOpen(true); persist({ ...loadLocal(), skipped: false }) }
    window.addEventListener('gv-reset-tour', reopen)
    return () => {
      window.removeEventListener(SESSION_EVENT, sync)
      window.removeEventListener('gv-reset-tour', reopen)
    }
  }, [])

  if (!open || state.skipped) return null
  return (
    <aside className="panel stack tour-panel">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <strong>Getting started</strong>
        <button className="ghost" onClick={() => setOpen(false)}>Close</button>
      </div>
      <p className="muted">This checklist never blocks navigation. Skip it any time, or reset it from Account.</p>
      {STEPS.map((step) => (
        <label className="row" key={step}>
          <input type="checkbox" checked={Boolean(state.done?.includes(step))} onChange={(event) => {
            const done = new Set(state.done ?? [])
            if (event.target.checked) done.add(step)
            else done.delete(step)
            persist({ ...state, done: [...done] })
          }} />
          {step}
        </label>
      ))}
      <div className="row">
        <button className="ghost" onClick={() => { persist({ ...state, skipped: true }); setOpen(false) }}>Skip</button>
        <button className="ghost" onClick={() => onOpenAccount()}>Open Account</button>
      </div>
    </aside>
  )
}

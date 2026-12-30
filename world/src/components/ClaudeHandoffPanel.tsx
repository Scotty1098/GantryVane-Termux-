import { useState } from 'react'
import {
  EMPTY_HANDOFF,
  HANDOFF_CHECKLIST,
  buildClaudeBrief,
  buildClaudeEnvelope,
  handoffBlocked,
  type ClaudeHandoffDraft,
} from '../lib/claudeHandoff'
import { findPii, redactPii } from '../lib/pii'
import { loadJson, saveJson } from '../lib/storage'

const DRAFT_KEY = 'fl-claude-handoff'
const CHECK_KEY = 'fl-claude-checklist'

function redactDraft(draft: ClaudeHandoffDraft): ClaudeHandoffDraft {
  return {
    goal: redactPii(draft.goal),
    folderLabel: redactPii(draft.folderLabel),
    constraints: redactPii(draft.constraints),
    testCommand: redactPii(draft.testCommand),
  }
}

export function ClaudeHandoffPanel() {
  const [draft, setDraft] = useState<ClaudeHandoffDraft>(() => loadJson(DRAFT_KEY, EMPTY_HANDOFF))
  const [checked, setChecked] = useState<Record<string, boolean>>(() => loadJson(CHECK_KEY, {}))
  const [brief, setBrief] = useState('')
  const [envelope, setEnvelope] = useState('')
  const [status, setStatus] = useState('')
  const [piiWarning, setPiiWarning] = useState('')

  const update = (patch: Partial<ClaudeHandoffDraft>) => {
    const next = { ...draft, ...patch }
    setDraft(next)
    saveJson(DRAFT_KEY, next)
  }

  const generate = (allowRedacted = false) => {
    const combined = `${draft.goal}\n${draft.folderLabel}\n${draft.constraints}\n${draft.testCommand}`
    const hits = findPii(combined)
    if (hits.length && !allowRedacted) {
      setPiiWarning(`This looks like ${hits.map((hit) => hit.kind).join(', ')}. GantryVane will not save those values. Edit the brief, or generate a redacted copy.`)
      return
    }
    const safe = hits.length ? redactDraft(draft) : draft
    const blocked = handoffBlocked(safe)
    if (blocked) {
      setBrief('')
      setEnvelope('')
      setStatus(blocked)
      return
    }
    if (!safe.goal.trim()) {
      setStatus('Enter a coding goal before generating the handoff brief.')
      return
    }
    if (hits.length) {
      setDraft(safe)
      saveJson(DRAFT_KEY, safe)
    }
    setPiiWarning('')
    setBrief(buildClaudeBrief(safe))
    setEnvelope(buildClaudeEnvelope(safe))
    setStatus('Brief generated locally. Nothing was sent to Claude Code or any other external tool.')
  }

  const copy = async (text: string, label: string) => {
    if (!text) {
      setStatus(`Generate the ${label} first.`)
      return
    }
    try {
      await navigator.clipboard.writeText(text)
      setStatus(`${label} copied.`)
    } catch {
      setStatus(`Copy failed. Select the ${label} text and copy it manually.`)
    }
  }

  return (
    <section className="panel stack">
      <h2 style={{ margin: 0 }}>Claude Code Integration (Handoff & Roadmap)</h2>
      <div className="banner warn">
        <strong>Not Connected in Browser Prototype.</strong> This panel only drafts a copy-ready brief. It does not run the claude CLI, open a repository, or call an external AI.
      </div>
      <p>
        Connecting GantryVane directly to Claude Code would require running the claude CLI on a developer machine or an approved backend worker, or connecting through MCP servers with explicit human approval. That later setup would use the user&apos;s own account and licensing. This browser build does neither.
      </p>
      <p className="muted">Independent integration guide. Not affiliated with or endorsed by Anthropic.</p>

      <div className="grid grid-2">
        <label className="field">
          Goal
          <textarea value={draft.goal} onChange={(event) => update({ goal: event.target.value })} placeholder="Describe the coding task" />
        </label>
        <label className="field">
          Repo or folder label
          <input value={draft.folderLabel} onChange={(event) => update({ folderLabel: event.target.value })} placeholder="sample-app" />
        </label>
        <label className="field">
          Constraints
          <textarea value={draft.constraints} onChange={(event) => update({ constraints: event.target.value })} />
        </label>
        <label className="field">
          Test command
          <input value={draft.testCommand} onChange={(event) => update({ testCommand: event.target.value })} />
        </label>
      </div>

      {piiWarning && (
        <div className="banner danger stack">
          <span>{piiWarning}</span>
          <button className="ghost" onClick={() => generate(true)}>Generate redacted copy</button>
        </div>
      )}

      <div className="row">
        <button className="primary" onClick={() => generate()}>Generate handoff brief</button>
        <button className="ghost" onClick={() => void copy(brief, 'CLI brief')}>Copy CLI brief</button>
        <button className="ghost" onClick={() => void copy(envelope, 'JSON envelope')}>Copy JSON envelope</button>
      </div>
      {status && <p className="muted">{status}</p>}

      {brief && (
        <label className="field">
          Copy-ready CLI / prompt brief
          <textarea className="handoff-output" readOnly value={brief} />
        </label>
      )}
      {envelope && (
        <label className="field">
          Optional JSON / MCP task envelope
          <textarea className="handoff-output" readOnly value={envelope} />
        </label>
      )}

      <div className="stack">
        <strong>Approval / Safety Checklist</strong>
        {HANDOFF_CHECKLIST.map((item) => (
          <label className="check-row" key={item}>
            <input
              type="checkbox"
              checked={Boolean(checked[item])}
              onChange={(event) => {
                const next = { ...checked, [item]: event.target.checked }
                setChecked(next)
                saveJson(CHECK_KEY, next)
              }}
            />
            <span>{item}</span>
          </label>
        ))}
      </div>
    </section>
  )
}

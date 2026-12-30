import { useMemo, useState } from 'react'
import { loadJson } from '../lib/storage'
import { ClaudeHandoffPanel } from '../components/ClaudeHandoffPanel'
import {
  RELAY_AGENTS,
  advanceRelay,
  approveRelay,
  createRelaySession,
  formatEnvelope,
  loadRelayRuns,
  rejectRelay,
  runRelayUntilPause,
  saveRelayRuns,
  type AgentId,
  type RelaySession,
} from '../lib/agentRelay'
import { findPii, redactPii } from '../lib/pii'
import { recordEvent } from '../lib/aiLog'

const SAMPLE_TASK = 'Review the sample range calculator code, verify the EV simulation assumptions, and summarize the findings.'

export function AgentRelayPage() {
  const [senderId, setSenderId] = useState<AgentId>('core')
  const [receiverId, setReceiverId] = useState<AgentId>('code')
  const [task, setTask] = useState(() => {
    const prefill = loadJson<string>('fl-grok-relay-task', '')
    if (prefill) localStorage.removeItem('fl-grok-relay-task')
    return prefill ? prefill.slice(0, 2000) : SAMPLE_TASK
  })
  const [approvalGate, setApprovalGate] = useState(true)
  const [maxHops, setMaxHops] = useState(3)
  const [session, setSession] = useState<RelaySession | null>(null)
  const [runs, setRuns] = useState<RelaySession[]>(() => loadRelayRuns())
  const [status, setStatus] = useState('')
  const [piiWarning, setPiiWarning] = useState('')

  const transcript = useMemo(
    () => (session ? session.envelopes.map((item) => formatEnvelope(item)).join('\n\n') : ''),
    [session],
  )

  const persistRun = (next: RelaySession) => {
    setSession(next)
    const saved = [next, ...runs.filter((item) => item.id !== next.id)].slice(0, 12)
    setRuns(saved)
    saveRelayRuns(saved)
  }

  const start = (allowRedacted = false) => {
    const hits = findPii(task)
    if (hits.length && !allowRedacted) {
      setPiiWarning(`This looks like ${hits.map((hit) => hit.kind).join(', ')}. GantryVane will not save those values. Edit the task, or run a redacted copy.`)
      return
    }
    const safeTask = hits.length ? redactPii(task) : task
    if (hits.length) setTask(safeTask)
    const created = createRelaySession({
      task: safeTask,
      senderId,
      receiverId,
      maxHops,
      approvalGate,
    })
    if ('error' in created) {
      setStatus(created.error)
      setSession(null)
      return
    }
    setPiiWarning('')
    setStatus('Local relay started. External AI connections are not connected.')
    recordEvent('Relay', 'AI-to-AI', 'Started a local relay session.')
    persistRun(advanceRelay(created))
  }

  const copyTranscript = async () => {
    if (!transcript) {
      setStatus('Start a local relay before copying a transcript.')
      return
    }
    try {
      await navigator.clipboard.writeText(transcript)
      setStatus('Transcript copied.')
    } catch {
      setStatus('Copy failed. Select the transcript and copy it manually.')
    }
  }

  const exportTranscript = () => {
    const payload = session ?? runs
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'gantryvane-relay-transcript.json'
    link.click()
    URL.revokeObjectURL(url)
    setStatus('Exported the local relay transcript.')
  }

  const clearTranscripts = () => {
    setSession(null)
    setRuns([])
    saveRelayRuns([])
    setStatus('Cleared local relay transcripts from this browser.')
  }

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Local Simulation Only — External AI Connections Not Connected Yet.</strong> These agents are named local roles inside GantryVane. They do not call another model, MCP server, or remote agent.
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Local multi-agent relay</h2>
        <div className="grid grid-2">
          <label className="field">
            Sender agent
            <select value={senderId} onChange={(event) => setSenderId(event.target.value as AgentId)}>
              {RELAY_AGENTS.map((agent) => (
                <option key={agent.id} value={agent.id}>{agent.name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Receiver agent
            <select value={receiverId} onChange={(event) => setReceiverId(event.target.value as AgentId)}>
              {RELAY_AGENTS.map((agent) => (
                <option key={agent.id} value={agent.id}>{agent.name}</option>
              ))}
            </select>
          </label>
        </div>
        <p className="muted">{RELAY_AGENTS.find((agent) => agent.id === receiverId)?.role}</p>
        <label className="field">
          Task or prompt
          <textarea value={task} onChange={(event) => setTask(event.target.value)} />
        </label>
        <div className="row">
          <button className="chip" onClick={() => setTask(SAMPLE_TASK)}>Sample review task</button>
          <button className="chip" onClick={() => setTask('Modify the sample code and send the patch to the team.')}>Sample sensitive task</button>
          <button className="chip" onClick={() => setTask('Keep handing this review back and forth between the same agents.')}>Sample loop task</button>
        </div>
        <label className="check-row">
          <input type="checkbox" checked={approvalGate} onChange={(event) => setApprovalGate(event.target.checked)} />
          <span>Human Approval Gate — pause before sending messages, modifying code, or running external tools</span>
        </label>
        <label className="field">
          Max hop / loop guard: {maxHops}
          <input type="range" min={1} max={5} value={maxHops} onChange={(event) => setMaxHops(Number(event.target.value))} />
        </label>
        {piiWarning && (
          <div className="banner danger stack">
            <span>{piiWarning}</span>
            <button className="ghost" onClick={() => start(true)}>Run redacted copy</button>
          </div>
        )}
        <div className="row">
          <button className="primary" onClick={() => start()}>Start local relay</button>
          <button className="ghost" disabled={!session || session.status !== 'running'} onClick={() => session && persistRun(advanceRelay(session))}>Next hop</button>
          <button className="ghost" disabled={!session || session.status !== 'running'} onClick={() => session && persistRun(runRelayUntilPause(session))}>Run remaining hops</button>
          <button className="ghost" disabled={!session || session.status !== 'awaiting-approval'} onClick={() => session && persistRun(approveRelay(session))}>Approve step</button>
          <button className="ghost" disabled={!session || session.status !== 'awaiting-approval'} onClick={() => session && persistRun(rejectRelay(session))}>Reject step</button>
        </div>
        {session && <p className="muted">Status: {session.status}. Hops used: {session.hopsUsed} of {session.maxHops}.</p>}
        {status && <p className="muted">{status}</p>}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Handoff transcript</h2>
        <div className="row">
          <button className="ghost" onClick={() => void copyTranscript()}>Copy transcript</button>
          <button className="ghost" onClick={exportTranscript}>Export transcript</button>
          <button className="ghost" onClick={clearTranscripts}>Clear transcripts</button>
        </div>
        {!session && <p className="muted">No live transcript yet. Start a local relay to see JSON message envelopes.</p>}
        {session?.envelopes.map((item, index) => (
          <article className="card stack" key={`${item.timestamp}-${index}`}>
            <strong>Hop {item.hopCount} · {item.sender} → {item.receiver}</strong>
            <span className="muted">{item.intent} · {item.status}</span>
            <pre className="envelope-json">{formatEnvelope(item)}</pre>
          </article>
        ))}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Saved local transcripts</h2>
        {runs.length === 0 && <p className="muted">Completed or stopped relays are saved in this browser only.</p>}
        {runs.map((run) => (
          <article className="card" key={run.id}>
            <strong>{run.taskId}</strong>
            <p>{run.task}</p>
            <p className="muted">{run.status} · {run.envelopes.length} envelopes</p>
          </article>
        ))}
      </section>

      <ClaudeHandoffPanel />

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Protocols and backend integration roadmap</h2>
        <p>
          A production backend could connect external AIs later through REST or tool-calling APIs, MCP (Model Context Protocol), and A2A (Agent-to-Agent Protocol). None of those connections exist in this browser prototype.
        </p>
        <div className="grid grid-2">
          <article className="card">
            <strong>REST / tool-calling APIs</strong>
            <p>The server would call a provider with a server-side secret, pass only the approved task, and return a structured result. The browser would never hold the key.</p>
          </article>
          <article className="card">
            <strong>MCP</strong>
            <p>An MCP server could expose a narrow tool list. Each tool call would need an explicit allowlist, a human approval step for sensitive actions, and an audit record.</p>
          </article>
          <article className="card">
            <strong>A2A</strong>
            <p>Agent-to-agent messages would use signed envelopes with sender, receiver, task id, intent, and hop limits. A receiving agent would not gain extra permissions from the message alone.</p>
          </article>
          <article className="card">
            <strong>Shared production rules</strong>
            <p>Use least-privilege permissions, audit logging, rate and cost caps, and human-in-the-loop approval. Treat every other AI response as untrusted data until a person or a local checker reviews it.</p>
          </article>
        </div>
      </section>
    </div>
  )
}

import { blockedLocalTask } from './taskGuard'
import { loadJson, saveJson, uid } from './storage'

export type AgentId = 'core' | 'code' | 'sim' | 'security' | 'research'

export type RelayIntent =
  | 'plan'
  | 'review-code'
  | 'verify-simulation'
  | 'defensive-review'
  | 'summarize'
  | 'send-message'
  | 'modify-code'
  | 'run-external-tool'
  | 'handoff'
  | 'complete'

export type EnvelopeStatus =
  | 'delivered'
  | 'awaiting-approval'
  | 'approved'
  | 'rejected'
  | 'blocked-by-hop-guard'
  | 'blocked-by-loop-guard'
  | 'completed'

export type RelayAgent = {
  id: AgentId
  name: string
  role: string
}

export type RelayEnvelope = {
  sender: string
  receiver: string
  taskId: string
  intent: RelayIntent
  payload: {
    task: string
    note: string
    localOnly: true
    externalConnection: false
  }
  timestamp: string
  hopCount: number
  status: EnvelopeStatus
}

export type PlannedHop = {
  from: AgentId
  to: AgentId
  intent: RelayIntent
}

export type RelaySession = {
  id: string
  taskId: string
  task: string
  senderId: AgentId
  receiverId: AgentId
  maxHops: number
  approvalGate: boolean
  queue: PlannedHop[]
  envelopes: RelayEnvelope[]
  visited: AgentId[]
  hopsUsed: number
  status: 'running' | 'awaiting-approval' | 'completed' | 'stopped'
  pending: PlannedHop | null
  createdAt: number
}

export const RELAY_AGENTS: RelayAgent[] = [
  { id: 'core', name: 'GantryVane Core', role: 'Plans the local handoff and returns the final studio note.' },
  { id: 'code', name: 'Code & Language Specialist', role: 'Reviews code structure, language notes, and test ideas.' },
  { id: 'sim', name: 'Simulation Verifier', role: 'Checks simulation assumptions against the studio sandboxes.' },
  { id: 'security', name: 'Defensive Security Reviewer', role: 'Looks for defensive hygiene issues only.' },
  { id: 'research', name: 'Research Summarizer', role: 'Condenses the local notes into a short summary.' },
]

const RUNS_KEY = 'fl-relay-runs'
const SENSITIVE: RelayIntent[] = ['send-message', 'modify-code', 'run-external-tool']

export function agentName(id: AgentId): string {
  return RELAY_AGENTS.find((agent) => agent.id === id)?.name ?? id
}

export function isSensitiveIntent(intent: RelayIntent): boolean {
  return SENSITIVE.includes(intent)
}

function hasAny(text: string, words: string[]): boolean {
  return words.some((word) => text.includes(word))
}

export function sensitiveIntentFor(task: string): RelayIntent | null {
  const text = task.toLowerCase()
  if (hasAny(text, ['send message', 'send the', 'email', 'invite', 'notify the team', 'post the'])) return 'send-message'
  if (hasAny(text, ['modify code', 'edit the code', 'patch', 'rewrite', 'change the code', 'commit'])) return 'modify-code'
  if (hasAny(text, ['external tool', 'call api', 'fetch ', 'deploy', 'run the tool', 'run external'])) return 'run-external-tool'
  return null
}

function intentFor(agent: AgentId, task: string): RelayIntent {
  const sensitive = sensitiveIntentFor(task)
  if (sensitive && (agent === 'code' || agent === 'core')) return sensitive
  if (agent === 'code') return 'review-code'
  if (agent === 'sim') return 'verify-simulation'
  if (agent === 'security') return 'defensive-review'
  if (agent === 'research') return 'summarize'
  return 'plan'
}

function specialistsFor(task: string, receiver: AgentId): AgentId[] {
  const text = task.toLowerCase()
  const found: AgentId[] = []
  if (hasAny(text, ['code', 'function', 'typescript', 'javascript', 'python', 'test'])) found.push('code')
  if (hasAny(text, ['simulat', 'rover', 'hover', 'range', 'telemetry'])) found.push('sim')
  if (hasAny(text, ['security', 'secret', 'xss', 'mfa', 'phishing', 'defensive'])) found.push('security')
  if (hasAny(text, ['summar', 'research', 'findings', 'notes'])) found.push('research')
  return found.filter((id) => id !== receiver)
}

export function planRoute(senderId: AgentId, receiverId: AgentId, task: string): PlannedHop[] {
  const hops: PlannedHop[] = [{ from: senderId, to: receiverId, intent: intentFor(receiverId, task) }]
  let previous = receiverId
  for (const specialist of specialistsFor(task, receiverId)) {
    hops.push({ from: previous, to: specialist, intent: intentFor(specialist, task) })
    previous = specialist
  }
  if (previous !== senderId) {
    hops.push({ from: previous, to: senderId, intent: 'complete' })
  }
  if (hasAny(task.toLowerCase(), ['loop', 'back and forth', 'keep handing'])) {
    hops.push({ from: senderId, to: receiverId, intent: 'handoff' })
  }
  return hops
}

function noteFor(hop: PlannedHop, task: string): string {
  const receiver = agentName(hop.to)
  if (hop.intent === 'complete') {
    return `${receiver} closed the local relay. This note was produced by built-in studio logic, not by an external AI.`
  }
  if (hop.intent === 'send-message') {
    return `${receiver} prepared a local draft only. No message was sent.`
  }
  if (hop.intent === 'modify-code') {
    return `${receiver} described a code change for human review. No file was modified.`
  }
  if (hop.intent === 'run-external-tool') {
    return `${receiver} recorded the requested tool step. No external tool was run.`
  }
  if (hop.intent === 'review-code') {
    return `${receiver} reviewed the task locally: check inputs, name the expected test, and keep secrets out of the snippet.`
  }
  if (hop.intent === 'verify-simulation') {
    return `${receiver} checked the simulation request against the studio sandboxes. Results stay educational estimates.`
  }
  if (hop.intent === 'defensive-review') {
    return `${receiver} applied a defensive checklist only: secrets, injection hygiene, and least privilege. No attack steps were produced.`
  }
  if (hop.intent === 'summarize') {
    return `${receiver} summarized the local handoff for: ${task.slice(0, 180)}`
  }
  if (hop.intent === 'handoff') {
    return `${receiver} received another local handoff of the same task.`
  }
  return `${receiver} planned the local handoff. External AI connections are not connected.`
}

function envelope(session: RelaySession, hop: PlannedHop, hopCount: number, status: EnvelopeStatus, note: string): RelayEnvelope {
  return {
    sender: agentName(hop.from),
    receiver: agentName(hop.to),
    taskId: session.taskId,
    intent: hop.intent,
    payload: {
      task: session.task,
      note,
      localOnly: true,
      externalConnection: false,
    },
    timestamp: new Date().toISOString(),
    hopCount,
    status,
  }
}

export function createRelaySession(input: {
  task: string
  senderId: AgentId
  receiverId: AgentId
  maxHops: number
  approvalGate: boolean
}): RelaySession | { error: string } {
  const task = input.task.trim()
  if (!task) return { error: 'Enter a task for the local relay.' }
  const blocked = blockedLocalTask(task)
  if (blocked) return { error: blocked }
  const maxHops = Math.min(5, Math.max(1, Math.round(input.maxHops)))
  return {
    id: uid('relay'),
    taskId: uid('task'),
    task,
    senderId: input.senderId,
    receiverId: input.receiverId,
    maxHops,
    approvalGate: input.approvalGate,
    queue: planRoute(input.senderId, input.receiverId, task),
    envelopes: [],
    visited: [],
    hopsUsed: 0,
    status: 'running',
    pending: null,
    createdAt: Date.now(),
  }
}

export function advanceRelay(session: RelaySession): RelaySession {
  if (session.status !== 'running') return session
  const hop = session.queue[0]
  if (!hop) {
    return {
      ...session,
      status: 'completed',
      pending: null,
    }
  }

  const nextHopCount = session.hopsUsed + 1
  if (nextHopCount > session.maxHops) {
    return {
      ...session,
      queue: [],
      status: 'stopped',
      pending: null,
      envelopes: [
        ...session.envelopes,
        envelope(session, hop, nextHopCount, 'blocked-by-hop-guard', `Hop guard stopped the relay at ${session.maxHops} hop${session.maxHops === 1 ? '' : 's'}.`),
      ],
    }
  }

  if (session.visited.includes(hop.to) && hop.intent !== 'complete') {
    return {
      ...session,
      queue: [],
      status: 'stopped',
      pending: null,
      envelopes: [
        ...session.envelopes,
        envelope(session, hop, nextHopCount, 'blocked-by-loop-guard', 'Loop guard stopped a repeat handoff to an agent already in this relay.'),
      ],
    }
  }

  if (session.approvalGate && isSensitiveIntent(hop.intent)) {
    return {
      ...session,
      status: 'awaiting-approval',
      pending: hop,
      envelopes: [
        ...session.envelopes,
        envelope(session, hop, nextHopCount, 'awaiting-approval', 'Human approval is required before this sensitive local intent continues. Nothing was sent, modified, or run.'),
      ],
    }
  }

  const done = session.queue.length === 1
  return {
    ...session,
    queue: session.queue.slice(1),
    visited: session.visited.includes(hop.to) ? session.visited : [...session.visited, hop.to],
    hopsUsed: nextHopCount,
    status: done ? 'completed' : 'running',
    pending: null,
    envelopes: [
      ...session.envelopes,
      envelope(
        session,
        hop,
        nextHopCount,
        done ? 'completed' : 'delivered',
        noteFor(hop, session.task),
      ),
    ],
  }
}

export function approveRelay(session: RelaySession): RelaySession {
  if (session.status !== 'awaiting-approval' || !session.pending) return session
  const hop = session.pending
  const hopCount = session.hopsUsed + 1
  const approved: RelaySession = {
    ...session,
    queue: session.queue.slice(1),
    visited: session.visited.includes(hop.to) ? session.visited : [...session.visited, hop.to],
    hopsUsed: hopCount,
    status: session.queue.length <= 1 ? 'completed' : 'running',
    pending: null,
    envelopes: [
      ...session.envelopes,
      envelope(session, hop, hopCount, 'approved', 'A person approved this local step. The prototype still did not send, modify, or run anything outside the browser.'),
      envelope(session, hop, hopCount, session.queue.length <= 1 ? 'completed' : 'delivered', noteFor(hop, session.task)),
    ],
  }
  return approved
}

export function rejectRelay(session: RelaySession): RelaySession {
  if (session.status !== 'awaiting-approval' || !session.pending) return session
  const hop = session.pending
  return {
    ...session,
    queue: [],
    status: 'stopped',
    pending: null,
    envelopes: [
      ...session.envelopes,
      envelope(session, hop, session.hopsUsed + 1, 'rejected', 'A person rejected this sensitive local intent. The relay stopped.'),
    ],
  }
}

export function runRelayUntilPause(session: RelaySession): RelaySession {
  let current = session
  let guard = 0
  while (current.status === 'running' && guard < 12) {
    current = advanceRelay(current)
    guard += 1
  }
  return current
}

export function loadRelayRuns(): RelaySession[] {
  return loadJson<RelaySession[]>(RUNS_KEY, [])
}

export function saveRelayRuns(runs: RelaySession[]): void {
  saveJson(RUNS_KEY, runs.slice(0, 12))
}

export function formatEnvelope(envelopeItem: RelayEnvelope): string {
  return JSON.stringify(envelopeItem, null, 2)
}

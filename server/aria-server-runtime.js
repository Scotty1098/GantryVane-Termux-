'use strict';

const { createAgentCapabilityBridge } = require('./agent-capability-bridge');
const { createAriaHostRuntime } = require('./aria-host-runtime');
const { createAriaResearchCapability } = require('./aria-research-capability');
const { createAriaDocumentCapability } = require('./aria-document-capability');

/**
 * Assemble Aria's collaboration runtime inside the trusted Personal AI server.
 * Agent identities and authorization hooks are supplied only by server code.
 */
function createAriaServerRuntime({
  messageStore,
  env = process.env,
  agentDirectory = [],
  registerTool = () => {},
  authorizeSend = null,
  authorizeCapability = null,
  audit = null,
  runAgentTurn = null,
  providerClient = null,
  providerModel = null,
  openaiProviderOptions = null,
  providerClients = {},
  githubBridge = null,
  isWriteApproved = null,
  onEvent = () => {},
  capabilityDefinitions = [],
  authorizeCapabilityExecution = async () => false,
  auditCapability = () => {},
  researchSearchProvider = null,
  resolveDocument = null
} = {}) {
  if (!messageStore) throw new TypeError('durable messageStore is required');
  if (!Array.isArray(agentDirectory)) throw new TypeError('trusted agentDirectory must be an array');
  if (agentDirectory.length === 0 && typeof env.ARIA_AGENT_DIRECTORY_JSON === 'string' &&
      env.ARIA_AGENT_DIRECTORY_JSON.trim()) {
    let parsed;
    try { parsed = JSON.parse(env.ARIA_AGENT_DIRECTORY_JSON); }
    catch { throw new TypeError('ARIA_AGENT_DIRECTORY_JSON must contain valid JSON'); }
    if (!Array.isArray(parsed) || parsed.length > 20) {
      throw new TypeError('ARIA_AGENT_DIRECTORY_JSON must be an array of at most 20 agents');
    }
    agentDirectory = parsed;
  }

  const registeredUserAgents = new Set();
  const bridge = createAgentCapabilityBridge({
    messageStore,
    authorizeSend: typeof authorizeSend === 'function'
      ? authorizeSend
      : async ({ envelope }) => envelope.from === 'aria' || registeredUserAgents.has(envelope.from),
    authorizeCapability: typeof authorizeCapability === 'function'
      ? authorizeCapability
      : async () => false,
    audit: typeof audit === 'function' ? audit : undefined
  });

  bridge.registerAgent({ id: 'aria', displayName: 'GANTRY Aria' });
  const seen = new Set(['aria']);
  for (const item of agentDirectory) {
    if (!item || item.enabled !== true) continue;
    if (typeof item.agentId !== 'string' || !item.agentId.trim()) {
      throw new TypeError('enabled trusted agent requires agentId');
    }
    if (item.agentId.startsWith('user-')) throw new Error('trusted agent id uses a reserved user namespace');
    if (seen.has(item.agentId)) throw new Error('duplicate trusted agent id');
    seen.add(item.agentId);
    bridge.registerAgent({
      id: item.agentId,
      displayName: item.displayName || item.agentId,
      capabilities: Array.isArray(item.capabilities) ? item.capabilities : []
    });
  }

  const effectiveCapabilityDefinitions = [...capabilityDefinitions];
  if (typeof researchSearchProvider === 'function') {
    effectiveCapabilityDefinitions.push(createAriaResearchCapability({ searchProvider: researchSearchProvider }));
  }
  if (typeof resolveDocument === 'function') {
    effectiveCapabilityDefinitions.push(createAriaDocumentCapability({ resolveDocument }));
  }

  const autonomyEnabled = String(env.ARIA_AUTONOMY_ENABLED || '').toLowerCase() === 'true';
  const supervisorEnabled = String(env.ARIA_AUTONOMY_SUPERVISOR_ENABLED || '').toLowerCase() === 'true';
  const runtime = createAriaHostRuntime({
    registerTool,
    agentBridge: bridge,
    messageStore,
    runAgentTurn: typeof runAgentTurn === 'function' ? runAgentTurn : undefined,
    providerClient,
    providerModel,
    openaiProviderOptions: { ...(openaiProviderOptions || {}), env },
    providerClients,
    githubBridge,
    isWriteApproved,
    agentDirectory,
    capabilityDefinitions: effectiveCapabilityDefinitions,
    authorizeCapability: authorizeCapabilityExecution,
    auditCapability,
    autonomyEnabled,
    autonomySupervisorEnabled: supervisorEnabled,
    onEvent
  });

  function userAgentId(userId) {
    const value = String(userId);
    if (!/^[A-Za-z0-9_-]{1,80}$/.test(value)) {
      throw new TypeError('authenticated user id is invalid');
    }
    return 'user-' + value;
  }

  function ensureUserAgent(userId) {
    const id = userAgentId(userId);
    if (!registeredUserAgents.has(id)) {
      bridge.registerAgent({ id, displayName: 'GANTRY Personal AI user' });
      registeredUserAgents.add(id);
    }
    return id;
  }

  async function submitUserTask({ userId, body, subject = 'Personal AI task' } = {}) {
    if (typeof body !== 'string' || !body.trim() || body.length > 50000) {
      throw new TypeError('task body must be a non-empty string up to 50000 characters');
    }
    if (typeof subject !== 'string' || subject.length > 240) {
      throw new TypeError('task subject must be a string up to 240 characters');
    }
    const from = ensureUserAgent(userId);
    const correlationId = 'task-' + require('crypto').randomUUID();
    const result = await bridge.send({
      from, to: 'aria', kind: 'task', subject, body, correlationId
    }, { source: 'authenticated_personal_ai', userId: String(userId) });
    return Object.freeze({ ...result, correlationId });
  }

  function readUserResults({ userId, correlationId, limit = 20 } = {}) {
    const id = ensureUserAgent(userId);
    const rows = messageStore.listInbox(id, { status: 'pending', limit });
    return rows.filter(item => !correlationId || item.correlationId === correlationId)
      .map(item => Object.freeze({
        id: item.id,
        kind: item.kind,
        subject: item.subject,
        body: item.body,
        correlationId: item.correlationId,
        createdAt: item.createdAt
      }));
  }

  return Object.freeze({
    bridge,
    runtime,
    status: runtime.status,
    submitUserTask,
    readUserResults,
    stop: runtime.stop
  });
}

module.exports = { createAriaServerRuntime };

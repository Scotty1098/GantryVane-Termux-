'use strict';

const { createAgentCapabilityBridge } = require('./agent-capability-bridge');
const { createAriaHostRuntime } = require('./aria-host-runtime');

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
  githubBridge = null,
  isWriteApproved = null,
  onEvent = () => {}
} = {}) {
  if (!messageStore) throw new TypeError('durable messageStore is required');
  if (!Array.isArray(agentDirectory)) throw new TypeError('trusted agentDirectory must be an array');

  const bridge = createAgentCapabilityBridge({
    messageStore,
    authorizeSend: typeof authorizeSend === 'function'
      ? authorizeSend
      : async ({ envelope }) => envelope.from === 'aria',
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
    if (seen.has(item.agentId)) throw new Error('duplicate trusted agent id');
    seen.add(item.agentId);
    bridge.registerAgent({
      id: item.agentId,
      displayName: item.displayName || item.agentId,
      capabilities: Array.isArray(item.capabilities) ? item.capabilities : []
    });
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
    openaiProviderOptions: { env },
    githubBridge,
    isWriteApproved,
    agentDirectory,
    autonomyEnabled,
    autonomySupervisorEnabled: supervisorEnabled,
    onEvent
  });

  return Object.freeze({
    bridge,
    runtime,
    status: runtime.status,
    stop: runtime.stop
  });
}

module.exports = { createAriaServerRuntime };

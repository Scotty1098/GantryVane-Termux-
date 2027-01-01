'use strict';

/**
 * Composition root for a trusted Aria host runtime.
 *
 * This module is an integration seam, not a provider/model implementation.
 * The real host must inject its tool registrar, permission-scoped agent
 * bridge, durable message store, model runner, and (optionally) trusted
 * GitHub bridge. No credentials are passed to agent tool handlers.
 */

const { registerAgentCommunicationTools } = require('./agent-capability-runtime-registration');
const { registerAriaGitHubTools } = require('./aria-github-runtime-registration');
const { createAriaAutonomyWorker } = require('./aria-autonomy-worker');

function createAriaHostRuntime({
  registerTool,
  agentBridge,
  messageStore,
  runAgentTurn,
  githubBridge = null,
  isWriteApproved = null,
  agentId = 'aria',
  autonomyEnabled = false,
  intervalMs = 5000,
  batchSize = 3,
  onEvent = () => {}
} = {}) {
  if (typeof registerTool !== 'function') {
    throw new TypeError('host registerTool function is required');
  }
  if (!agentBridge) throw new TypeError('permission-scoped agent bridge is required');
  if (!messageStore) throw new TypeError('durable agent message store is required');

  const communication = registerAgentCommunicationTools({
    registerTool,
    bridge: agentBridge,
    agentId
  });

  let github = Object.freeze({ registered: Object.freeze([]), status: 'trusted_executor_unavailable' });
  if (githubBridge) {
    github = registerAriaGitHubTools({
      registerTool,
      bridge: githubBridge,
      isWriteApproved
    });
    github = Object.freeze({ ...github, status: 'registered' });
  }

  let worker = null;
  let autonomy = Object.freeze({
    running: false,
    status: typeof runAgentTurn === 'function'
      ? (autonomyEnabled ? 'not_started' : 'disabled_by_configuration')
      : 'model_runner_unavailable'
  });

  if (typeof runAgentTurn === 'function') {
    worker = createAriaAutonomyWorker({
      store: messageStore,
      runAgentTurn,
      enabled: autonomyEnabled,
      intervalMs,
      batchSize,
      onEvent
    });
    if (autonomyEnabled) autonomy = worker.start();
  }

  function status() {
    return Object.freeze({
      agentId,
      communication: Object.freeze({
        status: 'registered',
        tools: communication.registered
      }),
      github: Object.freeze({
        status: github.status,
        tools: github.registered
      }),
      autonomy: worker ? worker.status() : autonomy
    });
  }

  function stop() {
    if (worker) return worker.stop();
    return autonomy;
  }

  return Object.freeze({ status, stop });
}

module.exports = { createAriaHostRuntime };

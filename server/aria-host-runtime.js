'use strict';

/**
 * Composition root for a trusted Aria host runtime.
 * Provider clients and GitHub authorization remain in the trusted host.
 * Background execution is opt-in and never starts without an injected runner.
 */

const { registerAgentCommunicationTools } = require('./agent-capability-runtime-registration');
const { registerAriaGitHubTools } = require('./aria-github-runtime-registration');
const { createAriaAutonomyWorker } = require('./aria-autonomy-worker');
const { createAriaCloudSupervisor } = require('./aria-cloud-supervisor');
const { createCompatibleAgentRunner } = require('./compatible-agent-runner');
const { resolveAriaProviderStatuses } = require('./aria-provider-registry');
const { createAriaTaskDispatcher } = require('./aria-task-dispatcher');
const { createAriaMultiAgentCoordinator } = require('./aria-multi-agent-coordinator');
const { createAriaChangeReviewGate } = require('./aria-change-review-gate');
const { createAriaProposalCheckRunner } = require('./aria-proposal-check-runner');
const { createAriaOpenAIProvider } = require('./aria-openai-provider');

function createAriaHostRuntime({
  registerTool,
  agentBridge,
  messageStore,
  runAgentTurn,
  providerClient = null,
  providerModel = null,
  openaiProviderOptions = null,
  systemPrompt,
  maxToolRounds = 6,
  githubBridge = null,
  isWriteApproved = null,
  agentId = 'aria',
  autonomyEnabled = false,
  intervalMs = 5000,
  batchSize = 3,
  autonomySupervisorEnabled = false,
  supervisorHealthCheckIntervalMs = 15000,
  supervisorUnhealthyAfterMs = 90000,
  supervisorRestartDelayMs = 5000,
  onEvent = () => {},
  providerStatuses = null,
  agentDirectory = [],
  compareAgentResults = null,
  executeApprovedChange = null,
  runChangeChecks = null,
  sandboxProposalExecutor = null,
  proposalCheckTimeoutMs = 120000,
  auditChangeReview = () => {}
} = {}) {
  if (typeof registerTool !== 'function') {
    throw new TypeError('host registerTool function is required');
  }
  if (!agentBridge) throw new TypeError('permission-scoped agent bridge is required');
  if (!messageStore) throw new TypeError('durable agent message store is required');

  const registeredTools = [];
  const hostRegisterTool = definition => {
    registeredTools.push(definition);
    registerTool(definition);
  };

  const communication = registerAgentCommunicationTools({
    registerTool: hostRegisterTool,
    bridge: agentBridge,
    agentId
  });

  let github = Object.freeze({
    registered: Object.freeze([]),
    status: 'trusted_executor_unavailable'
  });
  if (githubBridge) {
    github = registerAriaGitHubTools({
      registerTool: hostRegisterTool,
      bridge: githubBridge,
      isWriteApproved
    });
    github = Object.freeze({ ...github, status: 'registered' });
  }

  const resolvedProviderStatuses = providerStatuses || resolveAriaProviderStatuses({
    env: openaiProviderOptions && openaiProviderOptions.env ? openaiProviderOptions.env : process.env
  });
  const taskDispatcher = createAriaTaskDispatcher({
    bridge: agentBridge,
    messageStore,
    agentDirectory,
    providerStatuses: resolvedProviderStatuses
  });

  if (runChangeChecks !== null && sandboxProposalExecutor !== null) {
    throw new TypeError('provide either runChangeChecks or sandboxProposalExecutor, not both');
  }
  const proposalCheckRunner = sandboxProposalExecutor
    ? createAriaProposalCheckRunner({ executeInSandbox: sandboxProposalExecutor, timeoutMs: proposalCheckTimeoutMs })
    : runChangeChecks;

  const changeReviewGate = createAriaChangeReviewGate({
    executeApprovedChange,
    runProposalChecks: proposalCheckRunner,
    audit: auditChangeReview,
    authorizedAgentIds: agentDirectory.filter(item => item && item.enabled === true).map(item => item.agentId)
  });

  const multiAgentCoordinator = createAriaMultiAgentCoordinator({
    dispatcher: taskDispatcher,
    compareResults: compareAgentResults
  });

  const openaiProvider = !providerClient && typeof runAgentTurn !== 'function'
    ? createAriaOpenAIProvider(openaiProviderOptions || {})
    : null;
  const effectiveProviderClient = providerClient || (openaiProvider && openaiProvider.status === 'configured'
    ? openaiProvider.client : null);
  const effectiveProviderModel = providerModel || (openaiProvider ? openaiProvider.model : null);

  let effectiveRunner = typeof runAgentTurn === 'function' ? runAgentTurn : null;
  let runnerSource = effectiveRunner ? 'injected_host_runner' : 'unavailable';
  if (!effectiveRunner && effectiveProviderClient) {
    effectiveRunner = createCompatibleAgentRunner({
      client: effectiveProviderClient,
      model: effectiveProviderModel,
      getRegisteredTools: () => registeredTools,
      ...(systemPrompt ? { systemPrompt } : {}),
      maxToolRounds
    });
    runnerSource = openaiProvider ? 'host_openai_api' : 'injected_openai_compatible_provider';
  }

  let worker = null;
  let supervisor = null;
  let autonomy = Object.freeze({
    running: false,
    status: effectiveRunner
      ? (autonomyEnabled ? 'not_started' : 'disabled_by_configuration')
      : 'model_runner_unavailable',
    runnerSource
  });

  if (effectiveRunner) {
    const createWorker = () => {
      worker = createAriaAutonomyWorker({
        store: messageStore,
        runAgentTurn: effectiveRunner,
        enabled: autonomyEnabled,
        intervalMs,
        batchSize,
        onEvent
      });
      return worker;
    };
    if (autonomySupervisorEnabled && autonomyEnabled) {
      supervisor = createAriaCloudSupervisor({
        createWorker,
        enabled: true,
        healthCheckIntervalMs: supervisorHealthCheckIntervalMs,
        unhealthyAfterMs: supervisorUnhealthyAfterMs,
        restartDelayMs: supervisorRestartDelayMs,
        onEvent
      });
      supervisor.start();
    } else {
      worker = createWorker();
      if (autonomyEnabled) autonomy = Object.freeze({
        ...worker.start(),
        runnerSource
      });
    }
  }

  function status() {
    return Object.freeze({
      agentId,
      providers: Object.freeze(resolvedProviderStatuses.map(item => Object.freeze({ ...item }))),
      openaiRuntime: Object.freeze({
        status: openaiProvider ? openaiProvider.status : (providerClient ? 'injected_provider' : 'not_selected'),
        model: effectiveProviderModel || null
      }),
      agentRoutes: taskDispatcher.listRoutes(),
      communication: Object.freeze({
        status: 'registered',
        tools: communication.registered
      }),
      proposalChecks: Object.freeze({
        status: proposalCheckRunner ? 'trusted_sandbox_executor_configured' : 'unavailable'
      }),
      github: Object.freeze({
        status: github.status,
        tools: github.registered
      }),
      autonomy: supervisor
        ? Object.freeze({ ...supervisor.status(), runnerSource })
        : worker
          ? Object.freeze({ ...worker.status(), runnerSource })
          : autonomy
    });
  }

  function stop() {
    if (supervisor) return supervisor.stop();
    if (worker) return worker.stop();
    return autonomy;
  }

  return Object.freeze({
    status,
    stop,
    dispatchTask: taskDispatcher.dispatch,
    collectTaskResults: taskDispatcher.collectResults,
    dispatchMultiAgentTask: multiAgentCoordinator.dispatchRound,
    collectMultiAgentResults: multiAgentCoordinator.collectRound,
    proposeChange: changeReviewGate.propose,
    stageAgentPatch: changeReviewGate.stageAgentPatch,
    recordChangeReview: changeReviewGate.recordReview,
    detectChangeConflicts: changeReviewGate.detectConflicts,
    compareChangeProposals: changeReviewGate.compareProposals,
    runChangeChecks: changeReviewGate.runChecks,
    prepareChangeApproval: changeReviewGate.prepareApproval,
    approveAndApplyChange: changeReviewGate.approveAndApply,
    rejectChange: changeReviewGate.reject,
    getChangeProposal: changeReviewGate.get,
    listAgentRoutes: taskDispatcher.listRoutes
  });
}

module.exports = { createAriaHostRuntime };

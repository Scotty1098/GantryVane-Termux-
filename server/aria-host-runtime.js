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
const { createAriaProviderClients } = require('./aria-provider-clients');
const { createAriaCapabilityRegistry } = require('./aria-capability-registry');
const { normalizePlan, summarizePlan } = require('./aria-task-planner');

function createAriaHostRuntime({
  registerTool,
  agentBridge,
  messageStore,
  runAgentTurn,
  providerClient = null,
  providerModel = null,
  openaiProviderOptions = null,
  providerClients = {},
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
  auditChangeReview = () => {},
  capabilityDefinitions = [],
  authorizeCapability = async () => false,
  auditCapability = () => {}
} = {}) {
  if (typeof registerTool !== 'function') {
    throw new TypeError('host registerTool function is required');
  }
  if (!agentBridge) throw new TypeError('permission-scoped agent bridge is required');
  if (!messageStore) throw new TypeError('durable agent message store is required');

  const capabilityRegistry = createAriaCapabilityRegistry({
    definitions: capabilityDefinitions,
    authorize: authorizeCapability,
    audit: auditCapability
  });

  const registeredTools = [];
  const hostRegisterTool = definition => {
    registeredTools.push(definition);
    registerTool(definition);
  };

  for (const capability of capabilityRegistry.list()) {
    const toolName = 'aria_capability_' + capability.id.replace(/[^a-z0-9_]/g, '_');
    hostRegisterTool({
      name: toolName,
      description: capability.label + (capability.description ? ': ' + capability.description : ''),
      inputSchema: capability.inputSchema,
      handler: async (input, context = {}) => capabilityRegistry.invoke(capability.id, input, {
        userId: context.userId || null,
        agentId: context.agentId || agentId,
        taskId: context.taskId || null
      })
    });
  }

  hostRegisterTool({
    name: 'aria_plan_task',
    description: 'Validate and structure a multi-step task plan with dependencies and approval requirements.',
    inputSchema: {
      type: 'object',
      properties: {
        goal: { type: 'string', minLength: 1, maxLength: 2000 },
        steps: {
          type: 'array',
          minItems: 1,
          maxItems: 24,
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              description: { type: 'string' },
              dependsOn: { type: 'array', items: { type: 'string' } },
              risk: { type: 'string', enum: ['low', 'moderate', 'high'] },
              requiresApproval: { type: 'boolean' }
            },
            required: ['id', 'title', 'description'],
            additionalProperties: false
          }
        }
      },
      required: ['goal', 'steps'],
      additionalProperties: false
    },
    handler: async input => {
      const plan = normalizePlan(input);
      return { plan, summary: summarizePlan(plan) };
    }
  });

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

  const hostEnv = openaiProviderOptions && openaiProviderOptions.env ? openaiProviderOptions.env : process.env;
  const openaiProvider = !providerClient && typeof runAgentTurn !== 'function'
    ? createAriaOpenAIProvider(openaiProviderOptions || {})
    : null;
  const effectiveOpenAIClient = providerClient || (openaiProvider && openaiProvider.status === 'configured'
    ? openaiProvider.client : null);
  const providerClientSet = createAriaProviderClients({
    env: hostEnv,
    injectedClients: { ...providerClients, ...(effectiveOpenAIClient ? { openai: effectiveOpenAIClient } : {}) }
  });
  const resolvedProviderStatuses = providerStatuses
    ? providerStatuses.map(item => Object.freeze({ ...item }))
    : resolveAriaProviderStatuses({ env: hostEnv }).map(item => {
        const state = providerClientSet.statuses[item.id];
        return state === 'configured' || state === 'injected'
          ? Object.freeze({ ...item, status: 'configured', credentialPresent: true })
          : Object.freeze({ ...item, status: state === 'disabled' ? 'disabled' : 'unavailable', credentialPresent: false });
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

  const primaryProviderId = typeof hostEnv.ARIA_PRIMARY_PROVIDER === 'string' &&
    hostEnv.ARIA_PRIMARY_PROVIDER.trim()
    ? hostEnv.ARIA_PRIMARY_PROVIDER.trim().toLowerCase()
    : 'openai';
  const effectiveProviderClient = providerClient || (
    primaryProviderId === 'openai'
      ? (effectiveOpenAIClient || providerClientSet.clients.openai || null)
      : (providerClientSet.clients[primaryProviderId] || null)
  );
  const effectiveProviderModel = providerModel ||
    (primaryProviderId === 'openai' && openaiProvider
      ? openaiProvider.model
      : providerClientSet.models[primaryProviderId] || null);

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
    runnerSource = primaryProviderId === 'openai' &&
      openaiProvider && openaiProvider.status === 'configured' &&
      effectiveProviderClient === openaiProvider.client
      ? 'host_openai_api'
      : (providerClient ? 'injected_openai_compatible_provider' : 'host_' + primaryProviderId + '_compatible_api');
  }

  let worker = null;
  let supervisor = null;
  const specialistWorkers = new Map();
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

  for (const route of agentDirectory.filter(item => item && item.enabled === true)) {
    const specialistClient = providerClientSet.clients[route.providerId];
    if (!specialistClient) continue;
    let specialistRunner;
    if (specialistClient.chat && specialistClient.chat.completions &&
        typeof specialistClient.chat.completions.create === 'function') {
      specialistRunner = createCompatibleAgentRunner({
        client: specialistClient,
        model: route.model || providerClientSet.models[route.providerId],
        getRegisteredTools: () => [],
        systemPrompt: 'You are a GANTRY specialist agent. Complete only the assigned task. Do not claim external actions or repository changes were performed. Return a concise, evidence-based result.'
      });
    } else if (typeof specialistClient.run === 'function') {
      specialistRunner = async task => specialistClient.run(task, Object.freeze({ agentId: route.agentId, providerId: route.providerId }));
    }
    if (!specialistRunner) continue;
    const specialistWorker = createAriaAutonomyWorker({
      store: messageStore,
      agentId: route.agentId,
      runAgentTurn: specialistRunner,
      enabled: autonomyEnabled,
      intervalMs,
      batchSize,
      onEvent
    });
    specialistWorkers.set(route.agentId, specialistWorker);
    if (autonomyEnabled) specialistWorker.start();
  }
  function status() {
    return Object.freeze({
      agentId,
      providers: Object.freeze(resolvedProviderStatuses.map(item => Object.freeze({ ...item }))),
      specialistWorkers: Object.freeze([...specialistWorkers.entries()].map(([id, item]) => Object.freeze({ agentId: id, ...item.status() }))),
      primaryProvider: Object.freeze({
        id: primaryProviderId,
        status: effectiveProviderClient ? 'configured' : (providerClientSet.statuses[primaryProviderId] || 'unavailable'),
        model: effectiveProviderModel || null
      }),
      openaiRuntime: Object.freeze({
        status: providerClient ? 'injected_provider' : (openaiProvider && openaiProvider.status === 'configured'
          ? 'configured' : (providerClientSet.statuses.openai || (openaiProvider ? openaiProvider.status : 'not_selected'))),
        model: providerClientSet.models.openai || (openaiProvider ? openaiProvider.model : null)
      }),
      agentRoutes: taskDispatcher.listRoutes(),
      communication: Object.freeze({
        status: 'registered',
        tools: communication.registered
      }),
      capabilities: capabilityRegistry.list(),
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
    for (const specialistWorker of specialistWorkers.values()) specialistWorker.stop();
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
    listAgentRoutes: taskDispatcher.listRoutes,
    listCapabilities: capabilityRegistry.list,
    invokeCapability: capabilityRegistry.invoke
  });
}

module.exports = { createAriaHostRuntime };

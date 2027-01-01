'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAriaHostRuntime } = require('../server/aria-host-runtime');

function agentBridgeStub() {
  return {
    send: async () => ({ ok: true }),
    readInbox: () => [],
    describe: () => [],
    invoke: async () => ({ ok: true }),
    claimMessage: () => null,
    completeMessage: () => null
  };
}

function githubBridgeStub() {
  return {
    readFile: async () => ({ content: 'ok' }),
    listBranches: async () => [],
    listPullRequests: async () => [],
    createDevelopmentBranch: async () => ({}),
    writeFileToDevelopmentBranch: async () => ({}),
    createDraftPullRequest: async () => ({ draft: true })
  };
}

function storeStub() {
  return {
    listInbox: () => [],
    claim: () => null,
    complete: () => null
  };
}

test('composes communication and GitHub tools in the injected host runtime', () => {
  const registrations = [];
  const runtime = createAriaHostRuntime({
    registerTool: definition => registrations.push(definition),
    agentBridge: agentBridgeStub(),
    messageStore: storeStub(),
    githubBridge: githubBridgeStub(),
    isWriteApproved: async () => false
  });

  assert.equal(registrations.length, 13);
  const status = runtime.status();
  assert.equal(status.communication.status, 'registered');
  assert.equal(status.communication.tools.length, 6);
  assert.equal(status.github.status, 'registered');
  assert.equal(status.github.tools.length, 6);
  assert.equal(status.autonomy.status, 'model_runner_unavailable');
  assert.ok(Array.isArray(status.providers));
  assert.equal(status.providers.some(item => Object.hasOwn(item, 'apiKey')), false);
});

test('reports injected provider readiness without exposing credentials', () => {
  const runtime = createAriaHostRuntime({
    registerTool() {},
    agentBridge: agentBridgeStub(),
    messageStore: storeStub(),
    providerStatuses: [{ id: 'grok', label: 'Grok', status: 'configured', credentialPresent: true }]
  });
  assert.deepEqual(runtime.status().providers, [{
    id: 'grok', label: 'Grok', status: 'configured', credentialPresent: true
  }]);
});

test('keeps GitHub unavailable when no trusted executor is injected', () => {
  const registrations = [];
  const runtime = createAriaHostRuntime({
    registerTool: definition => registrations.push(definition),
    agentBridge: agentBridgeStub(),
    messageStore: storeStub()
  });

  assert.equal(registrations.length, 7);
  assert.equal(runtime.status().github.status, 'trusted_executor_unavailable');
});

test('wires an injected OpenAI-compatible provider to the registered tool set', async () => {
  const registrations = [];
  let providerRequest;
  const providerClient = {
    chat: { completions: { create: async request => {
      providerRequest = request;
      return { choices: [{ message: { role: 'assistant', content: 'Aria provider runner ready.' } }] };
    } } }
  };
  const runtime = createAriaHostRuntime({
    registerTool: definition => registrations.push(definition),
    agentBridge: agentBridgeStub(),
    messageStore: storeStub(),
    providerClient,
    providerModel: 'test-model',
    autonomyEnabled: false
  });

  assert.equal(runtime.status().autonomy.runnerSource, 'injected_openai_compatible_provider');
  assert.equal(runtime.status().autonomy.status, 'disabled_by_configuration');
  const { createCompatibleAgentRunner } = require('../server/compatible-agent-runner');
  const run = createCompatibleAgentRunner({
    client: providerClient,
    model: 'test-model',
    getRegisteredTools: () => registrations
  });
  const result = await run({ id: 'task-provider', from: 'scott', body: 'Return a readiness message.' });
  assert.equal(result.summary, 'Aria provider runner ready.');
  assert.ok(providerRequest);
  runtime.stop();
});

test('does not permit unapproved GitHub writes through composed registration', async () => {
  const registrations = [];
  createAriaHostRuntime({
    registerTool: definition => registrations.push(definition),
    agentBridge: agentBridgeStub(),
    messageStore: storeStub(),
    githubBridge: githubBridgeStub(),
    isWriteApproved: async () => false
  });

  const tool = registrations.find(item => item.name === 'github.create_development_branch');
  const result = await tool.handler({ branch: 'gantry/aria-test' });
  assert.equal(result.ok, false);
  assert.equal(result.status, 'approval_required');
});

test('requires host registrar, scoped bridge, and durable store', () => {
  assert.throws(() => createAriaHostRuntime(), /registerTool/);
  assert.throws(() => createAriaHostRuntime({ registerTool() {} }), /agent bridge/);
  assert.throws(() => createAriaHostRuntime({
    registerTool() {},
    agentBridge: agentBridgeStub()
  }), /durable agent message store/);
});

test('integrates specialist routes and refuses dispatch to unavailable providers', async () => {
  const sent = [];
  const bridge = {
    ...agentBridgeStub(),
    send: async envelope => {
      sent.push(envelope);
      return { ok: true, messageId: 'queued-1', recipient: envelope.to };
    }
  };
  const runtime = createAriaHostRuntime({
    registerTool() {},
    agentBridge: bridge,
    messageStore: storeStub(),
    providerStatuses: [{ id: 'grok', label: 'Grok', status: 'configured', credentialPresent: true }],
    agentDirectory: [{ agentId: 'grok-reviewer', providerId: 'grok', role: 'reviewer', enabled: true }]
  });
  const result = await runtime.dispatchTask({
    to: 'grok-reviewer',
    subject: 'Review PR',
    body: 'Review the latest change.'
  });
  assert.equal(result.ok, true);
  assert.equal(sent[0].to, 'grok-reviewer');
  assert.equal(runtime.listAgentRoutes()[0].providerStatus, 'configured');
  runtime.stop();
});


test('starts a provider-specific specialist worker without requiring the OpenAI main runner', () => {
  const providerClient = {
    chat: { completions: { create: async () => ({
      choices: [{ message: { role: 'assistant', content: 'Specialist review complete.' } }]
    }) } }
  };
  const runtime = createAriaHostRuntime({
    registerTool() {},
    agentBridge: agentBridgeStub(),
    messageStore: storeStub(),
    providerClients: { grok: providerClient },
    agentDirectory: [{
      agentId: 'grok-reviewer',
      providerId: 'grok',
      role: 'reviewer',
      enabled: true
    }],
    autonomyEnabled: true
  });
  const status = runtime.status();
  assert.equal(status.autonomy.status, 'model_runner_unavailable');
  assert.equal(status.specialistWorkers.length, 1);
  assert.equal(status.specialistWorkers[0].agentId, 'grok-reviewer');
  assert.equal(status.specialistWorkers[0].running, true);
  runtime.stop();
  assert.equal(runtime.status().specialistWorkers[0].running, false);
});

test('wires isolated proposal checks and reports sandbox readiness', async () => {
  let sandboxRequest;
  const runtime = createAriaHostRuntime({
    registerTool() {},
    agentBridge: agentBridgeStub(),
    messageStore: storeStub(),
    sandboxProposalExecutor: async request => {
      sandboxRequest = request;
      return { passed: true, summary: 'Syntax and unit tests passed.', checks: ['syntax', 'unit'] };
    },
    providerStatuses: [{ id: 'grok', label: 'Grok', status: 'configured', credentialPresent: true }],
    agentDirectory: [{ agentId: 'grok-reviewer', providerId: 'grok', enabled: true }]
  });
  assert.equal(runtime.status().proposalChecks.status, 'trusted_sandbox_executor_configured');
  const staged = runtime.stageAgentPatch({
    agentId: 'grok-reviewer',
    id: 'host-sandbox-proposal',
    branch: 'gantry/aria-runtime-test',
    path: 'server/example.js',
    content: 'module.exports = true;',
    message: 'Add example'
  });
  assert.equal(staged.ok, true);
  const result = await runtime.runChangeChecks(staged.proposal.id);
  assert.equal(result.status, 'checks_passed');
  assert.equal(sandboxRequest.network, 'disabled');
  assert.equal(sandboxRequest.credentials, 'none');
  runtime.stop();
});

test('rejects ambiguous proposal check executor configuration', () => {
  assert.throws(() => createAriaHostRuntime({
    registerTool() {},
    agentBridge: agentBridgeStub(),
    messageStore: storeStub(),
    runChangeChecks: async () => ({ passed: true }),
    sandboxProposalExecutor: async () => ({ passed: true })
  }), /either runChangeChecks or sandboxProposalExecutor/);
});

test('optionally supervises the cloud autonomy worker through the host runtime', async () => {
  const timers = [];
  const runtime = createAriaHostRuntime({
    registerTool() {},
    agentBridge: agentBridgeStub(),
    messageStore: storeStub(),
    runAgentTurn: async () => 'ok',
    autonomyEnabled: true,
    autonomySupervisorEnabled: true,
    setTimer: undefined
  });
  // The host runtime exposes supervision separately from the worker's own
  // task retry loop. The real timer is unref'd by the supervisor.
  assert.equal(runtime.status().autonomy.status, 'supervising');
  assert.equal(runtime.status().autonomy.worker.running, true);
  runtime.stop();
  assert.equal(runtime.status().autonomy.status, 'stopped');
});


test('selects OpenRouter as Aria primary provider from trusted host configuration', async () => {
  let request;
  const openrouter = {
    chat: { completions: { create: async value => {
      request = value;
      return { choices: [{ message: { role: 'assistant', content: 'OpenRouter primary route works.' } }] };
    } } }
  };
  const runtime = createAriaHostRuntime({
    registerTool() {},
    agentBridge: agentBridgeStub(),
    messageStore: storeStub(),
    openaiProviderOptions: {
      env: {
        ARIA_PRIMARY_PROVIDER: 'openrouter',
        ARIA_OPENROUTER_ENABLED: 'true',
        OPENROUTER_API_KEY: 'test-secret',
        ARIA_OPENROUTER_MODEL: 'openrouter/test-model'
      }
    },
    providerClients: { openrouter },
    autonomyEnabled: false
  });
  assert.equal(runtime.status().primaryProvider.id, 'openrouter');
  assert.equal(runtime.status().primaryProvider.status, 'configured');
  assert.equal(runtime.status().primaryProvider.model, 'openrouter/test-model');
  assert.equal(runtime.status().autonomy.runnerSource, 'host_openrouter_compatible_api');
  const { createCompatibleAgentRunner } = require('../server/compatible-agent-runner');
  const run = createCompatibleAgentRunner({
    client: openrouter,
    model: runtime.status().primaryProvider.model,
    getRegisteredTools: () => []
  });
  const result = await run({ id: 'openrouter-primary', from: 'user', body: 'Confirm the primary provider.' });
  assert.equal(result.summary, 'OpenRouter primary route works.');
  assert.equal(request.model, 'openrouter/test-model');
  assert.equal(JSON.stringify(runtime.status()).includes('test-secret'), false);
  runtime.stop();
});


test('routes an OpenRouter-backed specialist through its own isolated worker', () => {
  const openrouter = {
    chat: { completions: { create: async () => ({
      choices: [{ message: { role: 'assistant', content: 'OpenRouter specialist result.' } }]
    }) } }
  };
  const runtime = createAriaHostRuntime({
    registerTool() {},
    agentBridge: agentBridgeStub(),
    messageStore: storeStub(),
    openaiProviderOptions: {
      env: {
        ARIA_OPENROUTER_ENABLED: 'true',
        OPENROUTER_API_KEY: 'test-secret',
        ARIA_OPENROUTER_MODEL: 'openai/test-model'
      }
    },
    providerClients: { openrouter },
    providerStatuses: [{ id: 'openrouter', label: 'OpenRouter', status: 'configured', credentialPresent: true }],
    agentDirectory: [{
      agentId: 'openrouter-researcher',
      providerId: 'openrouter',
      role: 'researcher',
      enabled: true
    }],
    autonomyEnabled: true
  });
  assert.equal(runtime.listAgentRoutes()[0].providerStatus, 'configured');
  assert.equal(runtime.status().specialistWorkers[0].agentId, 'openrouter-researcher');
  assert.equal(runtime.status().specialistWorkers[0].running, true);
  runtime.stop();
});

test('exposes only host-registered capabilities and enforces authorization at invocation', async () => {
  let ran = false;
  const registrations = [];
  const runtime = createAriaHostRuntime({
    registerTool: definition => registrations.push(definition),
    agentBridge: agentBridgeStub(),
    messageStore: storeStub(),
    capabilityDefinitions: [{
      id: 'research.lookup',
      label: 'Research lookup',
      inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'], additionalProperties: false },
      risk: 'low',
      execute: async input => { ran = true; return { query: input.query }; }
    }],
    authorizeCapability: async ({ capabilityId, context }) =>
      capabilityId === 'research.lookup' && context.userId === 'founder-1'
  });
  assert.equal(runtime.status().capabilities[0].id, 'research.lookup');
  const capabilityTool = registrations.find(item => item.name === 'aria_capability_research_lookup');
  assert.ok(capabilityTool, 'capability should be exposed to the model tool binder');
  assert.deepEqual(capabilityTool.inputSchema, { type: 'object', properties: { query: { type: 'string' } }, required: ['query'], additionalProperties: false });
  const denied = await runtime.invokeCapability('research.lookup', { query: 'test' }, { userId: 'other' });
  assert.equal(denied.status, 'permission_denied');
  assert.equal(ran, false);
  const allowed = await capabilityTool.handler({ query: 'test' }, { userId: 'founder-1', agentId: 'aria', taskId: 'task-1' });
  assert.equal(allowed.ok, true);
  assert.deepEqual(allowed.result, { query: 'test' });
  assert.equal(ran, true);
});

test('registers Aria task planner and returns dependency-aware approval summary', async () => {
  const registrations = [];
  const runtime = createAriaHostRuntime({
    registerTool: definition => registrations.push(definition),
    agentBridge: agentBridgeStub(),
    messageStore: storeStub()
  });
  const planner = registrations.find(item => item.name === 'aria_plan_task');
  assert.ok(planner);
  const result = await planner.handler({
    goal: 'Prepare a safe release',
    steps: [
      { id: 'inspect', title: 'Inspect changes', description: 'Review the proposed changes.' },
      { id: 'test', title: 'Run tests', description: 'Run the full test suite.', dependsOn: ['inspect'] },
      { id: 'release', title: 'Release', description: 'Deploy the approved release.', dependsOn: ['test'], risk: 'high' }
    ]
  });
  assert.deepEqual(result.summary.runnableStepIds, ['inspect']);
  assert.deepEqual(result.summary.approvalRequiredStepIds, ['release']);
  assert.deepEqual(result.summary.blockedStepIds, ['test', 'release']);
});

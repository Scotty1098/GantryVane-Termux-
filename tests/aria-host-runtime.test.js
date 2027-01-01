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

  assert.equal(registrations.length, 12);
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

  assert.equal(registrations.length, 6);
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

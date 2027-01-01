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

test('does not start background processing without explicit enablement', () => {
  const registrations = [];
  const runtime = createAriaHostRuntime({
    registerTool: definition => registrations.push(definition),
    agentBridge: agentBridgeStub(),
    messageStore: storeStub(),
    runAgentTurn: async () => ({ summary: 'processed' }),
    autonomyEnabled: false
  });

  assert.equal(runtime.status().autonomy.running, false);
  assert.equal(runtime.status().autonomy.intervalMs, 5000);
  runtime.stop();
});

test('requires host registrar, scoped bridge, and durable store', () => {
  assert.throws(() => createAriaHostRuntime(), /registerTool/);
  assert.throws(() => createAriaHostRuntime({ registerTool() {} }), /agent bridge/);
  assert.throws(() => createAriaHostRuntime({
    registerTool() {},
    agentBridge: agentBridgeStub()
  }), /durable agent message store/);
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

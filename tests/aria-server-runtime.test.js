'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAriaServerRuntime } = require('../server/aria-server-runtime');

function store() {
  const messages = [];
  return {
    messages,
    enqueue: message => { messages.push(message); return { id: message.id }; },
    listInbox: (agentId) => messages.filter(item => item.to === agentId && item.kind === 'result'),
    claim: () => null,
    complete: () => null
  };
}

test('assembles Aria and trusted specialist identities without granting ambient capabilities', async () => {
  const messageStore = store();
  const registered = [];
  const server = createAriaServerRuntime({
    messageStore,
    env: {},
    agentDirectory: [
      { agentId: 'gemini-reviewer', displayName: 'Gemini Reviewer', providerId: 'gemini', enabled: true },
      { agentId: 'disabled-agent', enabled: false }
    ],
    registerTool: tool => registered.push(tool)
  });
  assert.equal(server.status().agentId, 'aria');
  assert.equal(server.status().agentRoutes.length, 1);
  assert.equal(server.status().agentRoutes[0].agentId, 'gemini-reviewer');
  assert.equal(server.status().autonomy.status, 'model_runner_unavailable');
  assert.equal(registered.length, 7);
  const sent = await server.bridge.send({
    from: 'aria', to: 'gemini-reviewer', kind: 'task', body: 'Review this change.'
  });
  assert.equal(sent.ok, true);
  assert.equal(messageStore.messages.length, 1);
  const denied = await server.bridge.invoke('aria', 'not-registered', {}, {});
  assert.equal(denied.status, 'unavailable');
  server.stop();
});


test('loads a bounded specialist directory from trusted host environment configuration', () => {
  const server = createAriaServerRuntime({
    messageStore: store(),
    env: {
      ARIA_AGENT_DIRECTORY_JSON: JSON.stringify([
        { agentId: 'gemini-researcher', providerId: 'gemini', role: 'researcher', enabled: true }
      ])
    }
  });
  assert.equal(server.status().agentRoutes.length, 1);
  assert.equal(server.status().agentRoutes[0].agentId, 'gemini-researcher');
  server.stop();
});

test('rejects malformed or oversized specialist directory environment configuration', () => {
  assert.throws(() => createAriaServerRuntime({
    messageStore: store(),
    env: { ARIA_AGENT_DIRECTORY_JSON: '{bad-json' }
  }), /valid JSON/);
  assert.throws(() => createAriaServerRuntime({
    messageStore: store(),
    env: { ARIA_AGENT_DIRECTORY_JSON: JSON.stringify(Array.from({ length: 21 }, (_, i) => ({
      agentId: 'agent-' + i, providerId: 'grok', enabled: true
    }))) }
  }), /at most 20/);
});

test('only starts the OpenAI worker when both provider and autonomy flags are enabled', () => {
  let clientOptions;
  class FakeOpenAI {
    constructor(options) {
      clientOptions = options;
      this.chat = { completions: { create: async () => ({ choices: [{ message: { content: 'ok' } }] }) } };
    }
  }
  const server = createAriaServerRuntime({
    messageStore: store(),
    env: {
      ARIA_OPENAI_ENABLED: 'true',
      ARIA_AUTONOMY_ENABLED: 'false',
      OPENAI_API_KEY: 'server-secret',
      ARIA_OPENAI_MODEL: 'test-model'
    },
    openaiProviderOptions: { OpenAIClient: FakeOpenAI }
  });
  assert.equal(clientOptions.apiKey, 'server-secret');
  assert.equal(server.status().openaiRuntime.status, 'configured');
  assert.equal(server.status().autonomy.status, 'disabled_by_configuration');
  assert.equal(server.status().autonomy.runnerSource, 'host_openai_api');
  assert.equal(JSON.stringify(server.status()).includes('server-secret'), false);
  server.stop();
});

test('registers web research only when a trusted search adapter is injected', async () => {
  const registered = [];
  let querySeen;
  const server = createAriaServerRuntime({
    messageStore: store(),
    env: {},
    registerTool: tool => registered.push(tool),
    researchSearchProvider: async query => {
      querySeen = query;
      return [{ title: 'Example research', url: 'https://example.com/source', snippet: 'Grounded excerpt.' }];
    },
    authorizeCapabilityExecution: async ({ capabilityId, context }) =>
      capabilityId === 'research.web_search' && context.userId === 'user-1'
  });
  const tool = registered.find(item => item.name === 'aria_capability_research_web_search');
  assert.ok(tool);
  const result = await tool.handler({ query: 'current research' }, { userId: 'user-1', agentId: 'aria' });
  assert.equal(querySeen, 'current research');
  assert.equal(result.ok, true);
  assert.equal(result.result.sources[0].url, 'https://example.com/source');
  server.stop();
});

test('registers document inspection only with an account-scoped resolver', async () => {
  const registered = [];
  let owner;
  const server = createAriaServerRuntime({
    messageStore: store(),
    env: {},
    registerTool: tool => registered.push(tool),
    resolveDocument: async (_ref, context) => {
      owner = context.userId;
      return { name: 'Notes', mimeType: 'text/plain', text: 'Private project notes.' };
    },
    authorizeCapabilityExecution: async ({ capabilityId, context }) =>
      capabilityId === 'documents.inspect' && context.userId === 'account-2'
  });
  const tool = registered.find(item => item.name === 'aria_capability_documents_inspect');
  assert.ok(tool);
  const result = await tool.handler({ documentRef: 'asset:12345678' }, { userId: 'account-2' });
  assert.equal(owner, 'account-2');
  assert.equal(result.ok, true);
  assert.match(result.result.text, /Private project notes/);
  server.stop();
});

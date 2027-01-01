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
  assert.equal(registered.length, 6);
  const sent = await server.bridge.send({
    from: 'aria', to: 'gemini-reviewer', kind: 'task', body: 'Review this change.'
  });
  assert.equal(sent.ok, true);
  assert.equal(messageStore.messages.length, 1);
  const denied = await server.bridge.invoke('aria', 'not-registered', {}, {});
  assert.equal(denied.status, 'unavailable');
  server.stop();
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
    // Provider constructor injection is not available at this outer boundary;
    // the factory's default SDK client is deliberately not contacted here.
  });
  assert.equal(server.status().openaiRuntime.status, 'configured');
  assert.equal(server.status().autonomy.status, 'disabled_by_configuration');
  assert.equal(server.status().autonomy.runnerSource, 'host_openai_api');
  assert.equal(JSON.stringify(server.status()).includes('server-secret'), false);
  server.stop();
});

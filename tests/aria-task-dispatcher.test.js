'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAriaTaskDispatcher } = require('../server/aria-task-dispatcher');

function bridgeStub() {
  const sent = [];
  return {
    sent,
    send: async (envelope, context) => {
      sent.push({ envelope, context });
      return { ok: true, messageId: 'task-123', recipient: envelope.to };
    }
  };
}

test('dispatches a task only to an enabled route with a configured provider', async () => {
  const bridge = bridgeStub();
  const dispatcher = createAriaTaskDispatcher({
    bridge,
    agentDirectory: [{ agentId: 'grok-reviewer', providerId: 'grok', role: 'reviewer', enabled: true }],
    providerStatuses: [{ id: 'grok', status: 'configured' }]
  });
  const result = await dispatcher.dispatch({
    to: 'grok-reviewer', subject: 'Review patch', body: 'Review the implementation.'
  });
  assert.equal(result.ok, true);
  assert.equal(result.providerId, 'grok');
  assert.equal(bridge.sent[0].envelope.kind, 'task');
  assert.equal(bridge.sent[0].envelope.from, 'aria');
});

test('does not enqueue a task when provider is unavailable', async () => {
  const bridge = bridgeStub();
  const dispatcher = createAriaTaskDispatcher({
    bridge,
    agentDirectory: [{ agentId: 'gemini-analyst', providerId: 'gemini', enabled: true }],
    providerStatuses: [{ id: 'gemini', status: 'unavailable' }]
  });
  const result = await dispatcher.dispatch({ to: 'gemini-analyst', body: 'Analyze.' });
  assert.equal(result.status, 'provider_unavailable');
  assert.equal(bridge.sent.length, 0);
});

test('does not route to unregistered or disabled agents', async () => {
  const bridge = bridgeStub();
  const dispatcher = createAriaTaskDispatcher({
    bridge,
    agentDirectory: [{ agentId: 'vanecompiler', providerId: 'vanecompiler', enabled: true }],
    providerStatuses: [{ id: 'vanecompiler', status: 'configured' }]
  });
  assert.equal((await dispatcher.dispatch({ to: 'unknown', body: 'Build.' })).status, 'agent_unavailable');
  assert.equal(bridge.sent.length, 0);
});

test('validates route definitions and task body', () => {
  assert.throws(() => createAriaTaskDispatcher({ bridge: {} }), /bridge/);
  assert.throws(() => createAriaTaskDispatcher({
    bridge: bridgeStub(), agentDirectory: [{}], providerStatuses: []
  }), /requires/);
  const dispatcher = createAriaTaskDispatcher({
    bridge: bridgeStub(),
    agentDirectory: [{ agentId: 'agent-one', providerId: 'openai', enabled: true }],
    providerStatuses: [{ id: 'openai', status: 'configured' }]
  });
  assert.rejects(dispatcher.dispatch({ to: 'agent-one', body: '' }), /task body/);
});

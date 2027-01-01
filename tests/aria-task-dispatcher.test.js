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
    bridge: bridgeStub(), agentDirectory: [{ enabled: true }], providerStatuses: []
  }), /requires/);
  const dispatcher = createAriaTaskDispatcher({
    bridge: bridgeStub(),
    agentDirectory: [{ agentId: 'agent-one', providerId: 'openai', enabled: true }],
    providerStatuses: [{ id: 'openai', status: 'configured' }]
  });
  assert.rejects(dispatcher.dispatch({ to: 'agent-one', body: '' }), /task body/);
});

test('assigns a correlation ID and collects only matching result messages', async () => {
  const bridge = bridgeStub();
  let dispatchedId;
  const records = [
    { id: 'r1', from: 'grok-reviewer', kind: 'result', subject: 'Review', body: 'Looks good.', correlationId: 'placeholder', status: 'completed' },
    { id: 'r2', from: 'gemini-analyst', kind: 'result', subject: 'Other', body: 'Other task.', correlationId: 'task-other', status: 'completed' },
    { id: 'r3', from: 'grok-reviewer', kind: 'message', subject: 'Note', body: 'Not a result.', correlationId: 'placeholder', status: 'completed' }
  ];
  const messageStore = {
    listInbox: (agentId, options) => {
      assert.equal(agentId, 'aria');
      assert.equal(options.status, 'all');
      return records;
    }
  };
  const dispatcher = createAriaTaskDispatcher({
    bridge, messageStore,
    agentDirectory: [{ agentId: 'grok-reviewer', providerId: 'grok', enabled: true }],
    providerStatuses: [{ id: 'grok', status: 'configured' }]
  });
  const dispatched = await dispatcher.dispatch({ to: 'grok-reviewer', body: 'Review this.' });
  dispatchedId = dispatched.correlationId;
  assert.match(dispatchedId, /^task-/);
  assert.equal(bridge.sent[0].envelope.correlationId, dispatchedId);
  records[0].correlationId = dispatchedId;
  records[2].correlationId = dispatchedId;
  const results = dispatcher.collectResults(dispatchedId);
  assert.equal(results.length, 1);
  assert.equal(results[0].body, 'Looks good.');
});

test('rejects malformed task correlation IDs', async () => {
  const dispatcher = createAriaTaskDispatcher({
    bridge: bridgeStub(),
    agentDirectory: [{ agentId: 'grok-reviewer', providerId: 'grok', enabled: true }],
    providerStatuses: [{ id: 'grok', status: 'configured' }]
  });
  await assert.rejects(
    dispatcher.dispatch({ to: 'grok-reviewer', body: 'Review.', correlationId: '../other-task' }),
    /correlationId/
  );
});

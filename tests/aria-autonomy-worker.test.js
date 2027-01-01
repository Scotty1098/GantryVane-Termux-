'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAriaAutonomyWorker } = require('../server/aria-autonomy-worker');

function storeWith(messages = []) {
  const queue = messages.map(item => ({ ...item, status: 'pending' }));
  return {
    queue,
    enqueue(envelope) { const item = { ...envelope, id: 'reply-' + queue.length, status: 'pending' }; queue.push(item); return item; },
    listInbox(agent, { status, limit }) {
      return queue.filter(item => item.to === agent && item.status === status).slice(0, limit);
    },
    claim(id, agent) {
      const item = queue.find(row => row.id === id && row.to === agent && row.status === 'pending');
      if (!item) return null;
      item.status = 'claimed';
      return { ...item };
    },
    complete(id, agent, { failed = false, errorCode = null } = {}) {
      const item = queue.find(row => row.id === id && row.to === agent && row.status === 'claimed');
      if (!item) return null;
      item.status = failed ? 'failed' : 'completed';
      item.errorCode = errorCode;
      return { ...item };
    }
  };
}

test('worker is disabled unless explicitly enabled by host configuration', () => {
  const worker = createAriaAutonomyWorker({
    store: storeWith(),
    runAgentTurn: async () => 'ok'
  });
  assert.equal(worker.start().status, 'disabled_by_configuration');
  assert.equal(worker.status().running, false);
});

test('worker processes only claimed messages addressed to Aria', async () => {
  const store = storeWith([
    { id: 'task-1', from: 'chatgpt', to: 'aria', body: 'Review PR' },
    { id: 'task-2', from: 'grok', to: 'other-agent', body: 'Not for Aria' }
  ]);
  const events = [];
  const worker = createAriaAutonomyWorker({
    store,
    enabled: true,
    runAgentTurn: async (message, context) => {
      assert.equal(message.id, 'task-1');
      assert.equal(context.agentId, 'aria');
      assert.equal(context.autonomyMode, 'background');
      return { summary: 'Reviewed safely' };
    },
    onEvent: event => events.push(event)
  });
  await worker.tick();
  assert.equal(store.queue[0].status, 'completed');
  assert.equal(store.queue[1].status, 'pending');
  assert.equal(worker.status().processed, 1);
  assert.equal(events[0].type, 'task_completed');
  assert.equal(store.queue[2].kind, 'result');
  assert.equal(store.queue[2].to, 'chatgpt');
  assert.equal(store.queue[2].correlationId, 'task-1');
});

test('worker records task failures without stopping the queue', async () => {
  const store = storeWith([
    { id: 'task-bad', from: 'chatgpt', to: 'aria', body: 'Fail' },
    { id: 'task-good', from: 'chatgpt', to: 'aria', body: 'Succeed' }
  ]);
  const worker = createAriaAutonomyWorker({
    store,
    enabled: true,
    runAgentTurn: async message => {
      if (message.id === 'task-bad') throw new TypeError('private details not logged');
      return 'done';
    }
  });
  await worker.tick();
  assert.equal(store.queue[0].status, 'failed');
  assert.equal(store.queue[0].errorCode, 'TypeError');
  assert.equal(store.queue[1].status, 'completed');
  assert.equal(worker.status().failures, 1);
  assert.equal(store.queue[2].kind, 'result');
  assert.match(store.queue[2].body, /TypeError/);
});

test('worker validates dependencies and reports cloud worker mode', () => {
  assert.throws(() => createAriaAutonomyWorker({}), /store/);
  const worker = createAriaAutonomyWorker({
    store: storeWith(),
    runAgentTurn: async () => 'ok',
    enabled: true
  });
  assert.equal(worker.status().mode, 'cloud_worker');
  assert.equal(worker.status().intervalMs, 5000);
});

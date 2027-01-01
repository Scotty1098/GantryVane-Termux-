'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAgentCapabilityBridge } = require('../server/agent-capability-bridge');
const { createAriaHostRuntime } = require('../server/aria-host-runtime');

function createMemoryStore() {
  const rows = [];
  return {
    enqueue(envelope) {
      const row = { ...envelope, id: envelope.id || 'msg-' + (rows.length + 1), status: 'pending' };
      rows.push(row);
      return { id: row.id, status: row.status };
    },
    listInbox(agentId, { status = 'pending', limit = 20 } = {}) {
      return rows.filter(row => row.to === agentId && (status === 'all' || row.status === status)).slice(0, limit);
    },
    claim(id, agentId) {
      const row = rows.find(item => item.id === id && item.to === agentId && item.status === 'pending');
      if (!row) return null;
      row.status = 'claimed';
      return { ...row };
    },
    complete(id, agentId, outcome = {}) {
      const row = rows.find(item => item.id === id && item.to === agentId && item.status === 'claimed');
      if (!row) return null;
      row.status = outcome.failed ? 'failed' : 'completed';
      return { ...row };
    }
  };
}

function waitFor(predicate, timeoutMs = 1500) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      if (predicate()) return resolve();
      if (Date.now() - started > timeoutMs) return reject(new Error('timed out waiting for specialist result'));
      setTimeout(check, 10);
    };
    check();
  });
}

test('end-to-end specialist bridge dispatches, processes and returns a correlated result', async () => {
  const store = createMemoryStore();
  const bridge = createAgentCapabilityBridge({
    messageStore: store,
    authorizeSend: async () => true,
    authorizeCapability: async () => false
  });
  bridge.registerAgent({ id: 'aria', displayName: 'Aria' });
  bridge.registerAgent({ id: 'grok-reviewer', displayName: 'Grok Reviewer' });

  const specialistClient = {
    chat: {
      completions: {
        create: async request => {
          assert.equal(request.model, 'grok-test-model');
          assert.match(request.messages.at(-1).content, /Review the task/);
          return {
            choices: [{ message: { role: 'assistant', content: 'Independent review: the task is ready for validation.' } }]
          };
        }
      }
    }
  };

  const runtime = createAriaHostRuntime({
    registerTool() {},
    agentBridge: bridge,
    messageStore: store,
    runAgentTurn: async () => 'Aria received the specialist response.',
    providerClients: { grok: specialistClient },
    providerStatuses: [{ id: 'grok', label: 'Grok', status: 'configured', credentialPresent: true }],
    agentDirectory: [{
      agentId: 'grok-reviewer',
      providerId: 'grok',
      model: 'grok-test-model',
      role: 'reviewer',
      enabled: true
    }],
    autonomyEnabled: true,
    intervalMs: 1000
  });

  try {
    const dispatched = await runtime.dispatchTask({
      to: 'grok-reviewer',
      subject: 'Bridge integration check',
      body: 'Review the task and return a concise independent assessment.'
    });
    assert.equal(dispatched.ok, true);
    assert.ok(dispatched.correlationId);

    await waitFor(() => runtime.collectTaskResults(dispatched.correlationId).length === 1);
    const results = runtime.collectTaskResults(dispatched.correlationId);
    assert.equal(results[0].from, 'grok-reviewer');
    assert.equal(results[0].correlationId, dispatched.correlationId);
    assert.match(results[0].body, /Independent review/);

    // The result is terminal data for Aria, not another task for the specialist.
    assert.equal(store.listInbox('grok-reviewer', { status: 'pending' }).length, 0);
    assert.equal(runtime.status().specialistWorkers[0].running, true);
  } finally {
    runtime.stop();
  }
});

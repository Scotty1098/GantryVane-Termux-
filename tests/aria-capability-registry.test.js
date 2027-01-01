'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAriaCapabilityRegistry } = require('../server/aria-capability-registry');

test('capability registry denies execution unless trusted authorization approves', async () => {
  let executions = 0;
  const events = [];
  const registry = createAriaCapabilityRegistry({
    definitions: [{ id: 'research.lookup', label: 'Research lookup', category: 'research', execute: async () => { executions += 1; return 'result'; } }],
    audit: event => events.push(event)
  });
  const result = await registry.invoke('research.lookup', { query: 'test' }, { userId: 'u1' });
  assert.deepEqual(result, { ok: false, status: 'permission_denied' });
  assert.equal(executions, 0);
  assert.equal(events[0].event, 'capability_denied');
});

test('authorized capability runs with bounded identity context and emits audit events', async () => {
  const events = [];
  let receivedContext;
  const registry = createAriaCapabilityRegistry({
    definitions: [{
      id: 'files.inspect',
      risk: 'low',
      execute: async (input, context) => {
        receivedContext = context;
        return { inspected: input.path };
      }
    }],
    authorize: async ({ capabilityId, context }) => capabilityId === 'files.inspect' && context.userId === 'u2',
    audit: event => events.push(event)
  });
  const result = await registry.invoke('files.inspect', { path: 'README.md' }, {
    userId: 'u2',
    agentId: 'aria',
    taskId: 'task-1',
    secret: 'must-not-be-forwarded'
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.result, { inspected: 'README.md' });
  assert.deepEqual(receivedContext, { userId: 'u2', agentId: 'aria', taskId: 'task-1' });
  assert.deepEqual(events.map(event => event.event), ['capability_started', 'capability_completed']);
});

test('unknown and failing capabilities return safe statuses without leaking errors', async () => {
  const registry = createAriaCapabilityRegistry({
    definitions: [{ id: 'device.control', execute: async () => { throw new Error('private detail'); } }],
    authorize: async () => true
  });
  assert.deepEqual(await registry.invoke('missing.action', {}), {
    ok: false,
    status: 'capability_unavailable'
  });
  assert.deepEqual(await registry.invoke('device.control', {}), {
    ok: false,
    status: 'execution_failed'
  });
});

test('rejects malformed and duplicate trusted capability definitions', () => {
  assert.throws(() => createAriaCapabilityRegistry({ definitions: [{ id: 'Bad ID', execute() {} }] }), /valid id/);
  assert.throws(() => createAriaCapabilityRegistry({
    definitions: [{ id: 'same', execute() {} }, { id: 'same', execute() {} }]
  }), /duplicate/);
});

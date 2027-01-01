'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAgentCapabilityBridge, validateEnvelope } = require('../server/agent-capability-bridge');

function setup(overrides = {}) {
  const events = [];
  const bridge = createAgentCapabilityBridge({
    authorizeSend: async () => true,
    authorizeCapability: async () => true,
    audit: async event => events.push(event),
    ...overrides
  });
  bridge.registerAgent({ id: 'aria', displayName: 'Aria', capabilities: ['research.web', 'github.read'] });
  bridge.registerAgent({ id: 'chatgpt', displayName: 'ChatGPT', capabilities: ['research.web', 'github.read'] });
  return { bridge, events };
}

test('Aria can send a task message and host-managed attachment reference to ChatGPT', async () => {
  const { bridge } = setup();
  const sent = await bridge.send({
    from: 'aria',
    to: 'chatgpt',
    kind: 'task',
    subject: 'Review implementation',
    body: 'Please review this change.',
    attachments: [{ id: 'a1', name: 'patch.diff', mediaType: 'text/x-diff', size: 120, ref: 'asset:patch-12345678' }]
  });
  assert.equal(sent.ok, true);
  const inbox = bridge.readInbox('chatgpt');
  assert.equal(inbox.length, 1);
  assert.equal(inbox[0].attachments[0].ref, 'asset:patch-12345678');
});

test('message send is denied without host authorization', async () => {
  const { bridge } = setup({ authorizeSend: async () => false });
  const result = await bridge.send({ from: 'aria', to: 'chatgpt', body: 'hello' });
  assert.deepEqual(result, { ok: false, status: 'not_authorized' });
  assert.equal(bridge.readInbox('chatgpt').length, 0);
});

test('attachments reject arbitrary URLs and inline payloads', () => {
  assert.throws(() => validateEnvelope({
    from: 'aria', to: 'chatgpt', body: 'see this',
    attachments: [{ id: 'x', name: 'x', mediaType: 'text/plain', size: 1, ref: 'https://example.com/file' }]
  }), /host-managed asset reference/);
});

test('capabilities require declaration and host authorization', async () => {
  const { bridge } = setup();
  bridge.registerCapability({
    id: 'research.web',
    description: 'Search public web sources',
    inputSchema: { type: 'object', additionalProperties: false },
    handler: async input => ({ query: input.query })
  });
  const allowed = await bridge.invoke('aria', 'research.web', { query: 'GANTRY' });
  assert.equal(allowed.ok, true);
  assert.equal(allowed.result.query, 'GANTRY');
  const denied = await bridge.invoke('unknown', 'research.web', {});
  assert.equal(denied.status, 'unavailable');
});

test('capability invocation is denied when host approval is absent', async () => {
  const { bridge } = setup({ authorizeCapability: async () => false });
  bridge.registerCapability({
    id: 'github.read',
    description: 'Read repository content',
    inputSchema: { type: 'object' },
    handler: async () => 'never'
  });
  const result = await bridge.invoke('aria', 'github.read', {});
  assert.equal(result.status, 'approval_required');
});

test('message and attachment limits are enforced', () => {
  assert.throws(() => validateEnvelope({ from: 'aria', to: 'chatgpt', body: 'x'.repeat(50001) }), /body/);
  assert.throws(() => validateEnvelope({
    from: 'aria', to: 'chatgpt', body: 'hello',
    attachments: Array.from({ length: 21 }, (_, i) => ({
      id: String(i), name: 'file', mediaType: 'text/plain', size: 1, ref: 'asset:attachment-123'
    }))
  }), /attachments/);
});

test('audit events are emitted for authorized message and capability calls', async () => {
  const { bridge, events } = setup();
  bridge.registerCapability({
    id: 'research.web',
    description: 'Search public web sources',
    inputSchema: { type: 'object' },
    handler: async () => 'ok'
  });
  await bridge.send({ from: 'aria', to: 'chatgpt', body: 'hello' });
  await bridge.invoke('aria', 'research.web', {});
  assert.deepEqual(events.map(item => item.action), ['agent_message_sent', 'agent_capability_invoked']);
});

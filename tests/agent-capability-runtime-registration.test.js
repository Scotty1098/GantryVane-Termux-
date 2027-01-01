'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAgentCapabilityBridge } = require('../server/agent-capability-bridge');
const { registerAgentCommunicationTools, AGENT_TOOL_DEFINITIONS } = require('../server/agent-capability-runtime-registration');

test('registers messaging, inbox, capability discovery and invocation tools', async () => {
  const bridge = createAgentCapabilityBridge({
    authorizeSend: async () => true,
    authorizeCapability: async () => true
  });
  bridge.registerAgent({ id: 'aria', capabilities: ['research.web'] });
  bridge.registerAgent({ id: 'chatgpt', capabilities: [] });
  bridge.registerCapability({
    id: 'research.web',
    description: 'Search public web sources',
    inputSchema: { type: 'object' },
    handler: async input => ({ query: input.query })
  });
  const tools = [];
  const result = registerAgentCommunicationTools({
    registerTool: definition => tools.push(definition),
    bridge,
    agentId: 'aria'
  });
  assert.equal(tools.length, 6);
  assert.deepEqual(result.registered, AGENT_TOOL_DEFINITIONS.map(item => item.name));
  const send = tools.find(item => item.name === 'agent.send_message');
  const sent = await send.handler({ from: 'grok', to: 'chatgpt', kind: 'task', body: 'Please review this.' });
  assert.equal(sent.ok, true);
  const recipientInbox = bridge.readInbox('chatgpt');
  assert.equal(recipientInbox[0].from, 'aria');
  const read = tools.find(item => item.name === 'agent.read_inbox');
  assert.equal((await read.handler({})).messages.length, 0);
  const describe = tools.find(item => item.name === 'agent.list_capabilities');
  assert.equal((await describe.handler({})).capabilities[0].id, 'research.web');
  const invoke = tools.find(item => item.name === 'agent.invoke_capability');
  assert.deepEqual((await invoke.handler({ capability: 'research.web', input: { query: 'GANTRY' } })).result, { query: 'GANTRY' });
});

test('communication registration requires a host bridge and agent identity', () => {
  assert.throws(() => registerAgentCommunicationTools({ registerTool() {} }), /bridge/);
  assert.throws(() => registerAgentCommunicationTools({ registerTool() {}, bridge: {}, agentId: 'aria' }), /bridge/);
});

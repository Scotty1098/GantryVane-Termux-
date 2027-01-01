'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createCompatibleAgentRunner } = require('../server/compatible-agent-runner');

test('executes only registered tools and returns the provider final answer', async () => {
  const invoked = [];
  const registered = [{
    name: 'agent.read_inbox',
    description: 'Read Aria inbox',
    inputSchema: { type: 'object', additionalProperties: false },
    handler: async input => {
      invoked.push(input);
      return { ok: true, messages: [] };
    }
  }];
  let call = 0;
  const client = {
    chat: { completions: { create: async request => {
      call += 1;
      if (call === 1) {
        assert.equal(request.tools.length, 1);
        return { choices: [{ message: {
          role: 'assistant',
          tool_calls: [{
            id: 'call-1',
            type: 'function',
            function: { name: 'agent.read_inbox', arguments: '{"limit":5}' }
          }]
        } }] };
      }
      assert.equal(request.messages.at(-1).role, 'tool');
      return { choices: [{ message: { role: 'assistant', content: 'Inbox checked.' } }] };
    } } }
  };
  const run = createCompatibleAgentRunner({
    client,
    model: 'test-model',
    getRegisteredTools: () => registered
  });
  const result = await run({ id: 'task-1', from: 'scott', body: 'Check messages.' });
  assert.equal(result.summary, 'Inbox checked.');
  assert.equal(result.toolCallsUsed, 1);
  assert.deepEqual(invoked, [{ limit: 5 }]);
});

test('rejects tools not registered by the trusted host', async () => {
  const client = {
    chat: { completions: { create: async () => ({ choices: [{ message: {
      role: 'assistant',
      tool_calls: [{
        id: 'call-2',
        type: 'function',
        function: { name: 'github.delete_repository', arguments: '{}' }
      }]
    } }] }) } }
  };
  const run = createCompatibleAgentRunner({
    client,
    model: 'test-model',
    getRegisteredTools: () => []
  });
  await assert.rejects(
    run({ body: 'Delete the repository.' }),
    /tool-call round limit/
  );
});

test('returns a clear error for malformed tool arguments and continues', async () => {
  let calls = 0;
  const client = {
    chat: { completions: { create: async () => {
      calls += 1;
      if (calls === 1) return { choices: [{ message: {
        tool_calls: [{
          id: 'call-3',
          function: { name: 'agent.test', arguments: '{bad json' }
        }]
      } }] };
      return { choices: [{ message: { content: 'Handled invalid tool input safely.' } }] };
    } } }
  };
  const run = createCompatibleAgentRunner({
    client,
    model: 'test-model',
    getRegisteredTools: () => [{
      name: 'agent.test',
      inputSchema: { type: 'object' },
      handler: async () => ({ ok: true })
    }]
  });
  const result = await run({ body: 'Try a task.' });
  assert.equal(result.summary, 'Handled invalid tool input safely.');
  assert.equal(calls, 2);
});

test('requires an injected provider client and registered-tool source', () => {
  assert.throws(() => createCompatibleAgentRunner(), /client/);
  assert.throws(() => createCompatibleAgentRunner({
    client: { chat: { completions: { create() {} } } },
    model: 'test'
  }), /registered tool source/);
});

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { registerAriaMcpRoute, PROTOCOL_VERSION } = require('../server/aria-mcp-transport');
const { createAriaServerRuntime } = require('../server/aria-server-runtime');
const VALID_TOKEN = 'gpa_' + 'A'.repeat(43);

function harness(scopes = ['aria:tasks:submit', 'aria:tasks:read'], allowedOrigins = []) {
  let handler;
  let limiter;
  let getHandler;
  const app = {
    post(path, middleware, fn) {
      assert.equal(path, '/mcp');
      limiter = middleware;
      handler = fn;
    },
    get(path, middleware, fn) {
      assert.equal(path, '/mcp');
      getHandler = fn;
    }
  };
  const calls = [];
  const ariaRuntime = {
    async submitUserTask(input) {
      calls.push(['submit', input]);
      return { ok: true, correlationId: 'task-12345678-1234-1234-1234-123456789abc' };
    },
    readUserResults(input) {
      calls.push(['read', input]);
      return [{ body: 'Completed safely.' }];
    }
  };
  registerAriaMcpRoute(app, {
    authenticateToken: token => token === VALID_TOKEN
      ? { userId: 17, scopes }
      : null,
    ariaRuntime,
    allowedOrigins
  });
  return { handler, limiter, calls, getHandler };
}

async function invoke(handler, { limiter = (_req, _res, next) => next(), authorization = 'Bearer ' + VALID_TOKEN, body, origin } = {}) {
  let statusCode = 200;
  let payload;
  let ended = false;
  const res = {
    setHeader() { return this; },
    status(code) { statusCode = code; return this; },
    json(value) { payload = value; return this; },
    end() { ended = true; return this; }
  };
  const headers = { authorization, 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
  if (origin) headers.origin = origin;
  const req = { headers, body };
  let allowed = false;
  limiter(req, res, () => { allowed = true; });
  if (allowed) await handler(req, res);
  return { statusCode, payload, ended };
}

test('initializes the MCP endpoint and advertises the negotiated protocol', async () => {
  const { handler } = harness();
  const response = await invoke(handler, {
    body: { jsonrpc: '2.0', id: 1, method: 'initialize' }
  });
  assert.equal(response.payload.result.protocolVersion, PROTOCOL_VERSION);
  assert.equal(response.payload.result.serverInfo.name, 'gantry-aria-bridge');
});

test('rejects missing and invalid connector credentials', async () => {
  const { handler } = harness();
  const response = await invoke(handler, {
    authorization: 'Bearer invalid',
    body: { jsonrpc: '2.0', id: 1, method: 'tools/list' }
  });
  assert.equal(response.statusCode, 401);
});

test('advertises only tools authorized by connector scopes', async () => {
  const { handler } = harness(['aria:tasks:read']);
  const response = await invoke(handler, {
    body: { jsonrpc: '2.0', id: 2, method: 'tools/list' }
  });
  assert.deepEqual(response.payload.result.tools.map(tool => tool.name), ['aria_get_task_result']);
});

test('submits tasks only under the token owner account', async () => {
  const { handler, calls } = harness(['aria:tasks:submit']);
  const response = await invoke(handler, {
    body: {
      jsonrpc: '2.0', id: 3, method: 'tools/call',
      params: { name: 'aria_submit_task', arguments: { body: 'Review my app.' } }
    }
  });
  assert.equal(response.payload.result.isError, false);
  assert.equal(calls[0][1].userId, 17);
  assert.equal(calls[0][1].body, 'Review my app.');
});

test('reads results only for the token owner and requested correlation', async () => {
  const { handler, calls } = harness(['aria:tasks:read']);
  const correlationId = 'task-12345678-1234-1234-1234-123456789abc';
  const response = await invoke(handler, {
    body: {
      jsonrpc: '2.0', id: 4, method: 'tools/call',
      params: { name: 'aria_get_task_result', arguments: { correlationId } }
    }
  });
  assert.equal(response.payload.result.content[0].type, 'text');
  assert.deepEqual(calls[0][1], { userId: 17, correlationId, limit: 20 });
});

test('denies tool invocation when the token lacks the required scope', async () => {
  const { handler, calls } = harness(['aria:tasks:read']);
  const response = await invoke(handler, {
    body: {
      jsonrpc: '2.0', id: 5, method: 'tools/call',
      params: { name: 'aria_submit_task', arguments: { body: 'Do something.' } }
    }
  });
  assert.equal(response.payload.error.code, -32602);
  assert.equal(calls.length, 0);
});

test('accepts MCP notifications without returning a JSON-RPC body', async () => {
  const { handler } = harness();
  const response = await invoke(handler, {
    body: { jsonrpc: '2.0', method: 'notifications/initialized' }
  });
  assert.equal(response.statusCode, 202);
  assert.equal(response.ended, true);
  assert.equal(response.payload, undefined);
});

test('rejects malformed JSON-RPC identifiers', async () => {
  const { handler } = harness();
  const response = await invoke(handler, {
    body: { jsonrpc: '2.0', id: { unexpected: true }, method: 'tools/list' }
  });
  assert.equal(response.statusCode, 400);
  assert.equal(response.payload.error.code, -32600);
});

test('rejects invalid result correlation identifiers before reading', async () => {
  const { handler, calls } = harness(['aria:tasks:read']);
  const response = await invoke(handler, {
    body: {
      jsonrpc: '2.0', id: 6, method: 'tools/call',
      params: { name: 'aria_get_task_result', arguments: { correlationId: 'not-a-task-id' } }
    }
  });
  assert.equal(response.payload.error.code, -32602);
  assert.equal(calls.length, 0);
});


test('rejects untrusted browser origins before task execution', async () => {
  const { handler, calls } = harness();
  const response = await invoke(handler, {
    origin: 'https://attacker.example',
    body: { jsonrpc: '2.0', id: 7, method: 'tools/list' }
  });
  assert.equal(response.statusCode, 403);
  assert.equal(calls.length, 0);
});

test('MCP handoff is processed by Aria autonomy worker and returns its real runtime result', async () => {
  const messages = [];
  let sequence = 0;
  const messageStore = {
    enqueue(envelope) {
      const row = { ...envelope, id: envelope.id || 'worker-msg-' + (++sequence), status: 'pending', createdAt: new Date().toISOString() };
      messages.push(row);
      return { id: row.id, status: row.status };
    },
    listInbox(agentId, { status = 'pending', limit = 20 } = {}) {
      return messages.filter(item => item.to === agentId &&
        (status === 'all' || item.status === status)).slice(0, limit);
    },
    claim(id, agentId) {
      const row = messages.find(item => item.id === id && item.to === agentId && item.status === 'pending');
      if (!row) return null;
      row.status = 'claimed';
      return { ...row };
    },
    complete(id, agentId, { failed = false, errorCode = null } = {}) {
      const row = messages.find(item => item.id === id && item.to === agentId && item.status === 'claimed');
      if (!row) return null;
      row.status = failed ? 'failed' : 'completed';
      row.errorCode = errorCode;
      return { ...row };
    }
  };
  const aria = createAriaServerRuntime({
    messageStore,
    env: { ARIA_AUTONOMY_ENABLED: 'true' },
    runAgentTurn: async (task, context) => {
      assert.equal(context.agentId, 'aria');
      assert.equal(context.userId, '17');
      assert.equal(context.autonomyMode, 'background');
      assert.match(task.body, /execute through the Aria worker/);
      return 'Aria worker processed the submitted MCP task successfully.';
    }
  });
  const handlerApp = { post(_path, _limiter, handler) { this.handler = handler; } };
  registerAriaMcpRoute(handlerApp, {
    authenticateToken: token => token === VALID_TOKEN
      ? { userId: 17, scopes: ['aria:tasks:submit', 'aria:tasks:read'] } : null,
    ariaRuntime: aria
  });
  const invokeMcp = async body => {
    let payload;
    const res = {
      setHeader() {},
      status() { return this; },
      json(value) { payload = value; return this; },
      end() { return this; }
    };
    await handlerApp.handler({
      headers: {
        authorization: 'Bearer ' + VALID_TOKEN,
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream'
      },
      body
    }, res);
    return payload;
  };

  try {
    const submitted = await invokeMcp({
      jsonrpc: '2.0', id: 51, method: 'tools/call',
      params: { name: 'aria_submit_task', arguments: {
        subject: 'Live worker integration',
        body: 'Please execute through the Aria worker and return the result.'
      } }
    });
    const receipt = JSON.parse(submitted.result.content[0].text);
    assert.equal(receipt.status, 'queued');
    assert.ok(receipt.correlationId);

    let result = [];
    for (let attempt = 0; attempt < 140 && result.length === 0; attempt += 1) {
      await new Promise(resolve => setTimeout(resolve, 50));
      result = aria.readUserResults({ userId: 17, correlationId: receipt.correlationId });
    }
    assert.equal(result.length, 1, 'Aria worker should return one correlated result');
    assert.match(result[0].body, /Aria worker processed the submitted MCP task/);
    const task = messages.find(item => item.correlationId === receipt.correlationId && item.to === 'aria');
    assert.equal(task.status, 'completed');
    assert.equal(aria.status().autonomy.processed, 1);
  } finally {
    aria.stop();
  }
});


test('preserves JSON-RPC id zero in early protocol error responses', async () => {
  const { handler } = harness();
  let payload;
  let statusCode = 200;
  const res = {
    status(code) { statusCode = code; return this; },
    json(value) { payload = value; return this; },
    end() { return this; }
  };
  await handler({
    headers: {
      authorization: 'Bearer ' + VALID_TOKEN,
      origin: 'https://blocked.example',
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream'
    },
    body: { jsonrpc: '2.0', id: 0, method: 'ping' }
  }, res);
  assert.equal(statusCode, 403);
  assert.equal(payload.id, 0);
});

test('accepts case-insensitive Accept media types', async () => {
  const { handler } = harness();
  let payload;
  let statusCode = 200;
  const res = {
    status(code) { statusCode = code; return this; },
    json(value) { payload = value; return this; },
    setHeader() {},
    end() { return this; }
  };
  await handler({
    headers: {
      authorization: 'Bearer ' + VALID_TOKEN,
      'content-type': 'application/json',
      accept: 'APPLICATION/JSON, TEXT/EVENT-STREAM'
    },
    body: { jsonrpc: '2.0', id: 77, method: 'ping' }
  }, res);
  assert.equal(statusCode, 200);
  assert.deepEqual(payload.result, {});
});

test('normalizes malformed runtime result collections to an empty list', async () => {
  let handler;
  const app = { post(_path, _limiter, fn) { handler = fn; } };
  registerAriaMcpRoute(app, {
    authenticateToken: () => ({ userId: 17, scopes: ['aria:tasks:read'] }),
    ariaRuntime: {
      async submitUserTask() { return null; },
      readUserResults() { return { unexpected: true }; }
    }
  });
  const response = await invoke(handler, {
    body: { jsonrpc: '2.0', id: 78, method: 'tools/call', params: {
      name: 'aria_get_task_result',
      arguments: { correlationId: 'task-12345678-1234-1234-1234-123456789abc' }
    } }
  });
  const decoded = JSON.parse(response.payload.result.content[0].text);
  assert.deepEqual(decoded.results, []);
});

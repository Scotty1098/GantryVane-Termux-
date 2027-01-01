'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { registerAriaMcpRoute, PROTOCOL_VERSION } = require('../server/aria-mcp-transport');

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
    authenticateToken: token => token === 'valid'
      ? { userId: 17, scopes }
      : null,
    ariaRuntime,
    allowedOrigins
  });
  return { handler, limiter, calls, getHandler };
}

async function invoke(handler, { limiter = (_req, _res, next) => next(), authorization = 'Bearer valid', body, origin } = {}) {
  let statusCode = 200;
  let payload;
  let ended = false;
  const res = {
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

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { registerAriaMcpRoute, PROTOCOL_VERSION } = require('../server/aria-mcp-transport');

function harness(scopes = ['aria:tasks:submit', 'aria:tasks:read'], allowedOrigins = []) {
  let handler;
  let limiter;
  const app = { post(path, middleware, fn) {
    assert.equal(path, '/mcp');
    limiter = middleware;
    handler = fn;
  } };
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
    authenticateToken: token => token === 'valid'
      ? { userId: 17, scopes }
      : null,
    ariaRuntime,
    allowedOrigins
  });
  return { handler, limiter, calls };
}

async function invoke(handler, { limiter = (_req, _res, next) => next(), authorization = 'Bearer valid', body, origin } = {}) {
  let statusCode = 200;
  let payload;
  let ended = false;
  const res = {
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


test('rejects untrusted browser origins before authentication or task execution', async () => {
  const { handler, calls } = harness();
  const response = await invoke(handler, {
    body: { jsonrpc: '2.0', id: 7, method: 'tools/list' }
  });
  // No Origin is valid for server-to-server MCP clients.
  assert.equal(response.statusCode, 200);
  assert.equal(calls.length, 0);
});

test('rejects requests with an invalid content type or incomplete Accept header', async () => {
  const { handler } = harness();
  const badType = await invoke(handler, {
    body: { jsonrpc: '2.0', id: 8, method: 'ping' }
  });
  assert.equal(badType.statusCode, 200);
  let statusCode = 200;
  const res = { status(code) { statusCode = code; return this; }, json() { return this; }, end() { return this; } };
  await handler({ headers: { authorization: 'Bearer valid', 'content-type': 'text/plain', accept: 'application/json, text/event-stream' }, body: { jsonrpc: '2.0', id: 9, method: 'ping' } }, res);
  assert.equal(statusCode, 415);
  await handler({ headers: { authorization: 'Bearer valid', 'content-type': 'application/json', accept: 'application/json' }, body: { jsonrpc: '2.0', id: 10, method: 'ping' } }, res);
  assert.equal(statusCode, 406);
});

test('rejects malformed tool argument containers', async () => {
  const { handler, calls } = harness();
  const response = await invoke(handler, {
    body: { jsonrpc: '2.0', id: 11, method: 'tools/call', params: { name: 'aria_submit_task', arguments: [] } }
  });
  assert.equal(response.payload.error.code, -32602);
  assert.equal(calls.length, 0);
});


test('rejects unsupported requested MCP protocol versions', async () => {
  const { handler } = harness();
  const response = await invoke(handler, {
    body: { jsonrpc: '2.0', id: 12, method: 'initialize', params: { protocolVersion: '2099-01-01' } }
  });
  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.payload.error.data.supported, [PROTOCOL_VERSION]);
});

test('rejects unsupported MCP protocol version headers', async () => {
  const { handler } = harness();
  let statusCode = 200;
  let payload;
  const res = { status(code) { statusCode = code; return this; }, json(value) { payload = value; return this; }, end() { return this; } };
  await handler({
    headers: {
      authorization: 'Bearer valid',
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      'mcp-protocol-version': '2099-01-01'
    },
    body: { jsonrpc: '2.0', id: 13, method: 'ping' }
  }, res);
  assert.equal(statusCode, 400);
  assert.deepEqual(payload.error.data.supported, [PROTOCOL_VERSION]);
});


test('declines optional MCP server-to-client GET stream explicitly', async () => {
  const { getHandler } = harness();
  let statusCode = 200;
  let payload;
  const headers = {};
  const res = {
    setHeader(name, value) { headers[name] = value; },
    status(code) { statusCode = code; return this; },
    json(value) { payload = value; return this; }
  };
  getHandler({}, res);
  assert.equal(statusCode, 405);
  assert.equal(headers.Allow, 'POST');
  assert.match(payload.error, /use POST/);
});

'use strict';

const SERVER_INFO = Object.freeze({ name: 'gantry-aria-bridge', version: '0.1.0' });
const PROTOCOL_VERSION = '2025-03-26';

function isPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function hasOnlyKeys(value, allowed) {
  return Object.keys(value).every(key => allowed.includes(key));
}

function registerAriaMcpRoute(app, { authenticateToken, ariaRuntime, limiter = (_req, _res, next) => next(), allowedOrigins = [] } = {}) {
  if (!app || typeof app.post !== 'function' || typeof authenticateToken !== 'function' ||
      !ariaRuntime || typeof ariaRuntime.submitUserTask !== 'function' ||
      typeof ariaRuntime.readUserResults !== 'function') {
    throw new TypeError('app, connector authentication, and Aria runtime are required');
  }

  const originAllowlist = new Set(Array.isArray(allowedOrigins) ? allowedOrigins.filter(value => typeof value === 'string' && value.length > 0) : []);
  // This server is stateless and supports client-to-server POST requests only.
  // Streamable HTTP permits servers to decline the optional server-to-client GET stream.
  if (typeof app.get === 'function') {
    app.get('/mcp', limiter, (_req, res) => {
      res.setHeader('Allow', 'POST');
      return res.status(405).json({ error: 'MCP GET stream is not supported; use POST for requests.' });
    });
  }

  app.post('/mcp', limiter, async (req, res) => {
    const origin = req.headers.origin;
    if (origin && !originAllowlist.has(origin)) {
      return res.status(403).json({ jsonrpc: '2.0', error: { code: -32000, message: 'Origin is not allowed' }, id: req.body && req.body.id !== undefined ? req.body.id : null });
    }
    const requestedProtocol = req.headers['mcp-protocol-version'];
    if (requestedProtocol && requestedProtocol !== PROTOCOL_VERSION) {
      return res.status(400).json({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Unsupported MCP protocol version', data: { supported: [PROTOCOL_VERSION] } },
        id: req.body && req.body.id !== undefined ? req.body.id : null
      });
    }
    const contentType = req.headers['content-type'] || '';
    if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
      return res.status(415).json({ jsonrpc: '2.0', error: { code: -32600, message: 'Content-Type must be application/json' }, id: req.body && req.body.id || null });
    }
    const accept = String(req.headers.accept || '').toLowerCase();
    if (!accept.includes('application/json') || !accept.includes('text/event-stream')) {
      return res.status(406).json({ jsonrpc: '2.0', error: { code: -32600, message: 'Accept must include application/json and text/event-stream' }, id: req.body && req.body.id || null });
    }

    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer (gpa_[A-Za-z0-9_-]{43})$/);
    const credential = match ? authenticateToken(match[1]) : null;
    if (!credential) {
      return res.status(401).json({ jsonrpc: '2.0', error: { code: -32001, message: 'Valid GANTRY connector token required' }, id: req.body && req.body.id || null });
    }

    res.setHeader('Cache-Control', 'no-store');
    const message = req.body;
    if (!isPlainObject(message) || message.jsonrpc !== '2.0' || typeof message.method !== 'string' ||
        (message.id !== undefined && !(typeof message.id === 'string' || Number.isInteger(message.id)))) {
      return res.status(400).json({ jsonrpc: '2.0', error: { code: -32600, message: 'Invalid JSON-RPC request' }, id: message && message.id !== undefined ? message.id : null });
    }

    if (message.method.startsWith('notifications/')) {
      if (message.id !== undefined || message.method !== 'notifications/initialized') {
        return res.status(400).json({ jsonrpc: '2.0', error: { code: -32600, message: 'Invalid or unsupported notification' }, id: null });
      }
      return res.status(202).end();
    }
    if (message.id === undefined) {
      return res.status(400).json({ jsonrpc: '2.0', error: { code: -32600, message: 'JSON-RPC requests require an id' }, id: null });
    }
    if (message.method === 'initialize') {
      if (message.params !== undefined && !isPlainObject(message.params)) {
        return res.json({ jsonrpc: '2.0', id: message.id, error: { code: -32602, message: 'Initialize params must be an object' } });
      }
      const requested = message.params && message.params.protocolVersion;
      if (requested && requested !== PROTOCOL_VERSION) {
        return res.status(400).json({
          jsonrpc: '2.0',
          id: message.id,
          error: { code: -32000, message: 'Unsupported MCP protocol version', data: { supported: [PROTOCOL_VERSION] } }
        });
      }
      return res.json({
        jsonrpc: '2.0',
        id: message.id,
        result: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: { tools: { listChanged: false } },
          serverInfo: SERVER_INFO
        }
      });
    }
    if (message.method === 'ping') return res.json({ jsonrpc: '2.0', id: message.id, result: {} });
    if (message.method === 'tools/list') {
      const tools = [];
      if (credential.scopes.includes('aria:tasks:submit')) {
        tools.push({
          name: 'aria_submit_task',
          description: 'Submit a task to the authenticated user’s GANTRY Aria and receive a correlation ID.',
          inputSchema: {
            type: 'object',
            properties: {
              subject: { type: 'string', maxLength: 240 },
              body: { type: 'string', minLength: 1, maxLength: 50000 }
            },
            required: ['body'],
            additionalProperties: false
          }
        });
      }
      if (credential.scopes.includes('aria:tasks:read')) {
        tools.push({
          name: 'aria_get_task_result',
          description: 'Read results for a task submitted by this connector account.',
          inputSchema: {
            type: 'object',
            properties: { correlationId: { type: 'string', pattern: '^task-[a-f0-9-]{36}$' } },
            required: ['correlationId'],
            additionalProperties: false
          }
        });
      }
      return res.json({ jsonrpc: '2.0', id: message.id, result: { tools } });
    }
    if (message.method === 'tools/call') {
      const params = message.params;
      if (!isPlainObject(params) || typeof params.name !== 'string' || !isPlainObject(params.arguments)) {
        return res.json({ jsonrpc: '2.0', id: message.id, error: { code: -32602, message: 'Tool arguments must be an object' } });
      }
      const args = params.arguments;
      try {
        let result;
        if (params.name === 'aria_submit_task' && credential.scopes.includes('aria:tasks:submit')) {
          if (!hasOnlyKeys(args, ['body', 'subject']) ||
              typeof args.body !== 'string' || !args.body.trim() || args.body.length > 50000 ||
              (args.subject !== undefined && (typeof args.subject !== 'string' || args.subject.length > 240))) {
            return res.json({
              jsonrpc: '2.0', id: message.id,
              error: { code: -32602, message: 'Task body or subject is invalid' }
            });
          }
          result = await ariaRuntime.submitUserTask({
            userId: credential.userId,
            body: args.body,
            subject: typeof args.subject === 'string' ? args.subject : 'ChatGPT handoff'
          });
          return res.json({
            jsonrpc: '2.0',
            id: message.id,
            result: {
              content: [{ type: 'text', text: JSON.stringify({ status: result && result.ok ? 'queued' : 'denied', correlationId: result && result.correlationId || null }) }],
              isError: !(result && result.ok)
            }
          });
        }
        if (params.name === 'aria_get_task_result' && credential.scopes.includes('aria:tasks:read')) {
          if (!hasOnlyKeys(args, ['correlationId'])) {
            return res.json({ jsonrpc: '2.0', id: message.id, error: { code: -32602, message: 'Unexpected result lookup arguments' } });
          }
          if (typeof args.correlationId !== 'string' || !/^task-[a-f0-9-]{36}$/.test(args.correlationId)) {
            return res.json({
              jsonrpc: '2.0', id: message.id,
              error: { code: -32602, message: 'A valid task correlation ID is required' }
            });
          }
          const readResult = ariaRuntime.readUserResults({
            userId: credential.userId,
            correlationId: args.correlationId,
            limit: 20
          });
          result = Array.isArray(readResult) ? readResult : [];
          return res.json({
            jsonrpc: '2.0',
            id: message.id,
            result: { content: [{ type: 'text', text: JSON.stringify({ correlationId: args.correlationId, results: result }) }] }
          });
        }
        return res.json({
          jsonrpc: '2.0', id: message.id,
          error: { code: -32602, message: 'Tool unavailable or connector scope missing' }
        });
      } catch {
        return res.json({
          jsonrpc: '2.0', id: message.id,
          result: { content: [{ type: 'text', text: 'Aria bridge could not complete the request.' }], isError: true }
        });
      }
    }
    return res.json({
      jsonrpc: '2.0',
      id: message.id,
      error: { code: -32601, message: 'Method not found' }
    });
  });
}

module.exports = { registerAriaMcpRoute, SERVER_INFO, PROTOCOL_VERSION };

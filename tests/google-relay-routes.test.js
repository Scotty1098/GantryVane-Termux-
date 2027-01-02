'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { registerGoogleRelayRoutes, relayEnabled } = require('../server/google-relay-routes');

function makeApp() {
  const routes = new Map();
  return {
    routes,
    get(path, ...handlers) { routes.set('GET ' + path, handlers); },
    post(path, ...handlers) { routes.set('POST ' + path, handlers); }
  };
}

function invoke(handlers, req, res) {
  return new Promise(resolve => {
    const next = () => {};
    const response = {
      statusCode: 200,
      status(code) { this.statusCode = code; return this; },
      json(body) { resolve({ status: this.statusCode, body }); }
    };
    const last = handlers[handlers.length - 1];
    const guard = handlers.length > 1 ? handlers[1] : null;
    if (guard) {
      guard(req, response, () => Promise.resolve(last(req, response, next)).catch(resolve));
    } else {
      Promise.resolve(last(req, response, next)).catch(resolve);
    }
  });
}

test('relay is disabled unless explicitly enabled', () => {
  assert.equal(relayEnabled({}), false);
  assert.equal(relayEnabled({ GANTRY_GOOGLE_RELAY_ENABLED: 'false' }), false);
  assert.equal(relayEnabled({ GANTRY_GOOGLE_RELAY_ENABLED: 'true' }), true);
});

test('founder relay status is restricted to founder role', async () => {
  const app = makeApp();
  registerGoogleRelayRoutes(app, { authenticate: (_req, _res, next) => next(), env: {} });
  const handlers = app.routes.get('GET /api/founder/aria-relay/status');
  const result = await invoke(handlers, { user: { role: 'citizen' } });
  assert.equal(result.status, 403);
  assert.equal(result.body.error, 'Founder authorization required');
});

test('founder status reports disabled without contacting relay', async () => {
  const app = makeApp();
  registerGoogleRelayRoutes(app, { authenticate: (_req, _res, next) => next(), env: {} });
  const handlers = app.routes.get('GET /api/founder/aria-relay/status');
  const result = await invoke(handlers, { user: { role: 'founder' } });
  assert.equal(result.status, 503);
  assert.equal(result.body.enabled, false);
});

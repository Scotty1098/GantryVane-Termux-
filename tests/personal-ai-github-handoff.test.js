'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { registerPersonalAIGitHubHandoffRoute } = require('../server/personal-ai-github-handoff');

function setup({ role = 'founder', review = null, task = { id: 7, task: 'Review integration', status: 'completed' }, synthesis = null } = {}) {
  let route;
  const app = { post(path, ...handlers) { if (path.endsWith('/github-handoff')) route = handlers; } };
  const db = { run() { throw new Error('audit write should not happen in rejection tests'); } };
  const queryOne = (sql) => {
    if (sql.includes('SELECT id, task, status')) return task;
    if (sql.includes('SELECT decision')) return review;
    if (sql.includes('SELECT synthesis_json')) return synthesis;
    return null;
  };
  registerPersonalAIGitHubHandoffRoute(app, {
    db, save() {}, queryOne, authenticate(req, res, next) { next(); },
    rateLimit() { return (req, res, next) => next(); }
  });
  return route;
}

function invoke(handlers, req) {
  return new Promise(resolve => {
    const res = {
      statusCode: 200,
      status(code) { this.statusCode = code; return this; },
      json(body) { resolve({ status: this.statusCode, body }); }
    };
    const run = index => {
      if (index >= handlers.length) return resolve({ status: res.statusCode, body: null });
      const handler = handlers[index];
      if (handler.length >= 3) return handler(req, res, () => run(index + 1));
      return Promise.resolve(handler(req, res, () => run(index + 1))).catch(error => resolve({ error }));
    };
    run(0);
  });
}

test('GitHub handoff route is founder-only', async () => {
  const route = setup({ role: 'member' });
  const result = await invoke(route, { user: { id: 1, role: 'member' }, params: { id: '7' }, body: { recipient: 'Aria' } });
  assert.equal(result.status, 403);
});

test('GitHub handoff requires explicit approved review', async () => {
  const route = setup({ review: { decision: 'rejected' } });
  const result = await invoke(route, { user: { id: 1, role: 'founder' }, params: { id: '7' }, body: { recipient: 'Aria' } });
  assert.equal(result.status, 409);
  assert.match(result.body.error, /explicit founder approval/);
});

test('GitHub handoff requires a saved synthesis', async () => {
  const route = setup({ review: { decision: 'approved' } });
  const result = await invoke(route, { user: { id: 1, role: 'founder' }, params: { id: '7' }, body: { recipient: 'Aria' } });
  assert.equal(result.status, 409);
  assert.match(result.body.error, /saved collaboration synthesis/);
});

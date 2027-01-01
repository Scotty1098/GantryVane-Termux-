'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { registerPersonalAIGitHubHandoffRoute } = require('../server/personal-ai-github-handoff');

function setup({ role = 'founder', review = null, task = { id: 7, task: 'Review integration', status: 'completed' }, synthesis = null, createBridge } = {}) {
  let route;
  const app = { post(path, ...handlers) { if (path.endsWith('/github-handoff')) route = handlers; } };
  const audit = [];
  const db = { run(...args) { audit.push(args); } };
  const queryOne = (sql) => {
    if (sql.includes('SELECT id, task, status')) return task;
    if (sql.includes('SELECT decision')) return review;
    if (sql.includes('SELECT synthesis_json')) return synthesis;
    return null;
  };
  registerPersonalAIGitHubHandoffRoute(app, {
    db, save() {}, queryOne, authenticate(req, res, next) { next(); },
    rateLimit() { return (req, res, next) => next(); },
    createBridge
  });
  return { route, audit };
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
  const { route } = setup({ role: 'member' });
  const result = await invoke(route, { user: { id: 1, role: 'member' }, params: { id: '7' }, body: { recipient: 'Aria' } });
  assert.equal(result.status, 403);
});

test('GitHub handoff requires explicit approved review', async () => {
  const { route } = setup({ review: { decision: 'rejected' } });
  const result = await invoke(route, { user: { id: 1, role: 'founder' }, params: { id: '7' }, body: { recipient: 'Aria' } });
  assert.equal(result.status, 409);
  assert.match(result.body.error, /explicit founder approval/);
});

test('GitHub handoff requires a saved synthesis', async () => {
  const { route } = setup({ review: { decision: 'approved' } });
  const result = await invoke(route, { user: { id: 1, role: 'founder' }, params: { id: '7' }, body: { recipient: 'Aria' } });
  assert.equal(result.status, 409);
  assert.match(result.body.error, /saved collaboration synthesis/);
});


test('GitHub handoff creates an issue and records an audit event after founder approval', async () => {
  let submitted;
  let saved = false;
  const { route, audit } = setup({
    review: { decision: 'approved' },
    synthesis: { synthesis_json: JSON.stringify({ answer: 'Approved implementation summary.' }) },
    createBridge: () => ({
      async submitHandoff(input) {
        submitted = input;
        return { number: 42, url: 'https://github.com/example/repo/issues/42', title: '[AI Handoff] GANTRY Personal AI' };
      }
    })
  });
  const result = await invoke(route, {
    user: { id: 1, role: 'founder' },
    params: { id: '7' },
    body: { recipient: 'Aria', details: 'Review the implementation.' }
  });
  assert.equal(result.status, 201);
  assert.equal(result.body.handoff.number, 42);
  assert.equal(submitted.recipient, 'Aria');
  assert.match(submitted.summary, /Approved implementation summary/);
  assert.equal(audit.length, 1);
  assert.match(audit[0][0], /github_handoff_created/);
});

test('GitHub handoff returns a safe unavailable response when bridge configuration fails', async () => {
  const { route } = setup({
    review: { decision: 'approved' },
    synthesis: { synthesis_json: JSON.stringify({ summary: 'Approved summary.' }) },
    createBridge() { throw new TypeError('token configuration is missing'); }
  });
  const result = await invoke(route, {
    user: { id: 1, role: 'founder' },
    params: { id: '7' },
    body: { recipient: 'Aria' }
  });
  assert.equal(result.status, 503);
  assert.match(result.body.error, /not configured/);
  assert.doesNotMatch(result.body.error, /token/);
});

test('GitHub handoff rejects a task that does not belong to the signed-in founder', async () => {
  const { route } = setup({ task: null, review: { decision: 'approved' } });
  const result = await invoke(route, {
    user: { id: 1, role: 'founder' },
    params: { id: '7' },
    body: { recipient: 'Aria' }
  });
  assert.equal(result.status, 404);
});

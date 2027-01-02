'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAriaRelayWorker, isOpenRouter } = require('../server/google-relay-worker');

test('worker requires both relay and worker opt-ins', async () => {
  const worker = createAriaRelayWorker({ env: {} });
  assert.deepEqual(await worker.runOnce(), { skipped: true, reason: 'disabled' });
});

test('worker does not start processing after stop', async () => {
  const worker = createAriaRelayWorker({ env: { GANTRY_GOOGLE_RELAY_ENABLED: 'true', GANTRY_GOOGLE_RELAY_WORKER_ENABLED: 'true' } });
  worker.stop();
  assert.deepEqual(await worker.runOnce(), { skipped: true, reason: 'stopped' });
});

test('OpenRouter host check rejects other providers', () => {
  assert.equal(isOpenRouter({ baseURL: 'https://openrouter.ai/api/v1' }), true);
  assert.equal(isOpenRouter({ baseURL: 'https://api.openrouter.ai/v1' }), true);
  assert.equal(isOpenRouter({ baseURL: 'https://generativelanguage.googleapis.com/v1' }), false);
  assert.equal(isOpenRouter({ baseURL: 'not a url' }), false);
});

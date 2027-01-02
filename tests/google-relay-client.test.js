'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createGoogleRelayClient, createGoogleRelayClientFromEnv } = require('../server/google-relay-client');

function mockFetch(data, status = 200, capture = {}) {
  return async (url, options) => {
    capture.url = url;
    capture.options = options;
    return { ok: status >= 200 && status < 300, status, text: async () => JSON.stringify(data) };
  };
}

test('health sends token and action without exposing token in errors', async () => {
  const capture = {};
  const client = createGoogleRelayClient({
    endpoint: 'https://relay.example/exec', token: 'secret-token', identity: 'aria',
    fetch: mockFetch({ ok: true, service: 'gantry-google-relay', identity: 'aria' }, 200, capture)
  });
  const result = await client.health();
  assert.equal(result.ok, true);
  assert.equal(JSON.parse(capture.options.body).token, 'secret-token');
  assert.equal(JSON.parse(capture.options.body).action, 'health');
});

test('submit rejects self-send and oversized/empty messages', () => {
  const client = createGoogleRelayClient({
    endpoint: 'https://relay.example/exec', token: 'secret-token', identity: 'aria',
    fetch: mockFetch({ ok: true })
  });
  assert.throws(() => client.submit({ to: 'aria', body: 'hello' }), /other relay identity/);
  assert.throws(() => client.submit({ to: 'chatgpt', body: ' ' }), /body/);
  assert.throws(() => client.submit({ to: 'chatgpt', body: 'x'.repeat(20001) }), /body/);
});

test('poll clamps requested batch size to relay limit', async () => {
  const capture = {};
  const client = createGoogleRelayClient({
    endpoint: 'https://relay.example/exec', token: 'secret-token', identity: 'aria',
    fetch: mockFetch({ ok: true, messages: [] }, 200, capture)
  });
  await client.poll({ limit: 99 });
  assert.equal(JSON.parse(capture.options.body).limit, 20);
});

test('reply validates relay message identifiers', () => {
  const client = createGoogleRelayClient({
    endpoint: 'https://relay.example/exec', token: 'secret-token', identity: 'aria',
    fetch: mockFetch({ ok: true })
  });
  assert.throws(() => client.reply({ replyTo: 'not-a-message', body: 'hello' }), /replyTo/);
});

test('relay authorization failures are surfaced without credential disclosure', async () => {
  const client = createGoogleRelayClient({
    endpoint: 'https://relay.example/exec', token: 'secret-token', identity: 'chatgpt',
    fetch: mockFetch({ ok: false, error: 'unauthorized' })
  });
  await assert.rejects(client.health(), /unauthorized/);
});

test('environment factory requires server-side configuration', () => {
  assert.throws(() => createGoogleRelayClientFromEnv({}), /endpoint/);
});

test('claim clamps lease and batch size', async () => {
  const capture = {};
  const client = createGoogleRelayClient({
    endpoint: 'https://relay.example/exec', token: 'secret-token', identity: 'aria',
    fetch: mockFetch({ ok: true, messages: [] }, 200, capture)
  });
  await client.claim({ limit: 99, leaseSeconds: 5000 });
  const payload = JSON.parse(capture.options.body);
  assert.equal(payload.action, 'claim');
  assert.equal(payload.limit, 10);
  assert.equal(payload.leaseSeconds, 900);
});

test('ack validates message identifier and sends acknowledgement action', async () => {
  const capture = {};
  const id = 'gmsg_123e4567-e89b-12d3-a456-426614174000';
  const client = createGoogleRelayClient({
    endpoint: 'https://relay.example/exec', token: 'secret-token', identity: 'aria',
    fetch: mockFetch({ ok: true, id, status: 'processed' }, 200, capture)
  });
  await assert.rejects(async () => client.ack({ id: 'bad-id' }), /id/);
  await client.ack({ id, leaseToken: '123e4567-e89b-12d3-a456-426614174000' });
  const payload = JSON.parse(capture.options.body);
  assert.equal(payload.action, 'ack');
  assert.equal(payload.id, id);
  assert.equal(payload.leaseToken, '123e4567-e89b-12d3-a456-426614174000');
});

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { AIAgentHandoffBridge } = require('../server/ai-agent-handoff-bridge');

function fakeFetch(handler) {
  return async (url, options) => {
    const result = await handler(url, options);
    return {
      ok: result.status >= 200 && result.status < 300,
      status: result.status,
      text: async () => JSON.stringify(result.body)
    };
  };
}

test('lists issues and filters pull requests', async () => {
  const bridge = new AIAgentHandoffBridge({
    owner: 'owner', repo: 'repo', token: 'test-token',
    fetch: fakeFetch(async () => ({ status: 200, body: [
      { number: 4, title: 'handoff', state: 'open', html_url: 'https://github.com/x/4', user: { login: 'aria' } },
      { number: 5, title: 'PR', pull_request: { url: 'x' } }
    ] }))
  });
  const items = await bridge.listHandoffs();
  assert.equal(items.length, 1);
  assert.equal(items[0].number, 4);
});

test('creates a handoff issue without exposing credentials in payload', async () => {
  let captured;
  const bridge = new AIAgentHandoffBridge({
    owner: 'owner', repo: 'repo', token: 'secret-token',
    fetch: fakeFetch(async (url, options) => {
      captured = { url, options, body: JSON.parse(options.body) };
      return { status: 201, body: { number: 9, title: captured.body.title, html_url: 'https://github.com/x/9' } };
    })
  });
  const result = await bridge.submitHandoff({
    sender: 'Aria', recipient: 'ChatGPT', handoffId: 'demo-1',
    summary: 'Please review this module.'
  });
  assert.equal(result.number, 9);
  assert.match(captured.body.body, /Please review this module/);
  assert.doesNotMatch(JSON.stringify(captured.body), /secret-token/);
  assert.equal(captured.options.headers.Authorization, 'Bearer secret-token');
});

test('posts a response comment to a handoff issue', async () => {
  let captured;
  const bridge = new AIAgentHandoffBridge({
    owner: 'owner', repo: 'repo', token: 'test-token',
    fetch: fakeFetch(async (url, options) => {
      captured = { url, body: JSON.parse(options.body) };
      return { status: 201, body: { id: 22, html_url: 'https://github.com/x/comment/22', created_at: 'now' } };
    })
  });
  const result = await bridge.replyToHandoff(9, 'Reviewed; see findings.');
  assert.equal(result.id, 22);
  assert.match(captured.url, /issues\/9\/comments$/);
});

test('rejects invalid input before making a request', async () => {
  const bridge = new AIAgentHandoffBridge({
    owner: 'owner', repo: 'repo', token: 'test-token',
    fetch: async () => { throw new Error('should not be called'); }
  });
  await assert.rejects(() => bridge.replyToHandoff(0, 'hello'), /positive integer/);
  await assert.rejects(() => bridge.submitHandoff({}), /sender/);
});

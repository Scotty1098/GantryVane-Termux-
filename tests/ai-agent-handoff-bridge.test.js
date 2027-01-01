'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { AIAgentHandoffBridge, createAIAgentHandoffBridgeFromEnv } =
  require('../server/ai-agent-handoff-bridge');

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

test('lists only handoff issues and filters pull requests', async () => {
  const bridge = new AIAgentHandoffBridge({
    owner: 'owner', repo: 'repo', token: 'test-token',
    fetch: fakeFetch(async () => ({ status: 200, body: [
      { number: 4, title: '[AI Handoff] Aria → ChatGPT', state: 'open', html_url: 'https://github.com/x/4', user: { login: 'aria' } },
      { number: 5, title: 'ordinary issue', state: 'open' },
      { number: 6, title: '[AI Handoff] PR', pull_request: { url: 'x' } }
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
  assert.equal(captured.options.redirect, 'error');
  assert.ok(captured.options.signal instanceof AbortSignal);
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

test('rejects unsafe repository configuration and API origins', () => {
  assert.throws(() => new AIAgentHandoffBridge({ owner: '../owner', repo: 'repo', token: 'x' }), /unsupported characters/);
  assert.throws(() => new AIAgentHandoffBridge({ owner: 'owner', repo: 'repo', token: 'x', apiBase: 'http://api.github.com' }), /official/);
  assert.throws(() => new AIAgentHandoffBridge({ owner: 'owner', repo: 'repo', token: 'x', apiBase: 'https://example.com' }), /official/);
});

test('rejects invalid input before making a request', async () => {
  const bridge = new AIAgentHandoffBridge({
    owner: 'owner', repo: 'repo', token: 'test-token',
    fetch: async () => { throw new Error('should not be called'); }
  });
  await assert.rejects(() => bridge.replyToHandoff(0, 'hello'), /positive integer/);
  await assert.rejects(() => bridge.submitHandoff({}), /sender/);
});

test('requires a valid GitHub response shape', async () => {
  const bridge = new AIAgentHandoffBridge({
    owner: 'owner', repo: 'repo', token: 'test-token',
    fetch: fakeFetch(async () => ({ status: 200, body: { message: 'not an array' } }))
  });
  await assert.rejects(() => bridge.listHandoffs(), /invalid issues response/);
});

test('loads credentials only from server-side environment configuration', () => {
  const bridge = createAIAgentHandoffBridgeFromEnv({
    GANTRY_HANDOFF_GITHUB_OWNER: 'owner',
    GANTRY_HANDOFF_GITHUB_REPO: 'repo',
    GANTRY_HANDOFF_GITHUB_TOKEN: 'server-secret'
  }, { fetch: async () => ({ ok: true, status: 200, text: async () => '[]' }) });
  assert.equal(bridge.owner, 'owner');
  assert.equal(bridge.repo, 'repo');
});

test('lists branches and pull requests with bounded results', async () => {
  const bridge = new AIAgentHandoffBridge({
    owner: 'owner', repo: 'repo', token: 'test-token',
    fetch: fakeFetch(async url => url.includes('/branches')
      ? { status: 200, body: [{ name: 'main', protected: true, commit: { sha: 'abc' } }] }
      : { status: 200, body: [{ number: 12, title: 'Draft', draft: true, head: { ref: 'gantry/aria-demo' }, base: { ref: 'main' } }] })
  });
  const branches = await bridge.listBranches();
  const prs = await bridge.listPullRequests();
  assert.equal(branches[0].protected, true);
  assert.equal(prs[0].head, 'gantry/aria-demo');
});

test('reads repository file contents from a requested ref', async () => {
  const bridge = new AIAgentHandoffBridge({
    owner: 'owner', repo: 'repo', token: 'test-token',
    fetch: fakeFetch(async () => ({ status: 200, body: {
      type: 'file', encoding: 'base64', path: 'docs/example.txt',
      sha: 'blob-sha', size: 5, content: Buffer.from('hello').toString('base64')
    } }))
  });
  const file = await bridge.readFile('docs/example.txt', 'main');
  assert.equal(file.content, 'hello');
  assert.equal(file.sha, 'blob-sha');
});

test('decodes GitHub base64 file content containing wrapped whitespace', async () => {
  const wrapped = Buffer.from('hello from Aria').toString('base64').replace(/.{4}/g, 'test('rejects writes to branches outside the Aria development prefixes', async () => {\\n');
  const bridge = new AIAgentHandoffBridge({
    owner: 'owner', repo: 'repo', token: 'test-token',
    fetch: fakeFetch(async () => ({ status: 200, body: {
      type: 'file', encoding: 'base64', path: 'docs/wrapped.txt',
      sha: 'blob-sha', size: 15, content: wrapped
    } }))
  });
  const file = await bridge.readFile('docs/wrapped.txt', 'main');
  assert.equal(file.content, 'hello from Aria');
});

test('rejects writes to branches outside the Aria development prefixes', async () => {
  const bridge = new AIAgentHandoffBridge({
    owner: 'owner', repo: 'repo', token: 'test-token',
    fetch: async () => { throw new Error('network must not be called'); }
  });
  await assert.rejects(() => bridge.createDevelopmentBranch('main'), /restricted/);
  await assert.rejects(() => bridge.writeFileToDevelopmentBranch({
    branch: 'production', path: 'x.txt', content: 'x', message: 'x'
  }), /restricted/);
  await assert.rejects(() => bridge.createDraftPullRequest({
    title: 'Unsafe', head: 'feature/unrestricted'
  }), /restricted/);
});

test('creates a development branch from a verified base ref', async () => {
  const calls = [];
  const bridge = new AIAgentHandoffBridge({
    owner: 'owner', repo: 'repo', token: 'test-token',
    fetch: fakeFetch(async (url, options) => {
      calls.push({ url, options });
      if (url.endsWith('/git/ref/heads/main')) {
        return { status: 200, body: { object: { sha: 'base-sha' } } };
      }
      return { status: 201, body: { object: { sha: 'base-sha' } } };
    })
  });
  const result = await bridge.createDevelopmentBranch('gantry/aria-bridge-test', 'main');
  assert.equal(result.name, 'gantry/aria-bridge-test');
  assert.equal(calls.length, 2);
  assert.equal(JSON.parse(calls[1].options.body).ref, 'refs/heads/gantry/aria-bridge-test');
});

test('writes files only to approved development branches and creates draft PRs', async () => {
  const calls = [];
  const bridge = new AIAgentHandoffBridge({
    owner: 'owner', repo: 'repo', token: 'test-token',
    fetch: fakeFetch(async (url, options) => {
      calls.push({ url, options });
      if (url.endsWith('/pulls')) {
        return { status: 201, body: { number: 31, html_url: 'https://github.com/x/pull/31', draft: true } };
      }
      return { status: 200, body: { content: { path: 'docs/change.md', sha: 'blob' }, commit: { sha: 'commit' } } };
    })
  });
  const write = await bridge.writeFileToDevelopmentBranch({
    branch: 'handoff/aria-bridge-test',
    path: 'docs/change.md',
    content: '# Test',
    message: 'Add handoff test'
  });
  const pr = await bridge.createDraftPullRequest({
    title: 'Propose handoff change',
    body: 'Review this isolated change.',
    head: 'handoff/aria-bridge-test',
    base: 'main'
  });
  assert.equal(write.commitSha, 'commit');
  assert.equal(pr.number, 31);
  assert.equal(pr.draft, true);
  assert.equal(JSON.parse(calls[1].options.body).draft, true);
});

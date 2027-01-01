'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAriaGitHubTrustedExecutor } =
  require('../server/aria-github-trusted-executor');

function fakeBridge(calls) {
  return {
    readFile: async (...args) => { calls.push(['readFile', ...args]); return { content: 'file' }; },
    listBranches: async (...args) => { calls.push(['listBranches', ...args]); return []; },
    listPullRequests: async (...args) => { calls.push(['listPullRequests', ...args]); return []; },
    createDevelopmentBranch: async (...args) => { calls.push(['createDevelopmentBranch', ...args]); return { name: args[0] }; },
    writeFileToDevelopmentBranch: async (...args) => { calls.push(['writeFileToDevelopmentBranch', ...args]); return { commitSha: 'abc' }; },
    createDraftPullRequest: async (...args) => { calls.push(['createDraftPullRequest', ...args]); return { draft: true }; }
  };
}

test('requires a trusted bridge and complete bridge interface', () => {
  assert.throws(() => createAriaGitHubTrustedExecutor(), /trusted GitHub bridge/);
  assert.throws(() => createAriaGitHubTrustedExecutor({ bridge: {} }), /missing readFile/);
});

test('routes Aria read requests through the trusted bridge', async () => {
  const calls = [];
  const binder = createAriaGitHubTrustedExecutor({
    bridge: fakeBridge(calls),
    isWriteApproved: async () => false
  });
  const result = await binder.invoke('github.read_file', { path: 'README.md', ref: 'main' });
  assert.equal(result.ok, true);
  assert.equal(result.result.content, 'file');
  assert.deepEqual(calls[0], ['readFile', 'README.md', 'main']);
});

test('requires approval before invoking trusted write methods', async () => {
  const calls = [];
  const binder = createAriaGitHubTrustedExecutor({
    bridge: fakeBridge(calls),
    isWriteApproved: async () => false
  });
  const result = await binder.invoke('github.create_development_branch', {
    branch: 'gantry/aria-demo'
  });
  assert.equal(result.status, 'approval_required');
  assert.equal(calls.length, 0);
});

test('routes approved commits through the trusted bridge', async () => {
  const calls = [];
  const binder = createAriaGitHubTrustedExecutor({
    bridge: fakeBridge(calls),
    isWriteApproved: async () => true
  });
  const result = await binder.invoke('github.commit_file', {
    branch: 'gantry/aria-demo',
    path: 'docs/demo.md',
    content: 'approved',
    message: 'Add demo'
  });
  assert.equal(result.ok, true);
  assert.equal(result.result.commitSha, 'abc');
  assert.equal(calls[0][0], 'writeFileToDevelopmentBranch');
  assert.equal(calls[0][1].branch, 'gantry/aria-demo');
});

test('routes pull request creation only through draft bridge method', async () => {
  const calls = [];
  const binder = createAriaGitHubTrustedExecutor({
    bridge: fakeBridge(calls),
    isWriteApproved: async () => true
  });
  await binder.invoke('github.create_draft_pull_request', {
    head: 'gantry/aria-demo',
    title: 'Demo',
    body: 'Review me'
  });
  assert.equal(calls[0][0], 'createDraftPullRequest');
  assert.equal(calls[0][1].head, 'gantry/aria-demo');
});

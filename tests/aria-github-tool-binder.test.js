'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  TOOL_NAMES,
  createAriaGitHubToolBinder,
  validateToolInput
} = require('../server/aria-github-tool-binder');

test('exposes a bounded GitHub tool catalog without credentials', () => {
  assert.deepEqual(TOOL_NAMES, [
    'github.read_file',
    'github.list_branches',
    'github.list_pull_requests',
    'github.create_development_branch',
    'github.commit_file',
    'github.create_draft_pull_request'
  ]);
  assert.throws(() => createAriaGitHubToolBinder(), /trusted host executor/);
});

test('validates repository reads and branch names before delegating', () => {
  assert.deepEqual(validateToolInput('github.read_file', { path: 'README.md' }), {
    path: 'README.md', ref: 'main'
  });
  assert.throws(() => validateToolInput('github.commit_file', {
    branch: 'main', path: 'x.txt', content: 'x', message: 'x'
  }), /gantry\/aria/);
  assert.throws(() => validateToolInput('github.read_file', { path: '../secrets' }), /file path is invalid/);
});

test('blocks repository writes until founder approval is supplied', async () => {
  const calls = [];
  const binder = createAriaGitHubToolBinder({
    execute: async (...args) => { calls.push(args); return { number: 1 }; },
    isWriteApproved: async () => false
  });
  const result = await binder.invoke('github.create_development_branch', {
    branch: 'gantry/aria-test'
  });
  assert.equal(result.status, 'approval_required');
  assert.equal(calls.length, 0);
});

test('delegates approved operations to trusted host without passing credentials to Aria', async () => {
  const calls = [];
  const binder = createAriaGitHubToolBinder({
    execute: async (...args) => { calls.push(args); return { sha: 'commit-sha' }; },
    isWriteApproved: async ({ tool }) => tool === 'github.commit_file'
  });
  const result = await binder.invoke('github.commit_file', {
    branch: 'gantry/aria-ui-task',
    path: 'docs/aria-work.md',
    content: 'Approved development notes.',
    message: 'Add Aria work notes'
  }, { taskId: 'task-123' });
  assert.equal(result.ok, true);
  assert.equal(result.result.sha, 'commit-sha');
  assert.equal(calls[0][0], 'github.commit_file');
  assert.equal(calls[0][2].actor, 'aria');
  assert.equal(calls[0][2].context.taskId, 'task-123');
  assert.equal(Object.hasOwn(binder, 'token'), false);
});

test('draft pull request operation is explicitly marked draft-only', async () => {
  let metadata;
  const binder = createAriaGitHubToolBinder({
    execute: async (_name, _args, context) => { metadata = context; return { draft: true }; },
    isWriteApproved: async () => true
  });
  await binder.invoke('github.create_draft_pull_request', {
    head: 'gantry/aria-ui-task',
    title: 'Aria UI task',
    body: 'Review required.'
  });
  assert.equal(metadata.draftOnly, true);
});

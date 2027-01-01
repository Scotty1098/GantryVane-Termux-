'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAriaProposalCheckRunner } = require('../server/aria-proposal-check-runner');

const proposal = Object.freeze({
  proposalId: 'change-sandbox-1',
  branch: 'gantry/aria-sandbox-test',
  path: 'server/example.js',
  content: 'module.exports = true;',
  author: 'grok-reviewer'
});

test('passes staged source to the isolated executor with restrictive settings', async () => {
  let request;
  const run = createAriaProposalCheckRunner({
    executeInSandbox: async input => {
      request = input;
      return { passed: true, summary: 'All checks passed.', checks: ['syntax', 'unit'], sandboxId: 'sandbox-1' };
    }
  });
  const result = await run(proposal);
  assert.equal(result.passed, true);
  assert.equal(request.network, 'disabled');
  assert.equal(request.credentials, 'none');
  assert.equal(request.filesystem, 'ephemeral');
  assert.equal(request.files[0].content, proposal.content);
  assert.equal(request.resourceLimits.memoryMb, 1024);
  assert.equal(result.sandboxId, 'sandbox-1');
});

test('does not convert a failed sandbox result into a pass', async () => {
  const run = createAriaProposalCheckRunner({
    executeInSandbox: async () => ({ passed: false, summary: 'Unit tests failed.' })
  });
  const result = await run(proposal);
  assert.equal(result.passed, false);
  assert.equal(result.summary, 'Unit tests failed.');
});

test('rejects unsafe proposal paths and invalid runner configuration', async () => {
  assert.throws(() => createAriaProposalCheckRunner(), /sandbox executor/);
  const run = createAriaProposalCheckRunner({ executeInSandbox: async () => ({ passed: true }) });
  await assert.rejects(run({ ...proposal, path: '../outside.js' }), /path is invalid/);
});

test('aborts the sandbox request when its time budget expires', async () => {
  let signal;
  const run = createAriaProposalCheckRunner({
    timeoutMs: 1000,
    executeInSandbox: input => {
      signal = input.signal;
      return new Promise(() => {});
    }
  });
  await assert.rejects(run(proposal), /timed out/);
  assert.equal(signal.aborted, true);
});

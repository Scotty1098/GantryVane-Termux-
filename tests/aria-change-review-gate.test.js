'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAriaChangeReviewGate } = require('../server/aria-change-review-gate');

function proposal(gate, id = 'change-demo-1') {
  return gate.propose({
    id,
    branch: 'gantry/aria-review-demo',
    path: 'server/example.js',
    content: 'module.exports = true;\n',
    message: 'Add reviewed example'
  });
}

test('requires distinct specialist approvals before founder approval', () => {
  const gate = createAriaChangeReviewGate();
  proposal(gate);
  gate.recordReview('change-demo-1', {
    reviewer: 'grok-reviewer', verdict: 'approve', summary: 'Looks correct.'
  });
  assert.equal(gate.prepareApproval('change-demo-1').status, 'reviews_incomplete');
  assert.throws(() => gate.recordReview('change-demo-1', {
    reviewer: 'grok-reviewer', verdict: 'approve', summary: 'Duplicate review.'
  }), /already reviewed/);
  gate.recordReview('change-demo-1', {
    reviewer: 'gemini-analyst', verdict: 'approve', summary: 'Independent review passed.'
  });
  assert.equal(gate.prepareApproval('change-demo-1').ok, true);
  assert.equal(gate.get('change-demo-1').status, 'ready_for_approval');
});

test('blocks founder application when any reviewer requests changes', () => {
  const gate = createAriaChangeReviewGate();
  proposal(gate);
  gate.recordReview('change-demo-1', {
    reviewer: 'grok-reviewer', verdict: 'approve', summary: 'Good.'
  });
  gate.recordReview('change-demo-1', {
    reviewer: 'gemini-analyst', verdict: 'request_changes',
    summary: 'Fix the error path.', findings: ['Error path is not covered.']
  });
  assert.equal(gate.prepareApproval('change-demo-1').status, 'changes_requested');
});

test('does not call the write executor without explicit founder approval', async () => {
  let writes = 0;
  const gate = createAriaChangeReviewGate({
    executeApprovedChange: async () => { writes += 1; return { commit: 'abc' }; }
  });
  proposal(gate);
  gate.recordReview('change-demo-1', { reviewer: 'one', verdict: 'approve', summary: 'Pass.' });
  gate.recordReview('change-demo-1', { reviewer: 'two', verdict: 'approve', summary: 'Pass.' });
  gate.prepareApproval('change-demo-1');
  const result = await gate.approveAndApply('change-demo-1', { approvedBy: 'founder' });
  assert.equal(result.status, 'explicit_founder_approval_required');
  assert.equal(writes, 0);
});

test('applies only after explicit approval and passes the staged patch to trusted host', async () => {
  let payload;
  const gate = createAriaChangeReviewGate({
    executeApprovedChange: async input => { payload = input; return { commit: 'commit-123' }; }
  });
  proposal(gate);
  gate.recordReview('change-demo-1', { reviewer: 'one', verdict: 'approve', summary: 'Pass.' });
  gate.recordReview('change-demo-1', { reviewer: 'two', verdict: 'approve', summary: 'Pass.' });
  gate.prepareApproval('change-demo-1');
  const result = await gate.approveAndApply('change-demo-1', {
    approvedBy: 'founder', explicitApproval: true
  });
  assert.equal(result.status, 'applied');
  assert.equal(payload.path, 'server/example.js');
  assert.equal(payload.approvedBy, 'founder');
});

test('failed writes are not marked applied and require fresh approval', async () => {
  const gate = createAriaChangeReviewGate({
    executeApprovedChange: async () => { throw new Error('write denied'); }
  });
  proposal(gate);
  gate.recordReview('change-demo-1', { reviewer: 'one', verdict: 'approve', summary: 'Pass.' });
  gate.recordReview('change-demo-1', { reviewer: 'two', verdict: 'approve', summary: 'Pass.' });
  gate.prepareApproval('change-demo-1');
  const result = await gate.approveAndApply('change-demo-1', {
    approvedBy: 'founder', explicitApproval: true
  });
  assert.equal(result.status, 'apply_failed');
  assert.equal(gate.get('change-demo-1').status, 'ready_for_approval');
});

test('rejects paths outside isolated Aria development branches', () => {
  const gate = createAriaChangeReviewGate();
  assert.throws(() => gate.propose({
    id: 'change-demo-2', branch: 'main', path: 'server/example.js',
    content: 'x', message: 'No'
  }), /isolated Aria/);
});

test('only registered specialist agents can stage attributed patches', () => {
  const gate = createAriaChangeReviewGate({
    authorizedAgentIds: ['grok-reviewer', 'gemini-analyst']
  });
  const denied = gate.stageAgentPatch({
    agentId: 'unknown-agent',
    branch: 'gantry/aria-review-demo',
    path: 'server/example.js',
    content: 'module.exports = false;',
    message: 'Untrusted patch'
  });
  assert.equal(denied.status, 'agent_not_authorized_to_propose');
  const accepted = gate.stageAgentPatch({
    agentId: 'grok-reviewer',
    branch: 'gantry/aria-review-demo',
    path: 'server/example.js',
    content: 'module.exports = true;',
    message: 'Specialist patch'
  });
  assert.equal(accepted.ok, true);
  assert.equal(accepted.proposal.author, 'grok-reviewer');
});

test('detects competing patches to the same branch and file and blocks approval', () => {
  const gate = createAriaChangeReviewGate({
    authorizedAgentIds: ['grok-reviewer', 'gemini-analyst']
  });
  const first = gate.stageAgentPatch({
    agentId: 'grok-reviewer', id: 'change-review-a',
    branch: 'gantry/aria-review-demo', path: 'server/example.js',
    content: 'module.exports = true;', message: 'First implementation'
  });
  const second = gate.stageAgentPatch({
    agentId: 'gemini-analyst', id: 'change-review-b',
    branch: 'gantry/aria-review-demo', path: 'server/example.js',
    content: 'module.exports = false;', message: 'Alternative implementation'
  });
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  const conflicts = gate.detectConflicts(first.proposal.id);
  assert.equal(conflicts.hasConflicts, true);
  assert.equal(conflicts.conflicts[0].proposalId, second.proposal.id);
  gate.recordReview(first.proposal.id, { reviewer: 'reviewer-one', verdict: 'approve', summary: 'Reviewed.' });
  gate.recordReview(first.proposal.id, { reviewer: 'reviewer-two', verdict: 'approve', summary: 'Reviewed.' });
  assert.equal(gate.prepareApproval(first.proposal.id).status, 'proposal_conflict');
});

test('compares alternative proposals with stable content hashes and attribution', () => {
  const gate = createAriaChangeReviewGate({
    authorizedAgentIds: ['grok-reviewer', 'gemini-analyst']
  });
  gate.stageAgentPatch({
    agentId: 'grok-reviewer', id: 'change-review-c',
    branch: 'gantry/aria-review-demo', path: 'server/a.js',
    content: 'module.exports = 1;', message: 'Candidate A'
  });
  gate.stageAgentPatch({
    agentId: 'gemini-analyst', id: 'change-review-d',
    branch: 'gantry/aria-review-demo', path: 'server/b.js',
    content: 'module.exports = 2;', message: 'Candidate B'
  });
  const comparison = gate.compareProposals(['change-review-c', 'change-review-d']);
  assert.equal(comparison.ok, true);
  assert.equal(comparison.sameTarget, false);
  assert.equal(comparison.proposals[0].author, 'grok-reviewer');
  assert.match(comparison.proposals[0].contentHash, /^[a-f0-9]{64}$/);
});

test('requires configured code checks to pass before approval can be prepared', async () => {
  let checked = null;
  const gate = createAriaChangeReviewGate({
    runProposalChecks: async input => {
      checked = input;
      return { passed: true, summary: 'Syntax and unit checks passed.', checks: ['node --check', 'node --test'] };
    }
  });
  proposal(gate, 'change-checks-1');
  gate.recordReview('change-checks-1', { reviewer: 'one', verdict: 'approve', summary: 'Reviewed.' });
  gate.recordReview('change-checks-1', { reviewer: 'two', verdict: 'approve', summary: 'Reviewed.' });
  assert.equal(gate.prepareApproval('change-checks-1').status, 'checks_required_or_failed');
  const result = await gate.runChecks('change-checks-1');
  assert.equal(result.status, 'checks_passed');
  assert.equal(checked.path, 'server/example.js');
  assert.equal(gate.prepareApproval('change-checks-1').ok, true);
  assert.deepEqual(gate.get('change-checks-1').checks.checks, ['node --check', 'node --test']);
});

test('blocks approval when trusted code checks fail', async () => {
  const gate = createAriaChangeReviewGate({
    runProposalChecks: async () => ({ passed: false, summary: 'Tests failed.', checks: ['node --test: failed'] })
  });
  proposal(gate, 'change-checks-2');
  gate.recordReview('change-checks-2', { reviewer: 'one', verdict: 'approve', summary: 'Reviewed.' });
  gate.recordReview('change-checks-2', { reviewer: 'two', verdict: 'approve', summary: 'Reviewed.' });
  assert.equal((await gate.runChecks('change-checks-2')).status, 'checks_failed');
  assert.equal(gate.prepareApproval('change-checks-2').status, 'checks_required_or_failed');
});

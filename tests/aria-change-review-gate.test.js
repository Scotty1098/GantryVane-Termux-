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

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizePlan, getRunnableSteps, summarizePlan } = require('../server/aria-task-planner');

test('normalizes valid plans and promotes high-risk steps to approval-required', () => {
  const plan = normalizePlan({
    goal: 'Prepare a release',
    steps: [
      { id: 'review', title: 'Review changes', description: 'Review all proposed changes.' },
      { id: 'deploy', title: 'Deploy', description: 'Deploy the approved build.', dependsOn: ['review'], risk: 'high' }
    ]
  });
  assert.equal(plan.steps[0].status, 'pending');
  assert.equal(plan.steps[1].requiresApproval, true);
  assert.deepEqual(getRunnableSteps(plan), ['review']);
  assert.deepEqual(summarizePlan(plan).approvalRequiredStepIds, ['deploy']);
});

test('reports newly runnable steps when dependencies complete', () => {
  const plan = normalizePlan({
    goal: 'Run a staged check',
    steps: [
      { id: 'inspect', title: 'Inspect', description: 'Inspect the change.' },
      { id: 'test', title: 'Test', description: 'Run tests.', dependsOn: ['inspect'] },
      { id: 'review', title: 'Review', description: 'Review results.', dependsOn: ['test'] }
    ]
  });
  assert.deepEqual(getRunnableSteps(plan, ['inspect']), ['test']);
  assert.deepEqual(getRunnableSteps(plan, ['inspect', 'test']), ['review']);
});

test('rejects unknown dependencies, cycles, duplicate IDs, and invalid risk', () => {
  assert.throws(() => normalizePlan({
    goal: 'bad',
    steps: [{ id: 'a', title: 'A', description: 'A step', dependsOn: ['missing'] }]
  }), /unknown dependency/);
  assert.throws(() => normalizePlan({
    goal: 'cycle',
    steps: [
      { id: 'a', title: 'A', description: 'A step', dependsOn: ['b'] },
      { id: 'b', title: 'B', description: 'B step', dependsOn: ['a'] }
    ]
  }), /cycle/);
  assert.throws(() => normalizePlan({
    goal: 'duplicate',
    steps: [
      { id: 'a', title: 'A', description: 'A step' },
      { id: 'a', title: 'Again', description: 'Duplicate step' }
    ]
  }), /duplicate/);
  assert.throws(() => normalizePlan({
    goal: 'risk',
    steps: [{ id: 'a', title: 'A', description: 'A step', risk: 'critical' }]
  }), /risk/);
});

test('rejects oversized plans and malformed task descriptions', () => {
  assert.throws(() => normalizePlan({
    goal: 'too many',
    steps: Array.from({ length: 25 }, (_, index) => ({
      id: 'step-' + index, title: 'Step ' + index, description: 'Description'
    }))
  }), /1 to 24/);
  assert.throws(() => normalizePlan({ goal: ' ', steps: [{ id: 'a', title: 'A', description: 'A' }] }), /goal/);
});

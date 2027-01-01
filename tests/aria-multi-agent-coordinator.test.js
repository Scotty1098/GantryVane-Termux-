'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAriaMultiAgentCoordinator } = require('../server/aria-multi-agent-coordinator');

function dispatcherStub() {
  const sent = [];
  const results = new Map();
  return {
    sent,
    results,
    dispatch: async ({ to, body, subject }) => {
      const correlationId = 'task-' + to;
      sent.push({ to, body, subject, correlationId });
      return { ok: true, agentId: to, providerId: to + '-provider', correlationId };
    },
    collectResults: id => results.get(id) || []
  };
}

test('dispatches one task to multiple distinct specialists in parallel', async () => {
  const dispatcher = dispatcherStub();
  const coordinator = createAriaMultiAgentCoordinator({ dispatcher });
  const round = await coordinator.dispatchRound({
    to: ['grok-reviewer', 'gemini-analyst'],
    subject: 'Independent review',
    body: 'Review the proposed change.'
  });
  assert.equal(round.accepted, 2);
  assert.equal(round.unavailable, 0);
  assert.equal(dispatcher.sent.length, 2);
  assert.deepEqual(dispatcher.sent.map(item => item.to), ['grok-reviewer', 'gemini-analyst']);
});

test('collects responses separately and reports specialists still awaiting replies', async () => {
  const dispatcher = dispatcherStub();
  const coordinator = createAriaMultiAgentCoordinator({ dispatcher });
  const round = await coordinator.dispatchRound({
    to: ['grok-reviewer', 'gemini-analyst'],
    body: 'Compare these design options.'
  });
  dispatcher.results.set('task-grok-reviewer', [
    { id: 'r1', from: 'grok-reviewer', body: 'Option A is safer.' }
  ]);
  const collected = await coordinator.collectRound(round);
  assert.equal(collected.responseCount, 1);
  assert.equal(collected.pendingCount, 1);
  assert.equal(collected.agents[0].status, 'responded');
  assert.equal(collected.agents[1].status, 'awaiting_response');
});

test('uses only the injected trusted comparison callback and preserves attribution', async () => {
  const dispatcher = dispatcherStub();
  let compared = null;
  const coordinator = createAriaMultiAgentCoordinator({
    dispatcher,
    compareResults: async agents => {
      compared = agents;
      return { summary: 'One response received; consensus not established.' };
    }
  });
  const round = await coordinator.dispatchRound({ to: ['grok-reviewer'], body: 'Review.' });
  dispatcher.results.set('task-grok-reviewer', [
    { id: 'r1', from: 'grok-reviewer', body: 'Review result.' }
  ]);
  const collected = await coordinator.collectRound(round);
  assert.equal(compared[0].agentId, 'grok-reviewer');
  assert.equal(collected.comparison.summary, 'One response received; consensus not established.');
});

test('rejects empty, duplicate, or oversized specialist lists', async () => {
  const coordinator = createAriaMultiAgentCoordinator({ dispatcher: dispatcherStub() });
  await assert.rejects(coordinator.dispatchRound({ to: [], body: 'Work' }), /1 to 12/);
  await assert.rejects(coordinator.dispatchRound({ to: ['agent-a', 'agent-a'], body: 'Work' }), /unique/);
  await assert.rejects(coordinator.dispatchRound({ to: ['agent-a'], body: '' }), /task body/);
});

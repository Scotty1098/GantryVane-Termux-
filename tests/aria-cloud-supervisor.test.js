'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAriaCloudSupervisor } = require('../server/aria-cloud-supervisor');

function fakeTimers() {
  const timers = [];
  return {
    timers,
    setTimer(fn, ms) { const item = { fn, ms, cleared: false, unref() {} }; timers.push(item); return item; },
    clearTimer(item) { if (item) item.cleared = true; }
  };
}

test('supervisor stays disabled unless explicitly enabled', () => {
  const supervisor = createAriaCloudSupervisor({ createWorker: () => ({ start() {}, stop() {}, status() { return {}; } }) });
  assert.equal(supervisor.start().status, 'disabled_by_configuration');
});

test('supervisor starts worker once and clears health timer on stop', () => {
  const timers = fakeTimers();
  let starts = 0;
  let stops = 0;
  const supervisor = createAriaCloudSupervisor({
    enabled: true, createWorker: () => ({
      start() { starts++; return { status: 'running' }; },
      stop() { stops++; },
      status() { return { running: true, health: 'healthy' }; }
    }),
    setTimer: timers.setTimer, clearTimer: timers.clearTimer
  });
  supervisor.start();
  supervisor.start();
  assert.equal(starts, 1);
  const healthTimer = timers.timers[0];
  supervisor.stop();
  assert.equal(stops, 1);
  assert.equal(healthTimer.cleared, true);
  assert.equal(supervisor.status().status, 'stopped');
});

test('supervisor schedules a bounded restart when worker becomes unhealthy', () => {
  const timers = fakeTimers();
  let generation = 0;
  const supervisor = createAriaCloudSupervisor({
    enabled: true, restartDelayMs: 2500,
    createWorker: () => {
      const id = ++generation;
      return {
        start() { return { status: 'running' }; },
        stop() {},
        status() { return id === 1 ? { running: false, health: 'stopped' } : { running: true, health: 'healthy' }; }
      };
    },
    setTimer: timers.setTimer, clearTimer: timers.clearTimer
  });
  supervisor.start();
  supervisor.check();
  assert.equal(supervisor.status().status, 'recovering');
  const restart = timers.timers.find(item => item.ms === 2500);
  assert.ok(restart);
  restart.fn();
  assert.equal(generation, 2);
  assert.equal(supervisor.status().status, 'supervising');
  supervisor.stop();
});

test('supervisor handles worker factory failures and can retry', () => {
  const timers = fakeTimers();
  let attempts = 0;
  const supervisor = createAriaCloudSupervisor({
    enabled: true,
    createWorker: () => {
      attempts++;
      if (attempts === 1) throw new TypeError('private error');
      return { start() {}, stop() {}, status() { return { running: true, health: 'healthy' }; } };
    },
    setTimer: timers.setTimer, clearTimer: timers.clearTimer
  });
  supervisor.start();
  assert.equal(supervisor.status().status, 'recovering');
  const retry = timers.timers.find(item => item.ms === 5000);
  retry.fn();
  assert.equal(supervisor.status().status, 'supervising');
  assert.equal(supervisor.status().lastSupervisorError, 'TypeError');
  supervisor.stop();
});

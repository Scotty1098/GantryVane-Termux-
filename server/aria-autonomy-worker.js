'use strict';

/**
 * Cloud-side Aria autonomy worker.
 *
 * Runs independently of the Android app lifecycle. The host supplies a model
 * runner and a durable message store. The worker never performs unregistered
 * tools, production writes, deployments, merges, or external actions itself.
 */
function createAriaAutonomyWorker({
  store,
  runAgentTurn,
  enabled = false,
  intervalMs = 5000,
  batchSize = 3,
  onEvent = () => {}
} = {}) {
  if (!store || typeof store.listInbox !== 'function' ||
      typeof store.claim !== 'function' || typeof store.complete !== 'function') {
    throw new TypeError('durable agent message store is required');
  }
  if (typeof runAgentTurn !== 'function') {
    throw new TypeError('host model runner is required');
  }
  const tickMs = Number.isInteger(intervalMs) ? Math.min(Math.max(intervalMs, 1000), 60000) : 5000;
  const batch = Number.isInteger(batchSize) ? Math.min(Math.max(batchSize, 1), 10) : 3;
  let running = false;
  let timer = null;
  let inFlight = false;
  let lastTickAt = null;
  let processed = 0;
  let failures = 0;

  async function tick() {
    if ((!running && !enabled) || inFlight) return;
    inFlight = true;
    lastTickAt = new Date().toISOString();
    try {
      const pending = store.listInbox('aria', { status: 'pending', limit: batch });
      for (const item of pending) {
        const claimed = store.claim(item.id, 'aria');
        if (!claimed) continue;
        try {
          const result = await runAgentTurn(claimed, Object.freeze({
            agentId: 'aria',
            autonomyMode: 'background',
            toolsMustBeRegistered: true,
            requireApprovalForExternalWrites: true
          }));
          store.complete(item.id, 'aria');
          const resultSummary = summarize(result);
          if (claimed.from && typeof store.enqueue === 'function') {
            store.enqueue({
              from: 'aria',
              to: claimed.from,
              kind: 'result',
              subject: 'Aria task completed',
              body: resultSummary,
              attachments: [],
              correlationId: claimed.correlationId || item.id
            });
          }
          processed += 1;
          await onEvent({ type: 'task_completed', messageId: item.id, resultSummary });
        } catch (error) {
          failures += 1;
          store.complete(item.id, 'aria', {
            failed: true,
            errorCode: safeErrorCode(error)
          });
          if (claimed.from && typeof store.enqueue === 'function') {
            store.enqueue({
              from: 'aria',
              to: claimed.from,
              kind: 'result',
              subject: 'Aria task failed',
              body: 'Task could not be completed. Error code: ' + safeErrorCode(error),
              attachments: [],
              correlationId: claimed.correlationId || item.id
            });
          }
          await onEvent({ type: 'task_failed', messageId: item.id, errorCode: safeErrorCode(error) });
        }
      }
    } catch (error) {
      failures += 1;
      await onEvent({ type: 'worker_error', errorCode: safeErrorCode(error) });
    } finally {
      inFlight = false;
    }
  }

  function schedule() {
    if (!running) return;
    timer = setTimeout(async () => {
      timer = null;
      await tick();
      schedule();
    }, tickMs);
    if (timer && typeof timer.unref === 'function') timer.unref();
  }

  function start() {
    if (!enabled) return { running: false, status: 'disabled_by_configuration' };
    if (running) return status();
    running = true;
    void tick().finally(schedule);
    return status();
  }

  function stop() {
    running = false;
    if (timer) clearTimeout(timer);
    timer = null;
    return status();
  }

  function status() {
    return Object.freeze({
      running,
      status: running ? 'running' : enabled ? 'stopped' : 'disabled_by_configuration',
      mode: 'cloud_worker',
      intervalMs: tickMs,
      batchSize: batch,
      inFlight,
      lastTickAt,
      processed,
      failures
    });
  }

  return Object.freeze({ start, stop, tick, status });
}

function safeErrorCode(error) {
  const name = error && typeof error.name === 'string' ? error.name : 'AgentError';
  return name.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80) || 'AgentError';
}

function summarize(value) {
  if (typeof value === 'string') return value.slice(0, 240);
  if (value && typeof value.summary === 'string') return value.summary.slice(0, 240);
  return 'Task processed';
}

module.exports = { createAriaAutonomyWorker };

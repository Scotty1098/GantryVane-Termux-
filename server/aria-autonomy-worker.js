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
  agentId = 'aria',
  runAgentTurn,
  enabled = false,
  intervalMs = 5000,
  batchSize = 3,
  acceptedKinds = ['task', 'question'],
  maxBackoffMs = 300000,
  onEvent = () => {},
  setTimer = setTimeout,
  clearTimer = clearTimeout
} = {}) {
  if (!store || typeof store.listInbox !== 'function' ||
      typeof store.claim !== 'function' || typeof store.complete !== 'function') {
    throw new TypeError('durable agent message store is required');
  }
  if (typeof runAgentTurn !== 'function') throw new TypeError('host model runner is required');
  if (typeof setTimer !== 'function' || typeof clearTimer !== 'function') {
    throw new TypeError('timer functions are required');
  }
  const tickMs = Number.isInteger(intervalMs) ? Math.min(Math.max(intervalMs, 1000), 60000) : 5000;
  const batch = Number.isInteger(batchSize) ? Math.min(Math.max(batchSize, 1), 10) : 3;
  if (!Array.isArray(acceptedKinds) || acceptedKinds.some(kind => !['task', 'question'].includes(kind))) {
    throw new TypeError('acceptedKinds must contain only task or question');
  }
  const accepted = new Set(acceptedKinds);
  const backoffCap = Number.isInteger(maxBackoffMs) ? Math.min(Math.max(maxBackoffMs, tickMs), 900000) : 300000;
  let running = false;
  let timer = null;
  let inFlight = false;
  let lastTickAt = null;
  let lastSuccessAt = null;
  let lastErrorCode = null;
  let consecutiveTickFailures = 0;
  let processed = 0;
  let failures = 0;

  async function emit(event) {
    try { await onEvent(event); } catch (_) { /* telemetry must not crash the worker */ }
  }

  async function tick() {
    if ((!running && !enabled) || inFlight) return;
    inFlight = true;
    lastTickAt = new Date().toISOString();
    try {
      const pending = store.listInbox(agentId, { status: 'pending', limit: Math.min(batch * 5, 50) })
        .filter(item => accepted.has(item.kind || 'task')).slice(0, batch);
      for (const item of pending) {
        const claimed = store.claim(item.id, agentId);
        if (!claimed) continue;
        try {
          const userId = typeof claimed.from === 'string' && claimed.from.startsWith('user-')
            ? claimed.from.slice(5) : null;
          const result = await runAgentTurn(claimed, Object.freeze({
            agentId,
            userId,
            autonomyMode: 'background',
            toolsMustBeRegistered: true,
            requireApprovalForExternalWrites: true
          }));
          store.complete(item.id, agentId);
          const resultSummary = summarize(result);
          if (claimed.from && typeof store.enqueue === 'function') {
            store.enqueue({
              from: agentId, to: claimed.from, kind: 'result',
              subject: 'Aria task completed', body: resultSummary,
              attachments: [], correlationId: claimed.correlationId || item.id
            });
          }
          processed += 1;
          await emit({ type: 'task_completed', messageId: item.id, resultSummary });
        } catch (error) {
          failures += 1;
          const errorCode = safeErrorCode(error);
          store.complete(item.id, agentId, { failed: true, errorCode });
          if (claimed.from && typeof store.enqueue === 'function') {
            store.enqueue({
              from: agentId, to: claimed.from, kind: 'result',
              subject: 'Aria task failed',
              body: 'Task could not be completed. Error code: ' + errorCode,
              attachments: [], correlationId: claimed.correlationId || item.id
            });
          }
          await emit({ type: 'task_failed', messageId: item.id, errorCode });
        }
      }
      consecutiveTickFailures = 0;
      lastErrorCode = null;
      lastSuccessAt = new Date().toISOString();
    } catch (error) {
      failures += 1;
      consecutiveTickFailures += 1;
      lastErrorCode = safeErrorCode(error);
      await emit({ type: 'worker_error', errorCode: lastErrorCode, consecutiveFailures: consecutiveTickFailures });
    } finally {
      inFlight = false;
    }
  }

  function nextDelay() {
    return Math.min(tickMs * Math.pow(2, Math.min(consecutiveTickFailures, 10)), backoffCap);
  }

  function schedule() {
    if (!running || timer !== null) return;
    timer = setTimer(async () => {
      timer = null;
      await tick();
      schedule();
    }, nextDelay());
    if (timer && typeof timer.unref === 'function') timer.unref();
  }

  function start() {
    if (!enabled) return status();
    if (running) return status();
    running = true;
    void tick().then(schedule, error => {
      // tick is designed not to reject; this final guard protects the scheduler.
      failures += 1;
      consecutiveTickFailures += 1;
      lastErrorCode = safeErrorCode(error);
      schedule();
    });
    return status();
  }

  function stop() {
    running = false;
    if (timer !== null) clearTimer(timer);
    timer = null;
    return status();
  }

  function status() {
    const health = !enabled ? 'disabled'
      : consecutiveTickFailures > 0 ? 'degraded' : inFlight ? 'busy' : 'healthy';
    return Object.freeze({
      agentId, running, status: running ? 'running' : enabled ? 'stopped' : 'disabled_by_configuration',
      health, mode: 'cloud_worker', intervalMs: tickMs, nextDelayMs: nextDelay(),
      batchSize: batch, inFlight, lastTickAt, lastSuccessAt, lastErrorCode,
      consecutiveTickFailures, processed, failures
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

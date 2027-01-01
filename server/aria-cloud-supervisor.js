'use strict';

/**
 * In-process supervisor for an Aria cloud worker.
 *
 * This supervises a worker inside an already-running host process. It is not
 * a process manager, durable scheduler, or replacement for platform health
 * checks. The deployment platform must still restart crashed host processes.
 */
function createAriaCloudSupervisor({
  createWorker,
  enabled = false,
  healthCheckIntervalMs = 15000,
  unhealthyAfterMs = 90000,
  restartDelayMs = 5000,
  setTimer = setInterval,
  clearTimer = clearInterval,
  onEvent = () => {}
} = {}) {
  if (typeof createWorker !== 'function') throw new TypeError('worker factory is required');
  if (typeof setTimer !== 'function' || typeof clearTimer !== 'function') throw new TypeError('timer functions are required');
  const checkMs = clamp(healthCheckIntervalMs, 1000, 60000, 15000);
  const staleMs = clamp(unhealthyAfterMs, checkMs * 2, 900000, 90000);
  const restartMs = clamp(restartDelayMs, 1000, 300000, 5000);
  let worker = null;
  let timer = null;
  let restartTimer = null;
  let started = false;
  let stopping = false;
  let restartCount = 0;
  let lastHealthCheckAt = null;
  let lastSupervisorError = null;

  function emit(event) {
    try { Promise.resolve(onEvent(event)).catch(() => {}); } catch (_) {}
  }

  function buildWorker() {
    const candidate = createWorker();
    if (!candidate || typeof candidate.start !== 'function' ||
        typeof candidate.stop !== 'function' || typeof candidate.status !== 'function') {
      throw new TypeError('worker factory returned an invalid worker');
    }
    return candidate;
  }

  function startWorker() {
    try {
      worker = buildWorker();
      const state = worker.start();
      lastSupervisorError = null;
      emit({ type: 'worker_started', restartCount, workerStatus: state && state.status });
      return true;
    } catch (error) {
      worker = null;
      lastSupervisorError = safeCode(error);
      emit({ type: 'worker_start_failed', errorCode: lastSupervisorError });
      return false;
    }
  }

  function scheduleRestart() {
    if (!started || stopping || restartTimer !== null) return;
    restartTimer = setTimer(() => {
      restartTimer = null;
      if (!started || stopping) return;
      restartCount += 1;
      startWorker();
    }, restartMs);
  }

  function check() {
    if (!started || stopping || !worker) return status();
    lastHealthCheckAt = new Date().toISOString();
    let snapshot;
    try {
      snapshot = worker.status();
      const lastSuccess = snapshot && snapshot.lastSuccessAt ? Date.parse(snapshot.lastSuccessAt) : NaN;
      const stale = Number.isFinite(lastSuccess) && Date.now() - lastSuccess > staleMs;
      const failed = !snapshot || snapshot.running === false || snapshot.health === 'degraded' || stale;
      if (failed) {
        emit({ type: 'worker_unhealthy', reason: stale ? 'heartbeat_stale' : 'worker_not_healthy' });
        try { worker.stop(); } catch (_) {}
        worker = null;
        scheduleRestart();
      }
    } catch (error) {
      lastSupervisorError = safeCode(error);
      try { worker.stop(); } catch (_) {}
      worker = null;
      emit({ type: 'health_check_failed', errorCode: lastSupervisorError });
      scheduleRestart();
    }
    return status();
  }

  function start() {
    if (!enabled) return status();
    if (started) return status();
    started = true;
    stopping = false;
    if (startWorker()) {
      timer = setTimer(check, checkMs);
      if (timer && typeof timer.unref === 'function') timer.unref();
    } else {
      scheduleRestart();
    }
    return status();
  }

  function stop() {
    stopping = true;
    started = false;
    if (timer !== null) clearTimer(timer);
    if (restartTimer !== null) clearTimer(restartTimer);
    timer = null;
    restartTimer = null;
    if (worker) {
      try { worker.stop(); } catch (_) {}
    }
    worker = null;
    emit({ type: 'supervisor_stopped' });
    return status();
  }

  function status() {
    let workerStatus = null;
    try { workerStatus = worker ? worker.status() : null; } catch (_) {}
    return Object.freeze({
      enabled, started, status: !enabled ? 'disabled_by_configuration' : started ? (worker ? 'supervising' : 'recovering') : 'stopped',
      restartCount, lastHealthCheckAt, lastSupervisorError, worker: workerStatus
    });
  }

  return Object.freeze({ start, stop, check, status });
}

function clamp(value, min, max, fallback) {
  return Number.isInteger(value) ? Math.min(Math.max(value, min), max) : fallback;
}

function safeCode(error) {
  const name = error && typeof error.name === 'string' ? error.name : 'SupervisorError';
  return name.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80) || 'SupervisorError';
}

module.exports = { createAriaCloudSupervisor };

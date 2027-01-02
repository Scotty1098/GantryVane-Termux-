"use strict";

/**
 * GANTRY World Compute Scheduler — isolated prototype.
 * In-memory control-plane logic only. It does not launch containers, execute
 * code, provision cloud resources, or persist state. Production adapters must
 * authenticate workers and persist leases before this module is deployed.
 */
const RESOURCE_KEYS = ["cpu", "memoryMb", "gpuUnits", "tpuUnits"];
const PRIORITY = { critical: 0, high: 1, normal: 2, batch: 3 };
const ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{2,79}$/;

function finiteNonNegative(value, field) {
  if (!Number.isFinite(value) || value < 0) throw new Error("invalid_" + field);
  return value;
}
function resources(input = {}) {
  const out = {};
  for (const key of RESOURCE_KEYS) out[key] = finiteNonNegative(input[key] ?? 0, key);
  return out;
}
function fits(available, requested) {
  return RESOURCE_KEYS.every((key) => available[key] >= requested[key]);
}
function subtract(a, b) {
  return Object.fromEntries(RESOURCE_KEYS.map((key) => [key, a[key] - b[key]]));
}
function add(a, b) {
  return Object.fromEntries(RESOURCE_KEYS.map((key) => [key, a[key] + b[key]]));
}

class ComputeScheduler {
  constructor({ heartbeatTtlMs = 30_000, jobLeaseTtlMs = 60_000, now = () => Date.now() } = {}) {
    if (!Number.isFinite(heartbeatTtlMs) || heartbeatTtlMs < 1000) throw new Error("invalid_heartbeat_ttl");
    if (!Number.isFinite(jobLeaseTtlMs) || jobLeaseTtlMs < 1000) throw new Error("invalid_job_lease_ttl");
    this.heartbeatTtlMs = heartbeatTtlMs;
    this.jobLeaseTtlMs = jobLeaseTtlMs;
    this.now = now;
    this.workers = new Map();
    this.jobs = new Map();
  }

  registerWorker({ id, pool = "cpu", capabilities = [], capacity, labels = {} }) {
    if (typeof id !== "string" || !ID_RE.test(id)) throw new Error("invalid_worker_id");
    if (!["cpu", "gpu", "tpu", "mixed"].includes(pool)) throw new Error("invalid_worker_pool");
    if (!Array.isArray(capabilities) || capabilities.some((x) => typeof x !== "string" || x.length > 64)) {
      throw new Error("invalid_capabilities");
    }
    if (!labels || typeof labels !== "object" || Array.isArray(labels) ||
        Object.entries(labels).some(([k, v]) => k.length > 64 || typeof v !== "string" || v.length > 128)) {
      throw new Error("invalid_labels");
    }
    const total = resources(capacity);
    if (RESOURCE_KEYS.every((key) => total[key] === 0)) throw new Error("empty_worker_capacity");
    const existing = this.workers.get(id);
    if (existing && existing.status === "active") throw new Error("worker_already_active");
    const worker = { id, pool, capabilities: [...new Set(capabilities)], labels: { ...labels },
      capacity: total, available: { ...total }, status: "active", lastHeartbeatAt: this.now() };
    this.workers.set(id, worker);
    return this.workerSnapshot(worker);
  }

  heartbeat(id) {
    const worker = this.workers.get(id);
    if (!worker || worker.status !== "active") throw new Error("worker_not_active");
    worker.lastHeartbeatAt = this.now();
    return { workerId: id, accepted: true, at: worker.lastHeartbeatAt };
  }

  submitJob({ id, kind, requiredCapabilities = [], resources: request, priority = "normal",
    shardId = null, maxAttempts = 2 }) {
    if (typeof id !== "string" || !ID_RE.test(id) || this.jobs.has(id)) throw new Error("invalid_or_duplicate_job_id");
    if (typeof kind !== "string" || !/^[a-z][a-z0-9._-]{1,63}$/.test(kind)) throw new Error("invalid_job_kind");
    if (!Array.isArray(requiredCapabilities) || requiredCapabilities.some((x) => typeof x !== "string" || x.length > 64)) {
      throw new Error("invalid_required_capabilities");
    }
    if (!(priority in PRIORITY)) throw new Error("invalid_priority");
    if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 5) throw new Error("invalid_max_attempts");
    if (shardId !== null && (typeof shardId !== "string" || !ID_RE.test(shardId))) throw new Error("invalid_shard_id");
    const job = { id, kind, requiredCapabilities: [...new Set(requiredCapabilities)],
      resources: resources(request), priority, shardId, maxAttempts, attempts: 0,
      status: "queued", workerId: null, createdAt: this.now(), assignedAt: null };
    this.jobs.set(id, job);
    return this.jobSnapshot(job);
  }

  dispatch(limit = 20) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error("invalid_dispatch_limit");
    const now = this.now();
    const workers = [...this.workers.values()].filter((w) =>
      w.status === "active" && now - w.lastHeartbeatAt <= this.heartbeatTtlMs);
    const queued = [...this.jobs.values()].filter((j) => j.status === "queued")
      .sort((a, b) => PRIORITY[a.priority] - PRIORITY[b.priority] || a.createdAt - b.createdAt);
    const assigned = [];
    for (const job of queued) {
      if (assigned.length >= limit) break;
      const candidates = workers.filter((w) =>
        job.requiredCapabilities.every((cap) => w.capabilities.includes(cap)) && fits(w.available, job.resources));
      candidates.sort((a, b) => {
        const freeA = RESOURCE_KEYS.reduce((n, k) => n + (a.available[k] / Math.max(1, a.capacity[k])), 0);
        const freeB = RESOURCE_KEYS.reduce((n, k) => n + (b.available[k] / Math.max(1, b.capacity[k])), 0);
        return freeB - freeA || a.id.localeCompare(b.id);
      });
      const worker = candidates[0];
      if (!worker) continue;
      worker.available = subtract(worker.available, job.resources);
      job.status = "assigned";
      job.workerId = worker.id;
      job.assignedAt = now;
      job.leaseExpiresAt = now + this.jobLeaseTtlMs;
      job.attempts += 1;
      assigned.push({ jobId: job.id, workerId: worker.id, resources: { ...job.resources } });
    }
    return assigned;
  }

  completeJob(jobId, workerId, outcome = "succeeded") {
    const job = this.jobs.get(jobId);
    if (!job || job.status !== "assigned" || job.workerId !== workerId || this.now() >= job.leaseExpiresAt) throw new Error("job_lease_mismatch");
    if (!["succeeded", "failed"].includes(outcome)) throw new Error("invalid_job_outcome");
    const worker = this.workers.get(workerId);
    if (worker) worker.available = RESOURCE_KEYS.reduce((acc, key) => {
      acc[key] = Math.min(worker.capacity[key], worker.available[key] + job.resources[key]);
      return acc;
    }, {});
    job.status = outcome;
    job.completedAt = this.now();
    job.leaseExpiresAt = null;
    return this.jobSnapshot(job);
  }

  reapExpiredLeases() {
    const now = this.now();
    const expired = [];
    for (const job of this.jobs.values()) {
      if (job.status !== "assigned" || !Number.isFinite(job.leaseExpiresAt) || now < job.leaseExpiresAt) continue;
      const worker = this.workers.get(job.workerId);
      if (worker && worker.status === "active") {
        worker.available = RESOURCE_KEYS.reduce((acc, key) => {
          acc[key] = Math.min(worker.capacity[key], worker.available[key] + job.resources[key]);
          return acc;
        }, {});
      }
      job.workerId = null;
      job.leaseExpiresAt = null;
      job.lastError = "job_lease_expired";
      job.status = job.attempts < job.maxAttempts ? "queued" : "failed";
      if (job.status === "failed") job.completedAt = now;
      expired.push(job.id);
    }
    return expired;
  }

  reapExpiredWorkers() {
    const now = this.now();
    const expired = [];
    for (const worker of this.workers.values()) {
      if (worker.status === "active" && now - worker.lastHeartbeatAt > this.heartbeatTtlMs) {
        worker.status = "expired";
        for (const job of this.jobs.values()) {
          if (job.status === "assigned" && job.workerId === worker.id) {
            job.workerId = null;
            job.status = job.attempts < job.maxAttempts ? "queued" : "failed";
            job.lastError = "worker_heartbeat_expired";
            job.leaseExpiresAt = null;
          }
        }
        expired.push(worker.id);
      }
    }
    return expired;
  }

  workerSnapshot(w) {
    return { id: w.id, pool: w.pool, capabilities: [...w.capabilities],
      capacity: { ...w.capacity }, available: { ...w.available }, status: w.status,
      lastHeartbeatAt: w.lastHeartbeatAt };
  }
  jobSnapshot(j) {
    return { ...j, requiredCapabilities: [...j.requiredCapabilities], resources: { ...j.resources } };
  }
  getSnapshot() {
    return { workers: [...this.workers.values()].map((w) => this.workerSnapshot(w)),
      jobs: [...this.jobs.values()].map((j) => this.jobSnapshot(j)) };
  }
}
module.exports = { ComputeScheduler, RESOURCE_KEYS };

"use strict";
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { ComputeScheduler } = require("../cloud-compute/scheduler");

describe("GANTRY distributed compute scheduler prototype", () => {
  it("places GPU jobs only on workers with the required capability and capacity", () => {
    const scheduler = new ComputeScheduler();
    scheduler.registerWorker({ id: "cpu-worker-01", pool: "cpu", capacity: { cpu: 16, memoryMb: 32768 } });
    scheduler.registerWorker({ id: "gpu-worker-01", pool: "gpu", capabilities: ["inference"],
      capacity: { cpu: 16, memoryMb: 65536, gpuUnits: 2 } });
    scheduler.submitJob({ id: "job-infer-01", kind: "ai.inference", requiredCapabilities: ["inference"],
      resources: { cpu: 2, memoryMb: 4096, gpuUnits: 1 }, priority: "high" });
    assert.deepEqual(scheduler.dispatch(), [{ jobId: "job-infer-01", workerId: "gpu-worker-01",
      resources: { cpu: 2, memoryMb: 4096, gpuUnits: 1, tpuUnits: 0 } }]);
  });

  it("honors priority and resource reservations, then releases resources on completion", () => {
    const scheduler = new ComputeScheduler();
    scheduler.registerWorker({ id: "world-worker-01", capacity: { cpu: 4, memoryMb: 8192 } });
    scheduler.submitJob({ id: "batch-job-01", kind: "research.batch", priority: "batch",
      resources: { cpu: 3, memoryMb: 2048 } });
    scheduler.submitJob({ id: "tick-job-001", kind: "world.tick", priority: "critical",
      resources: { cpu: 2, memoryMb: 1024 } });
    const first = scheduler.dispatch(1);
    assert.equal(first[0].jobId, "tick-job-001");
    assert.equal(scheduler.getSnapshot().workers[0].available.cpu, 2);
    scheduler.completeJob("tick-job-001", "world-worker-01");
    assert.equal(scheduler.getSnapshot().workers[0].available.cpu, 4);
    assert.equal(scheduler.dispatch()[0].jobId, "batch-job-01");
  });

  it("requeues work after a stale worker lease and fails after retry budget is exhausted", () => {
    let now = 1000;
    const scheduler = new ComputeScheduler({ heartbeatTtlMs: 5000, now: () => now });
    scheduler.registerWorker({ id: "worker-expire-01", capacity: { cpu: 2 } });
    scheduler.submitJob({ id: "retry-job-001", kind: "agent.plan", resources: { cpu: 1 }, maxAttempts: 2 });
    scheduler.dispatch();
    now += 6000;
    assert.deepEqual(scheduler.reapExpiredWorkers(), ["worker-expire-01"]);
    assert.equal(scheduler.getSnapshot().jobs[0].status, "queued");
    scheduler.registerWorker({ id: "worker-retry-01", capacity: { cpu: 2 } });
    scheduler.dispatch();
    now += 6000;
    scheduler.reapExpiredWorkers();
    assert.equal(scheduler.getSnapshot().jobs[0].status, "failed");
  });


  it("expires a job lease, restores active worker capacity, and rejects late completion", () => {
    let now = 1000;
    const scheduler = new ComputeScheduler({ jobLeaseTtlMs: 2000, now: () => now });
    scheduler.registerWorker({ id: "lease-worker-01", capacity: { cpu: 4 } });
    scheduler.submitJob({ id: "lease-job-001", kind: "world.tick", resources: { cpu: 3 }, maxAttempts: 2 });
    scheduler.dispatch();
    assert.equal(scheduler.getSnapshot().workers[0].available.cpu, 1);
    now += 2000;
    assert.deepEqual(scheduler.reapExpiredLeases(), ["lease-job-001"]);
    assert.equal(scheduler.getSnapshot().workers[0].available.cpu, 4);
    assert.equal(scheduler.getSnapshot().jobs[0].status, "queued");
    assert.throws(() => scheduler.completeJob("lease-job-001", "lease-worker-01"), /lease_mismatch/);
  });

  it("rejects invalid IDs, unbounded resource values, and lease completion by another worker", () => {
    const scheduler = new ComputeScheduler();
    scheduler.registerWorker({ id: "worker-valid-01", capacity: { cpu: 2 } });
    assert.throws(() => scheduler.submitJob({ id: "x", kind: "agent.plan" }), /job_id/);
    assert.throws(() => scheduler.submitJob({ id: "job-invalid-1", kind: "agent.plan",
      resources: { cpu: Infinity } }), /cpu/);
    scheduler.submitJob({ id: "job-valid-001", kind: "agent.plan", resources: { cpu: 1 } });
    scheduler.dispatch();
    assert.throws(() => scheduler.completeJob("job-valid-001", "worker-other-01"), /lease_mismatch/);
  });
});

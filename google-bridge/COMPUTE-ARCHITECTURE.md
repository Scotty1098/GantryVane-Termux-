# GANTRY AI World — Distributed Compute Architecture

**Status:** Target architecture / research plan. Not deployed infrastructure.

## 1. Objective

Build a provider-portable compute fabric that can support GANTRY AI World's persistent, shard-based simulation and the separate GANTRY Personal AI service. Capacity claims must be based on repeatable benchmarks, not theoretical hardware totals.

## 2. Workload classes

| Workload | Preferred resources | Scheduling priority | Isolation |
|---|---|---:|---|
| Player gateway, session and replication | CPU, memory, low-latency network | Critical | Regional service boundary |
| World simulation and physics | CPU, memory; selective GPU acceleration | Critical | Per-shard process/container |
| AI resident inference | GPU/TPU where compatible; CPU fallback | High / budgeted | Per-agent quotas and tenant policy |
| AI memory retrieval | Database, cache, CPU | High | Separate data/service access |
| Background planning and world events | CPU/GPU batch pools | Normal | Queue and rate limits |
| Research, training and analytics | GPU/TPU batch pools | Opportunistic | Separate project datasets |
| Build, compiler and CI workloads | CPU workers | Normal | Ephemeral isolated runners |

## 3. Logical architecture

1. **Edge and regional gateways** authenticate clients, terminate secure connections, route players, and protect service boundaries.
2. **World control plane** owns shard placement, lifecycle, version compatibility, capacity reservations, and controlled migration.
3. **Shard runtime** owns authoritative simulation state for its universe instance. Shards are independently deployable and recoverable.
4. **Workload scheduler** places jobs into CPU, GPU, or TPU pools based on resource requests, latency class, policy, and cost ceiling.
5. **AI services** provide inference, planning, memory, tool execution, and agent-to-agent coordination behind scoped service identities.
6. **Persistence layer** separates transactional world state, durable object data, event history, cache, and analytics.
7. **Observability and operations** collect metrics, traces, logs, audit events, capacity, cost, and SLO status.

## 4. Key design rules

- Keep GANTRY Personal AI and AI World as separate products with separate service and database boundaries.
- Never expose worker credentials, cloud metadata, provider keys, or internal service tokens to clients or AI prompts.
- Use least-privilege workload identities, short-lived credentials, encrypted transport, encryption at rest, and auditable administrative actions.
- Treat shard state as authoritative; use snapshots plus ordered event recovery and test restore procedures.
- Apply per-shard and per-agent CPU, memory, request, concurrency, and spend limits.
- Separate latency-sensitive real-time work from batch research and model workloads.
- Use queue backpressure and graceful degradation rather than allowing runaway AI tasks to starve player simulation.
- Keep provider-specific adapters behind a portable scheduler interface.
- Do not allow founder privileges to grant access to restricted government, military, or law-enforcement workspaces or data.

## 5. Scaling strategy

Scale horizontally by adding shard replicas and worker capacity, not by relying on a single giant host. Autoscaling signals should include queue depth, job wait time, CPU/GPU/TPU utilization, memory pressure, simulation tick delay, network saturation, and service error rate.

Shard migration should be controlled and version-aware. A shard should only move when its state is checkpointed, the destination has compatible capacity, and the cutover can be verified. Do not assume live cross-shard transfers are available until implemented and tested.

## 6. Benchmark gates

Before public capacity claims or production rollout, define and measure:

- Concurrent connected players and active players per shard.
- AI residents per shard, active inference concurrency, and average/p95/p99 inference latency.
- Simulation tick duration and missed-tick rate.
- Network bandwidth and replication latency by region.
- Database read/write throughput, event backlog, and recovery time.
- GPU/TPU memory, utilization, queue wait, and cost per completed workload.
- Failure recovery, regional failover, backup restoration, and data integrity.
- Security isolation, abuse resistance, and cost-ceiling enforcement.

Publish measured results with workload definitions, hardware, region, software version, and test duration. Never equate aggregate theoretical FLOPS with playable-world capacity.

## 7. Delivery phases

### Phase A — Workload specification
Write service contracts, shard ownership rules, resource profiles, threat model, SLOs, and benchmark scenarios.

### Phase B — Small distributed prototype
Run a small CPU worker pool, job queue, worker registry, metrics, and failure-retry path in an isolated development environment.

### Phase C — Simulation and AI integration
Connect one test shard to simulation workers and a bounded AI inference pool. Validate queue isolation and graceful degradation.

### Phase D — Scale and resilience
Add accelerator pools, autoscaling, checkpoint/restore, regional tests, security review, and cost controls.

### Phase E — Production readiness
Require load-test evidence, recovery drills, security approval, capacity planning, and operating-budget approval before production provisioning.

## 8. Google Cloud's role

Google Cloud may provide compute instances, GPUs, TPUs, networking, managed storage, and orchestration primitives. Google Sites is only a presentation surface; Apps Script is suitable for lightweight forms or control workflows, not the real-time simulation data plane. A production deployment requires a dedicated cloud project, approved billing and quotas, infrastructure-as-code, service identities, network controls, monitoring, and cost guardrails.

## 9. Current implementation boundary

This document and the public landing page describe the target design. They do not provision cloud resources, deploy a cluster, connect live AI agents, or establish tested performance. The Google Apps Script relay remains a separate prototype mailbox. Any live infrastructure must be created in an explicitly approved isolated environment before production changes.

# GANTRY AI World Compute Scheduler Prototype

This directory contains the first isolated control-plane prototype for distributed compute scheduling.

## Current scope
- Worker registration with declared CPU, memory, GPU and TPU capacity.
- Capability-aware job placement.
- Critical/high/normal/batch priority ordering.
- Resource reservation and release on job completion.
- Heartbeat expiry and bounded job requeue.
- Read-only snapshots for test and future telemetry adapters.

## Deliberate limitations
This is an in-memory prototype. It does not provision cloud machines, launch containers, execute submitted code, persist jobs, authenticate worker identities, or expose an HTTP endpoint. It must not be connected to production workloads. The next implementation stage needs authenticated worker registration, durable leases, idempotent state transitions, metrics, queue persistence, and isolated execution adapters.

Run tests with:

```sh
node --test tests/compute-scheduler.test.js
```

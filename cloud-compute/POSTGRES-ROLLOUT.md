# PostgreSQL persistence rollout

The scheduler prototype currently keeps state in process memory. This SQL schema is the next persistence milestone and is intended for a **dedicated compute-control database**, separate from all product databases.

## Required implementation before use
- Use the repository's existing PostgreSQL client and a dedicated least-privilege database role.
- Persist worker heartbeats and resource reservations in transactions.
- Claim jobs with `SELECT ... FOR UPDATE SKIP LOCKED` and update the worker reservation in the same transaction.
- Use lease expiry and monotonically increasing attempt counts to prevent duplicate claims.
- Require an authenticated worker identity before heartbeat or completion calls. Store only a hash of a high-entropy worker credential; never log or return the credential.
- Enforce idempotency on job submission and completion.
- Add migrations, retention, audit events, backups, restore tests, and metrics.
- Validate JSONB capacity values at the API boundary; SQL constraints alone do not guarantee numeric resource semantics.

## Isolation and release gate
Do not apply this schema to Personal AI, AI World gameplay, or founder databases. Create a new isolated database only after explicit infrastructure approval. Do not provision cloud resources or connect a production service as part of this repository change.

## Initial transaction outline
1. Begin transaction.
2. Select one eligible queued job with `FOR UPDATE SKIP LOCKED`.
3. Select and lock a live worker with matching capabilities and available capacity.
4. Reserve worker capacity and assign a bounded lease to the job.
5. Commit both updates atomically.
6. On completion, verify worker identity and lease ownership, release capacity once, and mark terminal state.
7. On expiry, atomically release/reconcile reservation and requeue only while attempts remain.

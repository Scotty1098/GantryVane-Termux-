# GANTRY NEXUS Execution Runtime v1

## Purpose

Define the first secure execution runtime for GANTRY Personal AI. NEXUS must be able to plan, request scoped permissions, execute supported tasks through explicit adapters, verify outcomes, and report what happened. A queued task is not an executed task.

## Product boundaries

- GANTRY Personal AI remains independently usable without GANTRY AI World.
- NEXUS runtime services are separate from the AI World game services and databases.
- User data and permissions are scoped to the authenticated user.
- Capabilities are unavailable until a supported runtime or integration is connected and health-checked.
- The server is authoritative for task state, permissions, approvals, and audit events.
- The client must never receive integration secrets or unrestricted host credentials.

## Runtime components

1. **Task orchestrator** — validates requests, creates plans, selects approved tools, and coordinates steps.
2. **Adapter registry** — exposes only installed and healthy adapters with declared capability IDs and input schemas.
3. **Execution worker** — claims tasks, enforces timeouts and cancellation, and runs adapters in an isolated environment.
4. **Approval service** — records per-action approval for consequential actions; approvals are single-use, user-bound, task-bound, action-bound, and time-limited.
5. **Audit service** — records task transitions, tool invocation metadata, approval decisions, and verification outcomes without logging secrets.
6. **Verification layer** — checks adapter-reported results against observable evidence before marking a step complete.
7. **User activity interface** — shows plan, current step, requested permission, approval state, outcome, and errors.

## Task lifecycle

Allowed states:

- queued
- planning
- awaiting_approval
- ready
- running
- verifying
- succeeded
- failed
- cancelled
- needs_user

All state transitions must be validated server-side. Terminal states are succeeded, failed, and cancelled. A task must not be marked succeeded merely because an adapter returned without throwing; the verification layer must record evidence.

## Permission model

- Default deny.
- Capabilities are granted per user and per adapter.
- Grants are revocable and have updated timestamps.
- High-impact operations require a separate approval for each action, even if the capability is enabled.
- Approval records must include user ID, task ID, adapter ID, action type, normalized action summary, creation time, expiry, decision, and consumption time.
- A task cannot reuse an approval for a different payload or recipient.
- Permission checks happen immediately before execution, not only when planning.
- Destructive actions, credential changes, financial transactions, purchases, security changes, and external communications require explicit confirmation.
- Never store passwords, access tokens, or secret values in task plans or audit logs.

## Adapter contract

Each adapter must declare:

- stable adapter ID and version
- supported capability IDs
- input schema and strict validation
- risk classification
- required permissions
- health check
- execution timeout
- cancellation behavior
- redacted result schema
- verification strategy

Adapters must not accept arbitrary shell strings or unrestricted URLs by default. Browser and computer adapters must use allowlisted operations and isolated sessions. File adapters must enforce per-user roots and prevent path traversal and symlink escape.

## Initial v1 scope

Implement the smallest useful vertical slice:

1. authenticated task creation and per-user task listing
2. deterministic plan schema and validated task transitions
3. adapter registry with health and capability availability
4. one safe file-workflow adapter operating only in a per-user sandbox
5. approval records and single-use approval for one consequential test action (mock adapter only)
6. task execution worker with timeout and cancellation
7. verification records and audit events
8. automated tests for user isolation, permission denial, approval replay, invalid transitions, timeout, cancellation, adapter failure, and verification failure

Browser automation and desktop control are follow-on adapters after the worker, sandbox, permission, and audit foundations are tested.

## Operational requirements

- No production deployment is implied by this document.
- Use a dedicated development environment and test data.
- Add structured logs with task IDs, user IDs, adapter IDs, and correlation IDs; redact sensitive values.
- Add rate limits and per-user concurrency limits.
- Add idempotency keys for task creation and action execution.
- Add bounded retries only for operations proven safe to retry.
- Persist tasks and audit events in durable storage before execution.
- Support worker restart recovery without duplicate consequential actions.
- Add health checks and metrics for queue depth, task duration, failures, and adapter availability.

## Acceptance criteria

- A user can queue and inspect only their own tasks.
- A task cannot execute without a healthy adapter and required permission.
- Consequential actions cannot execute without a matching, unexpired, unused approval.
- Approval replay and cross-user approval use are rejected.
- Every task transition and adapter invocation is auditable.
- Success requires verification evidence.
- Cancellation and timeout stop further actions.
- No secrets are written to task records, logs, or client responses.
- Existing Personal AI authentication, accounts, and user data remain intact.

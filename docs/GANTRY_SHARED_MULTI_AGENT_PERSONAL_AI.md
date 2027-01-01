# GANTRY Shared Multi-Agent Personal AI

## Product requirement

GANTRY Personal AI should be able to coordinate a team of specialist AI agents for every authenticated user, not only the founder or a demo account. The agent team should communicate through a shared orchestration layer, exchange task-scoped findings, review one another's work, and return a useful response to the requesting user.

## Agent roles

- ChatGPT: planning, reasoning, explanation, and coordination.
- Grok Bot: independent analysis, challenge, and alternative perspectives.
- VANE: orchestration, routing, state management, and policy enforcement.
- Virtual Reality Bots: AI World environment, simulation, and spatial-workflow expertise.
- Antigravity: software engineering, code review, and implementation analysis.
- Google Gemini: research synthesis and multimodal analysis.
- NOVA: independent evidence and quality assurance; checks factual support, detects contradictions between agent outputs, labels uncertainty, and flags claims requiring human verification. NOVA does not replace VANE orchestration or make final decisions.

These are intended roles. An agent must be marked unavailable until its authorized provider API or endpoint is configured and a live health/capability check succeeds. A UI label or simulated handoff is never evidence of a live connection.

## Per-user experience

1. Any authenticated Personal AI user can submit a collaboration task.
2. The hub identifies the task category and proposes suitable agents.
3. The user can see which agents are live, unavailable, or simulated and what context will be shared.
4. Each selected agent receives only the task and explicitly approved supporting context.
5. Agents return independent findings to VANE. VANE shares relevant, sanitized findings with other agents for critique and follow-up, creating an auditable agent-to-agent discussion.
6. VANE identifies agreement, disagreement, missing evidence, and unresolved questions, then prepares a consolidated answer.
7. The user receives the answer and can request another review or reject it.
8. Any external side effect remains blocked until the user explicitly approves the exact action.

## Privacy and tenant isolation

- Every task, agent run, message, memory reference, review, and audit event is scoped to the authenticated user's ID and checked server-side.
- One user's prompts, outputs, files, memories, or agent transcripts must never be visible to another user.
- No global shared conversation history or cross-user training dataset is created by default.
- Provider credentials remain server-side and are never sent to the browser or stored in task records.
- Context sharing is opt-in, minimal, revocable, and visible to the user.
- Shared product improvements should come from reviewed product code, curated documentation, or explicitly approved and privacy-safe knowledge—not from exposing one user's private conversations to others.
- Personal AI and AI World retain separate services and databases. The collaboration hub connects them only through permission-scoped APIs.
- All agent outputs are untrusted proposals. They cannot override policy, grant permissions, or perform external actions.

## Learning and improvement

“Teach Personal AI for all users” means improving the common assistant capabilities for everyone through versioned prompts, reviewed workflows, evaluation sets, curated documentation, and tested product releases. User-specific preferences and memories remain private to each user. The system must not silently train a shared model on private conversations.

## Implementation stages

1. Replace the current two-slot placeholder registry with a provider-neutral agent registry for all six roles.
2. Add adapters only for providers/endpoints that are authorized and configured; expose live, unavailable, and simulated status separately.
3. Add a durable collaboration message/thread model so agents can exchange task-scoped findings through VANE.
4. Add explicit context-sharing controls, user ownership checks, rate limits, output limits, timeout/cancellation, and audit events.
5. Add synthesis and disagreement handling, with a single-agent fallback when some providers are unavailable.
6. Add per-user UI for agent availability, task progress, context sharing, discussion summaries, and human review.
7. Add tests for tenant isolation, unauthorized access, prompt injection, provider failure, timeout, duplicate requests, context minimization, and approval enforcement.
8. Verify the demo with synthetic test users and test data. Do not deploy to production until the user approves the PR and rollout plan.

## Acceptance criteria

- Every authenticated user can access the collaboration feature under the same product entitlement policy.
- User A cannot read, infer, or modify User B's task, agent messages, outputs, memory, or audit trail.
- Live agent status is based on a successful provider connection, not a mock.
- At least two configured agents can exchange task-scoped messages through VANE and produce separate outputs plus a consolidated review.
- Missing agents degrade gracefully without blocking the whole task.
- Private context is not shared unless the user explicitly approves it.
- No external action occurs without an explicit, recorded user approval.
- No production account, database, secret, environment variable, or deployment setting is changed by this work.

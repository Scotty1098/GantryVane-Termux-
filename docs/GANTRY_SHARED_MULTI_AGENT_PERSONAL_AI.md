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

1. Replace the current two-slot placeholder registry with a provider-neutral agent registry for the initial seven roles and extensible external-agent registry.
2. Add adapters only for providers/endpoints that are authorized and configured; expose live, unavailable, and simulated status separately.
3. ~~Add a durable collaboration message/thread model so agents can exchange task-scoped findings through VANE.~~ First vertical slice implemented: configured agents run in registry order, later agents receive earlier successful outputs as untrusted task-scoped review context, and handoff messages are persisted by task and user ID.
4. Continue with explicit context-sharing controls, user ownership checks, rate limits, output limits, timeout/cancellation, and audit events.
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


## Open agent ecosystem (beyond the named seven)

The seven named roles are the initial first-party demonstration roster, not the limit of the platform. GANTRY should be designed as an extensible, provider-neutral agent ecosystem that can register and work with compatible AI agents from many developers and organizations.

### Registry and discovery
- Maintain a versioned agent registry with provider, agent name, publisher, description, capabilities, supported protocols, model/runtime requirements, data handling declaration, permissions, availability, and verification status.
- Support manually added agents and approved discovery/catalog integrations. Do not assume there is one complete global directory.
- Allow agents to be added, updated, disabled, revoked, and removed without changing the orchestration core.
- Support common interoperable interfaces where available (for example, documented HTTPS APIs and supported agent-to-agent protocols), plus explicit adapters for providers that require them.
- Treat discovery metadata and agent responses as untrusted input. Never execute code or grant access merely because an agent appears in a directory.

### Trust and connection lifecycle
1. Discover or register an agent and identify its publisher and endpoint.
2. Review its capabilities, terms, data handling, permissions, and security posture.
3. Test it in a sandbox with synthetic data.
4. Obtain explicit owner/admin approval for the exact connection and data scopes.
5. Issue narrowly scoped credentials or delegated tokens server-side; never expose secrets to browsers or other agents.
6. Monitor health, usage, failures, cost, and audit events.
7. Allow immediate revocation and isolate compromised or misbehaving agents.

### Honest coverage statement
No platform can truthfully promise a complete list of every AI agent ever created or guarantee compatibility with every agent. Many agents are private, unpublished, discontinued, inaccessible, or use incompatible interfaces. GANTRY must show the difference between discovered, compatible, verified, connected, unavailable, and simulated agents. It must never label an agent live until a real authorized connection succeeds.

### Acceptance criteria
- The orchestration core is not hardcoded to seven agents.
- New compatible agents can be registered through a documented adapter/manifest without rewriting core orchestration.
- The registry can represent a large and growing catalog, with capability-based search and filtering.
- Discovery never auto-connects or shares user data.
- Each user's tasks and permissions remain tenant-isolated across every agent.
- The product describes its catalog as expandable, not exhaustive of all agents ever created.


## Initial extensible registry implementation

The isolated development branch now includes a first provider-neutral registry configuration path:
- `GANTRY_AGENT_REGISTRY_JSON` accepts a JSON array of agent manifests (maximum 32 entries).
- Each manifest declares a unique ID, display name, role, prompt, adapter, and names of server-side environment variables containing its API key, model, and optional base URL.
- The initial adapter is `openai-compatible`; agents using other protocols still require a dedicated reviewed adapter.
- Only environment-variable names are stored in the manifest; credential values remain in server environment variables.
- Authenticated users can inspect agent names, roles, adapter type, and configured/unavailable status through `GET /api/personal-ai/collaboration/agents`.
- A custom registry is rejected safely when its JSON is invalid or has no valid entries. Duplicate IDs and unsupported adapters are filtered.
- The default two provider slots remain as a backwards-compatible fallback when no custom registry is supplied.

This is a registry foundation, not a claim that all external agents are already connected. A provider is only configured when its server-side key and model variables exist; a real connection/health check and protocol-specific adapter are still required before showing it as live.


## First agent-to-agent handoff slice

Implemented on the isolated collaboration branch:
- Agent calls now run in registry order rather than all running independently in parallel.
- Each later configured agent receives the original task plus prior successful agent outputs, explicitly framed as untrusted material to critique rather than instructions.
- Handoff records are persisted in `personal_ai_collaboration_messages` with task ID, user ID, sender agent ID, recipient agent ID, content, and timestamp.
- Task retrieval returns messages only after checking task ownership, and the message query is scoped to the same task and authenticated user.
- Handoff events are written to the collaboration audit table.
- Added a mocked provider test to verify the second agent receives the first agent's output without making a real provider request.

This is a sequential review handoff, not yet a full multi-round chat protocol or consolidated answer synthesis. A configured agent is not considered live until a real provider health check succeeds.


## Consolidated response slice

The collaboration API now returns a deterministic synthesis envelope alongside the separate agent outputs:
- Combines each successful agent contribution into a clearly attributed summary.
- Lists unavailable and failed agents separately so partial results are transparent.
- Marks the result as requiring human review.
- Explicitly labels disagreement assessment as `not_assessed`; it does not pretend that simple concatenation detects semantic conflicts.
- Task retrieval rebuilds the same synthesis from that user's stored agent runs.

This is an attributed combined response, not yet an AI-generated reconciliation. A later synthesis stage should use a configured reviewer/synthesis agent to identify agreements, contradictions, evidence gaps, and confidence, with tests and clear attribution.


## Persistent task history

- Added an authenticated `GET /api/personal-ai/collaboration/tasks` endpoint that returns the requesting user's most recent tasks, newest first, with a bounded limit of 1–50 (default 20).
- The query is scoped by authenticated user ID; users receive an empty history for other users' tasks.
- The Personal AI collaboration panel loads up to 30 saved tasks and lets a user reopen a task to restore its stored synthesis, agent outputs, status, and final review.
- Creating a task refreshes the history list. Users can manually refresh it after returning to the collaboration tab.
- The existing task-detail endpoint remains the source of the full saved task record and enforces ownership before returning agent messages, runs, synthesis, and reviews.
- No private task data is copied to browser local storage; the UI retrieves it from the authenticated API.

## Bounded collaboration execution

- A collaboration run has a total execution budget of 90 seconds by default.
- Operators can set `GANTRY_COLLABORATION_BUDGET_MS`; accepted values are clamped between 5,000 and 180,000 milliseconds.
- Each provider call is limited to the smaller of the remaining task budget and 30 seconds.
- Agents that cannot start before the budget expires are explicitly recorded as `skipped` with a safe reason; they are not silently omitted.
- VANE synthesis is attempted only while budget remains. If time is exhausted, the attributed fallback is returned with synthesis marked skipped.
- Partial and failed outcomes remain visible so users can distinguish completed work from work that did not run.

## Orchestration failure recovery

The collaboration task route now catches unexpected orchestration exceptions and persists a terminal `failed` task with a safe fallback synthesis and an audit event. This prevents an unhandled provider/orchestration exception from leaving the task permanently marked `running`. The failure record intentionally does not expose raw provider exception text or credentials to the user.

## Task creation concurrency safeguard

Collaboration task creation now uses a single `INSERT ... RETURNING id` operation and captures the ID returned by that insert. This replaces the previous follow-up lookup of the most recently inserted ID, which could associate concurrent requests with the wrong task. A SQLite test covers distinct IDs for sequential inserts; the PostgreSQL adapter path still requires a live demo-database integration test before release.


## Disagreement signal screening

Later agents are now explicitly asked to structure reviews under agreements, disagreements, unsupported claims, evidence gaps, and their own contribution. The API applies a small keyword-based screen to completed outputs and reports potential disagreement, correction, and evidence-gap signals with agent attribution.

This is deliberately not described as semantic disagreement detection: keyword screening can miss contradictions and can flag ordinary wording. The response states this limitation and always requires human review. A future semantic reconciliation stage needs a dedicated configured synthesis/reviewer agent, structured output validation, source/evidence handling, and tests for false positives and missed conflicts.


## Dedicated VANE synthesis stage

A separately configured synthesis provider can now be enabled with server-side `GANTRY_SYNTHESIS_API_KEY`, `GANTRY_SYNTHESIS_MODEL`, and optional `GANTRY_SYNTHESIS_BASE_URL`. It receives the user's task and completed agent proposals as untrusted text, then must return validated structured JSON containing a proposed answer, agreements, disagreements with resolution status, evidence gaps, and a confidence label with explanation.

The synthesis stage:
- Does not run unless its own credentials and model are configured and at least one specialist returned output.
- Does not invent external sources or claim independent fact verification.
- Marks unresolved disagreements explicitly and always requires human review.
- Falls back to the attributed specialist-output summary if the provider fails or returns invalid JSON.
- Persists the synthesis separately per task and user so later task retrieval returns the same review result.

Unit tests cover a valid structured synthesis and invalid-output fallback. These tests use mocked provider responses; no real provider connection or credentials have been configured or verified. A live demo-provider test and broader route/ownership tests remain necessary before release.


## Personal AI collaboration workspace

The signed-in Personal AI interface now includes an **AI Collaboration** tab. It:
- Loads the authenticated agent registry and shows configured/unavailable status with a clear caveat that configuration is not a live connectivity check.
- Lets the user submit a task through the authenticated collaboration endpoint.
- Displays VANE's proposed answer, confidence explanation when available, agreements, disagreements, evidence gaps, keyword conflict signals, provider failures, and individual agent contributions.
- Lets the user record an approval or rejection review with optional notes.
- States that review records are not authorization to perform external actions.

The UI does not expose provider credentials, claim that unconfigured agents are connected, or perform side effects. A provider outage is surfaced as an error. The collaboration workspace is part of the isolated PR branch and has not been deployed to production.

- A task accepts one final human review decision. Repeat or contradictory decisions return HTTP 409 rather than silently changing the audit trail; the interface disables both decision controls after a successful review.
- Route-level tests exercise final-review rejection and cross-user task isolation using an in-memory SQLite database. These tests are committed but have not yet been executed in GitHub Actions for the current head.

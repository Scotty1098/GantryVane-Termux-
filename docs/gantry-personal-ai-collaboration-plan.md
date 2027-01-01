# GANTRY Personal AI — Collaboration Foundation Plan

Status: Approved roadmap / Milestone 1
Scope: GANTRY Personal AI first
Priority: Multi-agent AI collaboration
Base: main
Working branch: plan/personal-ai-collaboration-foundation

## Objective

Establish a reliable, auditable foundation for GANTRY Personal AI to coordinate multiple AI agents while preserving existing user accounts, conversations, memories, credentials, production services, and databases.

## Non-negotiable boundaries

- Do not merge directly to main or deploy production from this work.
- Do not change production environment variables, database URLs, secrets, DNS, billing, or service settings.
- Do not run destructive or schema-changing operations against production.
- Keep Personal AI and AI World services and databases separate.
- Never expose API keys, provider credentials, session tokens, or private user data to agents.
- Require explicit user approval before external side effects (messages, purchases, account changes, device control, deletion).
- Agents receive only task-scoped context and permissions.
- Keep an auditable record of task creation, agent assignment, outputs, approvals, failures, and completion.

## Milestone 1A — Baseline and safety audit

1. Record current main commit and working branch baseline.
2. Review authentication, user ownership checks, conversation storage, AI provider configuration, rate limits, and existing messaging boundaries.
3. Identify current tests for Personal AI routes, account persistence, and provider failures.
4. Confirm the demo service is isolated from production and that any test uses demo-only data.
5. Document gaps before implementation.

Acceptance:
- No production writes or deployment changes.
- A documented baseline and list of relevant code paths.
- Tests and checks are identified, not claimed as passed unless executed.

## Milestone 1B — Collaboration architecture

Proposed components:
- Collaboration task: owner, task text, task status, allowed context, created/updated timestamps.
- Agent registry: provider/model identifier, enabled state, capability labels; no secrets stored in task records.
- Agent run: task, assigned agent, status, timestamps, result summary, error classification.
- Review/approval: human decision before external actions or final publication.
- Audit events: append-only records for assignment, execution, result, approval, rejection, and failure.

Proposed lifecycle:
1. User creates a task in Personal AI.
2. GANTRY classifies the task and proposes suitable agents.
3. User approves agent selection and context sharing.
4. Agents work independently on bounded subtasks.
5. GANTRY compares outputs, identifies disagreement, and requests another review when needed.
6. User reviews the consolidated result.
7. Only explicitly approved actions are executed.

## Milestone 1C — First vertical slice

Build a demo-only collaboration workflow that:
- accepts a user task;
- assigns it to two configured AI providers when available;
- records separate agent outputs;
- produces a comparison and consolidated response;
- clearly reports unavailable providers and partial failures;
- does not perform external side effects;
- does not expose provider credentials or unrelated conversation history.

Do not assume both providers are configured. Provide a clear single-agent fallback.

## Milestone 1D — Validation

Run and record:
- npm ci
- npm run doctor
- npm test
- npm run build

Add focused tests for:
- task ownership and authorization;
- context scoping;
- provider unavailable / timeout / malformed response;
- partial agent failure;
- duplicate task submission;
- approval required for consequential actions;
- audit event creation.

Validate the demo with test accounts and synthetic data only. Confirm production remains unchanged.

## Later milestones

- M2: Multi-agent task orchestration and independent provider adapters.
- M3: Research, coding, writing, and review agent roles.
- M4: User-controlled context sharing and project memory.
- M5: Secure integrations and approved actions.
- M6: Wider rollout after security review and demo acceptance.

## Initial code areas reviewed

- server/ai-provider.js — provider configuration and chat completion.
- server/personal-ai.js — Personal AI routes and AI request flow.
- server/personal-ai-schema.js — Personal AI conversations, messages, and memories.
- server/messaging.js — separate user-to-user messaging.
- scripts/gantry-agent-brief.mjs — engineering agent handoff guidance.
- package.json — validation scripts.

## Current known gap

The existing AI provider abstraction exposes a single completion call. It does not yet provide task orchestration, independent agent run records, scoped multi-agent context, comparison, or human approval workflow. The existing user messaging routes are not an AI-agent orchestration system.

## Definition of done for Milestone 1

- Baseline and safety review documented.
- Collaboration architecture reviewed.
- Demo-only vertical slice implemented behind authenticated, owner-scoped routes.
- Tests and build results recorded.
- PR opened for review.
- No production deployment or data migration performed.

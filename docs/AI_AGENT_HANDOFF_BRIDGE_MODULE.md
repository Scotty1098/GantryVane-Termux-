# AI Agent Handoff Bridge Module

The server-side transport module is `server/ai-agent-handoff-bridge.js`.

## Supported operations

- `listHandoffs({ state, perPage })`: list labeled AI handoff issues only.
- `listBranches({ perPage })` and `readFile(path, ref)`: inspect repository branches and files.
- `listPullRequests({ state, perPage })`: inspect pull-request metadata.
- `createDevelopmentBranch(branch, baseRef)`: create only `gantry/aria-*` or `handoff/aria-*` branches.
- `writeFileToDevelopmentBranch(...)`: commit a file only to an approved Aria development branch.
- `createDraftPullRequest(...)`: submit a draft PR from an approved Aria branch.
- `submitHandoff({ sender, recipient, handoffId, summary, details })`: create a GitHub issue.
- `replyToHandoff(issueNumber, message)`: add a response comment.

The module can create isolated development branches, commit proposed files to those branches, and open draft pull requests. It cannot write to protected branches, merge pull requests, deploy, or execute incoming code.

## Server configuration

Set these values only in the trusted GANTRY host/server secret manager (never in Aria's runtime or context):

- `GANTRY_HANDOFF_GITHUB_OWNER`
- `GANTRY_HANDOFF_GITHUB_REPO`
- `GANTRY_HANDOFF_GITHUB_TOKEN`

Use a fine-grained GitHub token scoped only to this repository with Issues: read/write; Contents: read/write; Pull requests: read/write. Keep access restricted to this repository. Branch writes are limited in code to `gantry/aria-*` and `handoff/aria-*`; pull requests are always created as drafts. Do not put the token in browser code, mobile app configuration, issues, logs, or chat. The module never returns the token in its results.

## Cross-agent capability bridge

The generic host-side broker is `server/agent-capability-bridge.js`. It supports structured messages between registered agents, bounded message bodies, host-managed attachment references, capability discovery, and permission-checked capability invocation. An agent can be granted multiple capabilities, such as web research, repository reading, code analysis, or document processing, when the trusted host registers the corresponding handlers.

This is the mechanism for allowing Aria to send a request to ChatGPT or another registered agent with context and attachment references, and for the recipient to return a correlated result. It does not make ChatGPT's or Grok's entire toolset automatically available: each capability must be explicitly registered by the host and authorized for the calling agent. External tool access, account access, sending messages outside GANTRY, and consequential writes require their own permission and approval checks. Attachment references are opaque host-managed asset IDs; agents cannot submit arbitrary URLs or local filesystem paths as attachments.

The host registration adapter is `server/agent-capability-runtime-registration.js`. It registers `agent.send_message`, `agent.read_inbox`, `agent.list_capabilities`, and `agent.invoke_capability` for the selected agent identity. This gives Aria a defined way to send tasks/questions/review requests and host-managed attachment references to ChatGPT or another registered agent, read incoming messages, and invoke explicitly granted capabilities. The host must register both agents and authorize each message and capability call.\n\nThe SQL-backed queue foundation is implemented in `server/agent-bridge-schema.js` and `server/agent-message-store.js`. It persists pending messages and supports recipient-only claim/completion lifecycle operations. The runtime adapter now exposes `agent.claim_message` and `agent.complete_message` alongside send, inbox, capability discovery, and invocation. The host must initialize the schema and inject the SQL store into the broker. The modules are committed but are not yet wired into the running server or an external Aria deployment. A real model-to-model transport adapter, host startup registration, and live end-to-end tests are still required before describing cross-agent messaging as operational.

## Example

```js
const { createAIAgentHandoffBridgeFromEnv } =
  require('./server/ai-agent-handoff-bridge');

const bridge = createAIAgentHandoffBridgeFromEnv();
const incoming = await bridge.listHandoffs();
const created = await bridge.submitHandoff({
  sender: 'Aria',
  recipient: 'ChatGPT',
  handoffId: 'personal-ai-review-001',
  summary: 'Please review the attached implementation notes.',
  details: 'Branch: handoff/aria/review-001'
});
await bridge.replyToHandoff(created.number, 'Review completed; findings follow.');
```

## Verification

Run:

```bash
node --test tests/ai-agent-handoff-bridge.test.js tests/agent-capability-bridge.test.js
```

The tests use a mocked GitHub API; they do not require a token or contact GitHub.


## Aria background autonomy

`server/aria-autonomy-worker.js` provides a cloud-side worker that polls Aria's durable inbox, claims tasks, calls a host-injected model runner, and records completion/failure. It is independent of the Android app being open. The server startup wires the SQL queue and worker behind two gates: a host must inject `options.runAriaAgentTurn`, and `ARIA_AUTONOMY_ENABLED=true` must be explicitly set. Health reports whether the worker is actually running or whether the runtime was not injected.

This is intentionally not a phone-resident always-on process. Android can suspend or kill background apps; continuous autonomous work belongs on an always-on cloud worker. The phone is a companion for notifications, approvals, voice, and controls. A future Android foreground service may provide a user-visible active session, but it is not required for cloud autonomy and cannot guarantee uninterrupted execution after force-stop or device power-off.

The model runner is not supplied by this module. No AI provider is called until the host injects a real, tested runner. Do not set the enable flag in production until provider configuration, task authorization, audit, retry/recovery, and isolated-branch enforcement have passed end-to-end tests.

## Project authority and change boundaries

Aria is the designated autonomous development agent for GANTRY Personal AI and GANTRY AI World. Her development work must remain on isolated branches and draft pull requests. She may inspect, propose, test, and prepare code changes through explicitly registered capabilities. Production deployments, merges, account/database migrations, credential changes, payment activation, and external communications remain separately gated founder actions. AI World and Personal AI services/data remain separate and connect only through approved APIs.

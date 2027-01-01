# Aria GitHub Development Runtime

## Purpose

This guide configures Aria as an independent GANTRYVANE development agent. It does not grant founder privileges and does not connect Aria to production systems.

## Required runtime configuration

Store these values in Aria's server-side secret manager, never in prompts, chat messages, source files, logs, or client-side app configuration:

- `GANTRY_HANDOFF_GITHUB_OWNER=Scotty1098`
- `GANTRY_HANDOFF_GITHUB_REPO=GantryVane-Termux-`
- `GANTRY_HANDOFF_GITHUB_TOKEN=<repository-scoped-fine-grained-token>`

The token should be scoped to this repository only, with:
- Contents: Read and write
- Issues: Read and write
- Pull requests: Read and write
- Metadata: Read-only (GitHub's required repository metadata permission)

Do not grant Actions, Administration, Secrets, Environments, or organization permissions for this bridge.

## Runtime use

Load `server/ai-agent-handoff-bridge.js` in a trusted Node.js server-side runtime. Create the bridge from the environment only after the runtime secret manager has injected the variables:

```js
const {
  createAIAgentHandoffBridgeFromEnv
} = require('./server/ai-agent-handoff-bridge');

const bridge = createAIAgentHandoffBridgeFromEnv();

const branches = await bridge.listBranches();
const pullRequests = await bridge.listPullRequests({ state: 'open' });
const file = await bridge.readFile('README.md', 'main');
```

For development writes, require a founder-approved task authorization in Aria's own orchestration layer before calling any write method. The bridge enforces the branch prefix and draft-only PR rule, but it does not itself know whether a task was approved.

```js
const branch = await bridge.createDevelopmentBranch(
  'gantry/aria-personal-ai-ui-task-123',
  'main'
);

const committed = await bridge.writeFileToDevelopmentBranch({
  branch: branch.name,
  path: 'docs/aria-task-notes.md',
  content: 'Implementation notes for the approved task.',
  message: 'Document approved Personal AI task'
});

const pullRequest = await bridge.createDraftPullRequest({
  title: 'Aria: approved Personal AI task',
  body: 'Draft for founder review. No production deployment.',
  head: branch.name,
  base: 'main'
});
```

Never use this bridge to commit secrets, user records, production database exports, session tokens, or private credentials. Do not automatically execute code received in handoff issues. Run tests in an isolated development environment and report the exact commit and test results.

## Required safety boundaries

- Aria uses a separate machine identity and token; never impersonate the founder.
- Development branches must begin with `gantry/aria-` or `handoff/aria-`.
- Pull requests created by this bridge are always drafts.
- No merge, deployment, production database access, or production secret access.
- Founder approval is required before any repository write operation under the project collaboration policy.
- Revoke the token immediately if the runtime is compromised or the agent no longer needs access.

## Verification checklist

A maintainer should verify from Aria's runtime, without revealing the token:
1. The environment variables are present (report presence only).
2. A read-only branch listing succeeds.
3. A harmless development branch can be created only after founder approval.
4. A test file can be committed to that approved branch.
5. A draft PR can be opened and linked.
6. No merge or deployment action is available to the agent.

Until these checks are completed by Aria's runtime, the integration status must remain **configured-unverified** or **not-configured**. Passing mocked tests in this repository does not prove Aria's live connection.

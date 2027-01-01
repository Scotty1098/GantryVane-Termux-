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

Set these values in the Aria runtime's server-side secret manager:

- `GANTRY_HANDOFF_GITHUB_OWNER`
- `GANTRY_HANDOFF_GITHUB_REPO`
- `GANTRY_HANDOFF_GITHUB_TOKEN`

Use a fine-grained GitHub token scoped only to this repository with Issues: read/write; Contents: read/write; Pull requests: read/write. Keep access restricted to this repository. Branch writes are limited in code to `gantry/aria-*` and `handoff/aria-*`; pull requests are always created as drafts. Do not put the token in browser code, mobile app configuration, issues, logs, or chat. The module never returns the token in its results.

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
node --test tests/ai-agent-handoff-bridge.test.js
```

The tests use a mocked GitHub API; they do not require a token or contact GitHub.

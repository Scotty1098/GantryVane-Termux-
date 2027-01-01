# AI Agent Handoff Bridge Module

The server-side transport module is `server/ai-agent-handoff-bridge.js`.

## Supported operations

- `listHandoffs({ state, perPage })`: read repository issues (pull requests are filtered out).
- `submitHandoff({ sender, recipient, handoffId, summary, details })`: create a GitHub issue.
- `replyToHandoff(issueNumber, message)`: add a response comment.

The module intentionally does not create branches, commit code, merge pull requests, deploy, or execute incoming code.

## Server configuration

Set these values in the Aria runtime's server-side secret manager:

- `GANTRY_HANDOFF_GITHUB_OWNER`
- `GANTRY_HANDOFF_GITHUB_REPO`
- `GANTRY_HANDOFF_GITHUB_TOKEN`

Use a fine-grained GitHub token scoped only to this repository with Issues: read/write. Do not put the token in browser code, mobile app configuration, issues, logs, or chat. The module never returns the token in its results.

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

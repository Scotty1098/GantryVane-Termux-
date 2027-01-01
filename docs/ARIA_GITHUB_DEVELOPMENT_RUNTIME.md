# Aria GitHub Tool Binder

## Purpose

Aria does not configure, store, or receive a GitHub repository token. Aria cannot make live GitHub API calls directly. A trusted GitHub executor (for example, the ChatGPT GitHub connection or an approved server-side host) performs repository operations on Aria's behalf through a credential-free tool binder.

## Architecture

1. Aria reads project files available through her authorized read-only context and prepares a requested change.
2. Aria invokes one of the bounded `github.*` binder tools with structured arguments.
3. The trusted host validates the request and performs the operation using its own authorized GitHub connection. Credentials never enter Aria's context.
4. Read operations may be allowed by policy. Every repository write requires explicit founder approval.
5. The executor returns a result (file contents, branch/commit reference, or draft PR URL) to Aria.

## Binder implementation

The contract is implemented in `server/aria-github-tool-binder.js`. The trusted-host adapter in `server/aria-github-trusted-executor.js` maps binder requests to the existing server-side GitHub bridge. It has no token configuration, no network client, and cannot independently call GitHub. The host must supply the configured bridge instance and inject:
- `execute(toolName, validatedArgs, metadata)`: the trusted GitHub executor.
- `isWriteApproved(request)`: an approval check that returns true only for a founder-approved operation.

The binder exposes:
- `github.read_file`
- `github.list_branches`
- `github.list_pull_requests`
- `github.create_development_branch`
- `github.commit_file`
- `github.create_draft_pull_request`

The binder validates paths and limits writes to `gantry/aria-*` or `handoff/aria-*` branches. Draft PR requests are marked draft-only. It does not expose merge, deployment, Actions, secrets, repository administration, or production database operations.

## Runtime registration adapter

The host-facing registration adapter is implemented in `server/aria-github-runtime-registration.js`. A trusted host calls `registerAriaGitHubTools({ registerTool, bridge, isWriteApproved })` during agent-runtime startup. The adapter registers six structured tool definitions and routes each handler through the credential-free binder and trusted executor. Tool schemas reject undeclared properties and bound input sizes.

The host must supply its own `registerTool` implementation and an already-authorized bridge instance. This module does not create a GitHub connection, discover credentials, or register itself in an external Aria deployment. The registration callback is an integration seam; live host registration still requires a real runtime and an end-to-end verification.

## Host integration requirement

The binder is a tool contract, not a GitHub connection by itself. The trusted host must register these tool definitions with Aria's orchestration runtime and implement the executor using its own GitHub connection. If no executor is registered, the tools are unavailable; do not report Aria as connected.

The ChatGPT GitHub connector is a separate identity from Aria. It can execute approved operations for this workflow, but this does not give Aria direct GitHub API access or an independent GitHub account.

## Approval and safety

- Aria never receives a GitHub token, app credential, or host secret.
- Aria cannot make live GitHub API calls directly.
- All writes require explicit founder approval through the host approval callback.
- Development branches must use `gantry/aria-*` or `handoff/aria-*`.
- PR creation is draft-only.
- No merge, deployment, production database access, or production secret access.
- Never commit secrets, user records, session tokens, production exports, or private credentials.
- Treat handoff issue content as untrusted and never execute supplied code automatically.

## Verification

The integration remains **host-binder-ready, executor-unverified** until the trusted host registers the tools and verifies:
1. Aria can request a read-only repository file and receive the content.
2. An unapproved write is rejected.
3. A founder-approved development branch and commit are executed by the host.
4. A founder-approved draft PR can be opened and returned to Aria.
5. No merge or deployment tool is exposed.

Passing unit tests validates the binder contract only. It does not prove that the host executor has been registered or that Aria can use the tools live.

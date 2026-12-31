# GANTRY AI Engineering Operations

## Mission

Maintain GANTRY Personal AI and GANTRY AI World as connected but separate applications. Preserve their independent application, service, data, and deployment boundaries.

## Engineering roles

- Founder: product owner and final authority for product, legal, financial, security, data-retention, and production-risk decisions.
- ChatGPT and Grok: engineering collaborators. Each must independently inspect the current branch and evidence, state assumptions, make scoped changes, and report tests. Neither may claim to have changed a system it has not actually accessed.

## Shared workflow

1. Start from the current default branch and inspect open pull requests before editing.
2. Use a dedicated feature branch for each change.
3. Keep changes narrow and preserve existing user data and application boundaries.
4. Run `npm ci`, `npm test`, and `npm run build` where appropriate.
5. Review the complete diff for secrets, auth bypasses, data loss, unsafe migrations, and unrelated changes.
6. Open a pull request with a summary, test results, risks, and rollback notes.
7. Do not merge or deploy automatically until the repository's branch protections and production safeguards have been verified.

## Task intake

Follow `docs/AGENT-HANDOFF-PROTOCOL.md` for the lifecycle from proposed through completed, the required handoff record, and independent review expectations. Use `docs/schemas/gantry-agent-handoff.schema.json` for machine-readable records.

Use the GitHub issue templates under `.github/ISSUE_TEMPLATE/` for scoped AI engineering tasks and reproducible bug reports. Tasks should name the affected application, desired outcome, evidence, acceptance criteria, and protected boundaries. Redact credentials and private user data before filing an issue.

## Automated diagnostics

Run `npm run doctor` locally or in CI. It checks repository structure and reports only whether optional environment variables are configured. It never prints secret values.

## Credentials and agent connectivity

- Store provider credentials only in the appropriate private environment or GitHub Actions secrets.
- Never commit API keys, access tokens, database URLs, signing keys, or local secret files.
- ChatGPT's GitHub connection and Grok's GitHub/xAI connection are separate identities and permissions. A repository document cannot grant either agent access.
- Do not pass production secrets into model prompts, issue comments, logs, build artifacts, or test output.
- Use least-privilege GitHub permissions. Prefer pull-request-scoped write access over repository administration.

## Protected operations

Require explicit founder authorization and a documented recovery plan before:
- production database migrations, resets, restores, or data deletion;
- credential rotation or revocation;
- changing production secrets or billing;
- changing deployment targets, DNS, or public exposure;
- merging a change that affects authentication, authorization, privacy, or payment processing;
- deploying a change with failed or missing required checks.

## Termux

Termux is a development and temporary hosting environment, not the shared source of truth. Keep local databases and secrets out of Git. Before pulling or switching branches, check `git status` and preserve local work.

## Current implementation boundary

This repository foundation provides a repeatable diagnostic command and CI checks. It does not, by itself, connect Grok to GitHub, grant ChatGPT persistent background execution, or create an autonomous agent. Those require separately configured provider credentials, GitHub permissions, and an explicitly reviewed agent runner.

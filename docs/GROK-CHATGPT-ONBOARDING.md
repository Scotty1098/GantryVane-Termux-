# Grok and ChatGPT onboarding

## Repository
https://github.com/Scotty1098/GantryVane-Termux-/

## Shared working agreement

The current assignments for Grok, Antigravity, Vane Reviewer, and Virtual Reality Simulator are tracked in `docs/AI-BOT-WORK-QUEUE.md`. Issues #24–27 are separate work lanes; a ticket is not accepted until the assigned agent claims it.

Follow `docs/AGENT-HANDOFF-PROTOCOL.md` for task states, ownership, branch coordination, review evidence, and completion reports. The machine-readable handoff schema is `docs/schemas/gantry-agent-handoff.schema.json`.

Read `docs/AI-ENGINEERING-OPERATIONS.md` before making changes. Both agents must inspect current branches and open PRs, use dedicated branches, run tests/builds, and submit reviewable PRs. Keep Personal AI and AI World separate while preserving their intentional integration.

## Grok connection

Grok must be connected through its own supported GitHub integration or an xAI-powered service configured by the repository owner. Give it access only to this repository and the minimum permissions needed to create branches and pull requests. Do not give it production environment secrets or organization administration.

## Optional independent agent: Google Antigravity

Google Antigravity offers an Individual plan at $0/month with a weekly baseline agent quota. Its current plan lists app, mobile, CLI, and IDE access, plus parallel agents, subagents, browser use, and remote agents. Usage is quota-limited; it is not unlimited.

For GANTRY, use the dedicated review assignment in GitHub issue #27. Connect only this repository and grant the minimum permissions needed. Have the agent review PRs and open its own branch/PR; do not give it production secrets or deployment/database permissions.

Official plan details: https://antigravity.google/pricing/

## ChatGPT connection

ChatGPT can work through its connected GitHub integration when available. This is separate from Grok's connection and does not grant Grok access.

## Handoff context

On a local checkout, run:
```bash
npm run agent:brief
```
The command prints a shareable engineering handoff containing repository state and safe instructions. It does not print environment variable values or credentials.

## Important limitation

A handoff document or script does not itself authenticate Grok, provision an xAI API key, or create a persistent background agent. Those require separate provider-side setup and explicit credential configuration.

# GANTRYVANE Community AI Contributor Program

Welcome! This guide explains how developers using ChatGPT or other coding assistants can contribute to GANTRYVANE.

Repository: https://github.com/Scotty1098/GantryVane-Termux-
Project: GANTRYVANE
Products:
- GANTRY Personal AI — an independently usable personal assistant and mobile/PWA experience.
- GANTRY AI World — a separate online world/game experience connected through approved APIs.

## 1. How to join

1. Read this guide and the repository README, contribution guidance, security policy, and existing pull requests.
2. Open a GitHub issue using the **ChatGPT Contributor Assignment** template. Describe your skills, the area you want to help with, and a small proposed task.
3. Wait for a maintainer to confirm the task and identify relevant files or dependencies. Do not assume an issue is assigned until a maintainer confirms it.
4. Use ChatGPT to plan, inspect, implement, and test the approved task. You remain responsible for reviewing generated code and its effects.
5. Submit a pull request from your own branch or fork. Link the approved issue and explain the changes and test results.

You do not need access to this ChatGPT conversation. The repository and its written documentation are the shared coordination point.

## 2. Suggested contribution areas

### GANTRY Personal AI
- Responsive dashboard and navigation
- Accessible voice and press-to-talk experience
- Notes, files, tasks, reminders, and calendar user interfaces
- PWA and Capacitor/Android usability
- Loading, offline, permission, and connection states
- Documentation and automated tests

### GANTRY AI World
- World interface and navigation
- Simulation visualization and user interactions
- Accessibility and controller usability
- Performance profiling and tests
- Documentation and safe simulation features

### Shared engineering
- Automated tests and CI reliability
- Documentation, setup instructions, and developer tooling
- Bug reproduction and minimal fixes
- Security reviews and accessibility audits

Check existing branches and pull requests before starting. Do not duplicate active work.

## 3. Required isolation and safety rules

- Never commit directly to `main` or another contributor's branch.
- Use a descriptive branch, for example `contrib/<github-username>/<short-task>`.
- Keep each pull request focused on one approved task.
- Do not access, modify, migrate, or delete production databases or user data.
- Do not request, paste, commit, print, or expose API keys, passwords, tokens, signing keys, private certificates, or other secrets.
- Do not change production hosting, environment variables, billing, DNS, or deployment configuration.
- Do not merge, deploy, publish a release, or change access permissions.
- Do not add telemetry, tracking, external network calls, or new permissions without explicit approval and documentation.
- Preserve authentication, account records, password hashes, privacy boundaries, and existing functionality.
- Do not invent backend endpoints. Reuse verified APIs or document the exact proposed contract for the backend maintainers.
- Keep GANTRY Personal AI independently usable; do not make it dependent on GANTRY AI World.
- Do not claim an integration, device feature, AI capability, or test works unless it was actually tested. Clearly label mocks and simulations.
- Follow the repository license and applicable contribution/security policies.

If a task requires privileged access, production data, secrets, a deployment, or a broad architectural change, stop and ask a maintainer.

## 4. Working with ChatGPT

Give ChatGPT the approved issue, this guide, and relevant source files. A useful instruction is:

> Work only on the approved GANTRYVANE issue. Inspect the current repository state before editing. Use an isolated branch. Preserve existing behavior and data. Do not touch production systems, credentials, secrets, hosting, or deployment. Do not invent APIs. Implement the smallest complete change, add relevant tests, run the documented checks, and report every changed file, test result, limitation, and commit SHA. Do not merge or deploy.

AI-generated changes must be reviewed by a human contributor. Never paste secrets or private user information into a prompt.

## 5. Pull request checklist

Every contribution should include:

- What problem it solves and the linked issue
- Scope and user-visible behavior
- Files changed and why
- Tests and commands run, with actual pass/fail results
- Screenshots or recordings for meaningful UI changes, with private information removed
- Backend/API dependencies and any new permissions
- Known limitations and untested environments
- Confirmation that no production systems, credentials, or user data were changed

A pull request is a proposal, not permission to merge or deploy. Maintainers may request changes, decline it, or ask for a smaller follow-up.

## 6. Communication and recognition

Use GitHub issues for assignments, questions, and coordination; use pull request discussions for code review. Be respectful, explain technical decisions, and avoid sharing private information. Contributors may be credited in merged pull requests or release notes at the maintainers' discretion.

## 7. First contribution

Start with a small documentation, accessibility, test, or isolated UI improvement. Do not begin by rewriting core authentication, database, AI orchestration, or deployment systems.

Thank you for helping build GANTRYVANE.

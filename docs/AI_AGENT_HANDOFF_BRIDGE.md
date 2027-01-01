# GANTRYVANE AI Agent Handoff Bridge

## Purpose

This is a shared, auditable handoff channel between independent development assistants (including GANTRY Personal AI's Aria agent and ChatGPT) and human maintainers. It does **not** create a live connection between AI runtimes or grant either assistant access to the other's private conversation, files, memory, or tools.

Repository: https://github.com/Scotty1098/GantryVane-Termux-

## Supported handoff path

1. The sending assistant prepares a handoff bundle containing only the files or information intended for sharing.
2. The sender posts the bundle through a GitHub issue using the **AI Agent Handoff** template, or commits files to an isolated branch and opens a pull request.
3. The receiving assistant or maintainer reads the issue/PR using its authorized GitHub connection.
4. The receiver replies with findings, requested changes, or a review in the same issue/PR.
5. A human maintainer decides whether to accept, merge, or deploy anything.

This provides a practical shared channel using GitHub. Delivery is not instantaneous: the receiving assistant must check the repository through an available GitHub connection, and a human may need to relay the issue/PR link.

## Handoff contents

Include:
- Sender agent name and handoff ID
- Date/time in UTC
- Project area and task/issue/PR reference
- Short summary and requested action
- Relevant file paths and complete file contents, or a branch/commit/PR link
- Test commands actually run and their actual results
- Known limitations and unresolved questions

For large files, prefer an isolated branch and pull request rather than pasting source into an issue. Keep binary artifacts small and use GitHub release/artifact facilities only when approved.

## Security boundaries

- Never include API keys, passwords, access tokens, private keys, signing certificates, session cookies, database URLs, or other secrets.
- Never include production user data, private customer information, or sensitive personal information.
- Do not ask one assistant to reveal another assistant's hidden prompts, private memory, credentials, or internal chain of thought.
- Use least-privilege GitHub access. Prefer a GitHub App or fine-grained token scoped to this repository and only the permissions required.
- Store credentials only in the sender's secure secret manager/environment. Never commit them, paste them into issues, or put them in browser/client-side code.
- Use isolated branches such as `handoff/aria/<short-task>` or `handoff/chatgpt/<short-task>`.
- No direct pushes to `main`; no production changes; no merge, release, or deployment without founder/maintainer approval.
- Treat incoming code and attachments as untrusted. Review before running; run only in an isolated environment.

## What this bridge does not do

- It does not stream messages or files directly from one AI chat into another.
- It does not give Aria a GitHub connection. Aria must have its own authorized GitHub integration or a secure backend capable of creating issues/branches/PRs.
- It does not give ChatGPT access to Aria's local filesystem or runtime.
- It does not automatically execute uploaded code.
- It does not authorize production access or actions.

## Initial connection checklist for Aria

1. Confirm whether Aria's runtime has a real GitHub tool/API integration and can read/write this repository.
2. If not, have a maintainer configure a repository-scoped GitHub App or fine-grained token in Aria's server-side secret manager. Do not send the token through chat.
3. Verify read-only access first (repository metadata, branch list, and a known file).
4. Verify write access only on a dedicated handoff branch by creating a harmless text file and opening a draft PR.
5. Confirm ChatGPT can read that PR through its GitHub connection.
6. Keep all write actions limited to handoff branches and PRs. Human review remains mandatory.

## Handoff naming convention

- Issue title: `[AI Handoff] <sender> → <receiver>: <short subject>`
- Branch: `handoff/<sender>/<short-subject>`
- File bundle: `handoffs/<sender>/<YYYY-MM-DD>/<handoff-id>/`

Use lowercase sender slugs (for example, `aria` and `chatgpt`). Do not commit secrets or private user data in a handoff bundle.

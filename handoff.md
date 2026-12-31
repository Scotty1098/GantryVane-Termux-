# GANTRYVANE — Shared AI Handoff

> Shared working brief for the founder and AI coding/review assistants (ChatGPT, Gemini, Grok, Antigravity, Cursor).
> Keep this file concise and update the **Current handoff** section after each meaningful work session.
> Never put API keys, passwords, tokens, private keys, database URLs, keystore data, or personal user data in this file.

## Product boundaries

- **GANTRY Personal AI** is a standalone phone app/PWA and must remain usable without AI World.
- **GANTRY AI World** is a separate online persistent simulation product, planned for PS5 / PS VR2 compatibility.
- The products may share identity and permissioned APIs, but keep their application services and databases separated.
- Preserve existing Personal AI accounts, password hashes, and production data. Back up and verify before any migration or destructive change.
- Do not enable billing or implement Stripe checkout yet. Preserve the agreed future AI World tiers: Free Explorer ($0), Basic ($9.99/month), Advanced ($19.99/month), Premium ($29.99/month). Console billing must follow PlayStation requirements.

## Repository and known deployment references

- Repository: https://github.com/Scotty1098/GantryVane-Termux-
- Production Render URL (verify before relying on it): https://gantryvane-termux.onrender.com
- Demo Render URL (verify before relying on it): https://gantryvane-personal-ai-demo.onrender.com
- Railway work is in progress; do not assume the Railway PostgreSQL connection or sign-in is verified until tested against the deployed service.
- Never copy deployment secrets into GitHub, issues, PR comments, prompts, or this file. Configure secrets directly in the hosting provider's secret/environment-variable interface.

## Current handoff — 2026-12-31

### Immediate priority
Get GANTRY Personal AI working reliably in the demo/target hosting environment, especially the PostgreSQL connection and authenticated sign-in. Keep production data and accounts protected.

### Recent GitHub work visible at handoff time
- **PR #21 — Prepare GANTRY for Railway hosting**: open, draft. Hosting compatibility changes only; verify Railway variables, PostgreSQL connectivity, and sign-in before cutover.
- **PR #23 — Add GANTRY dual-agent handoff protocol**: open, draft. Adds a traceable handoff lifecycle, schema, validator, and tests. This root file is the lightweight shared project brief; PR #23 remains the more formal protocol.
- **PR #20 — Add GANTRY TV with speaking AI presenter**: open, draft.
- **PR #14 — Add realistic adult AI residents, lighting, and quality tiers**: open.
- **PR #10 — Add a founder device bridge with confirm tokens and Emergency Stop**: open.
- **PR #8 — Link Personal AI to AI World, Academy, Live Notes, and entitlements**: open.
- Other open PRs may exist; always refresh GitHub before making merge or deployment decisions.

### Next actions
1. Refresh open PR status and CI checks. Do not merge based only on this summary.
2. Review PR #21 and verify the Railway deployment configuration and database connection safely.
3. Test demo health, database connectivity, registration/login, session persistence, and core Personal AI chat.
4. Keep production and demo environments separate; do not copy production secrets or data into demo.
5. After each work session, update this section with the commit/PR, files changed, tests run, deployment verified/not verified, blockers, and the single next action.

## Handoff update template

Copy this block and replace it after a work session:

- **Date/time (UTC):**
- **Agent/contributor:**
- **Branch / PR / commit:**
- **Goal:**
- **Changes made (files):**
- **Tests/builds run and results:**
- **Deployment checks:** (name environment; state exactly what was and was not verified)
- **Blockers / risks:**
- **Next action:**

## Instructions for AI contributors

- Read this file and the relevant PR/issue before changing code.
- Inspect the current branch and working tree; do not assume this summary is newer than GitHub.
- Make focused, reviewable changes. Do not silently merge PRs, deploy, rotate secrets, change billing, migrate databases, or modify production data.
- Report exact files changed, commands/tests run, results, commit/PR links, and remaining risks.
- If information conflicts, trust current repository code, GitHub status, and verified deployment evidence over this summary; then update this file.

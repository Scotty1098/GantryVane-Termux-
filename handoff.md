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

### PR #21 live review — 2026-12-31
- PR: https://github.com/Scotty1098/GantryVane-Termux-/pull/21
- State at review: OPEN, DRAFT, not merged. Head branch: `migration/railway-hosting`; head SHA: `77ed4bed2abec84673f6704b37460deac82d0ab4`.
- Five files changed. GitHub API returned zero check runs and zero commit statuses for this exact head SHA. This is **not** a passing CI result; checks are not evidenced. Refresh before any merge decision.
- `server/index.js` binds to `process.env.PORT` and defaults to `0.0.0.0`; this hosting requirement appears satisfied.
- The PR removes the hard-coded Render origin and keeps `PUBLIC_BASE_URL` as the explicit allowed web origin.
- The PR does not modify the PostgreSQL implementation or establish successful Railway database connectivity. Do not treat the PR as a database fix or deployment verification.
- Current PostgreSQL adapter in `server/pg-database.js` uses a worker-thread `pg.Client`, not a connection pool. `server/pg-worker.js` creates one Client and connects once; no pool/reconnect policy is visible in these files.
- TLS configuration in `server/pg-database.js` currently sets `rejectUnauthorized: false` for non-local connection strings. This disables certificate verification and needs a secure provider-compatible TLS configuration before production use. Do not weaken TLS further.
- Authentication returns a bearer token in the JSON response; `server/index.js` stores only a hash of the session token in the sessions table. The inspected login/register handlers do not set an HTTP cookie. Therefore SameSite/Secure cookie settings are not the current session mechanism.
- CORS currently allows the `Authorization` and `Content-Type` headers but does not set `Access-Control-Allow-Credentials`. This is compatible with bearer-token requests that do not use cross-origin cookies. Verify the actual frontend/API origins and browser request before changing CORS.
- The database bootstrap uses `CREATE TABLE IF NOT EXISTS` and guarded additive schema changes in inspected files; no destructive drop/overwrite of the users table was found in the reviewed bootstrap path. This is not a substitute for reviewing every migration or running a non-production migration test.
- No production or demo environment variables, databases, accounts, or data were changed during this review.

### Authentication failure triage — pending deployment evidence
Classify the failing request before editing:
1. **DB / server:** `/api/health` fails or reports unexpected storage; logs show connection refused, TLS/certificate, authentication, worker startup, SQL, or query timeout errors.
2. **Registration/login handler:** request reaches `/api/auth/register` or `/api/auth/login` but returns 4xx/5xx. Capture status and redacted response JSON; do not include email, password, token, or database details.
3. **Browser CORS:** DevTools reports a CORS/preflight failure or the OPTIONS/POST response lacks the expected `Access-Control-Allow-Origin` / `Access-Control-Allow-Headers`.
4. **Session persistence:** auth POST returns 2xx and a token, but subsequent API requests fail with 401. Check whether the frontend stores the token and sends `Authorization: Bearer …`; do not share the token.
5. **Account state:** login returns 401 (invalid credentials) or 403 (inactive account). Do not reset, promote, or modify production users during diagnosis.

Evidence still needed from the founder: which environment (demo Render or Railway), redacted server log lines at the exact attempt, DevTools request URL path + method + status, response JSON with secrets/PII removed, and request/response header names and non-sensitive values. Never paste Authorization values, cookies, passwords, tokens, or DATABASE_URL.

### Recent GitHub work visible at handoff time
- **PR #21 — Prepare GANTRY for Railway hosting**: open, draft; reviewed above.
- **PR #23 — Add GANTRY dual-agent handoff protocol**: open, draft. Adds a traceable handoff lifecycle, schema, validator, and tests.
- **PR #20 — Add GANTRY TV with speaking AI presenter**: open, draft.
- **PR #14 — Add realistic adult AI residents, lighting, and quality tiers**: open.
- **PR #10 — Add a founder device bridge with confirm tokens and Emergency Stop**: open.
- **PR #8 — Link Personal AI to AI World, Academy, Live Notes, and entitlements**: open.
- Other open PRs may exist; always refresh GitHub before making merge or deployment decisions.

### Next actions
1. Obtain redacted demo/Railway server logs and DevTools evidence for one registration or login attempt.
2. Identify whether the failure is database connectivity, handler logic/account state, CORS, or bearer-token persistence.
3. Make a minimal fix on a non-production branch and run relevant tests/builds; do not merge or deploy without current CI and founder approval.
4. Verify demo health, database connectivity, registration/login, session persistence, and core Personal AI chat.
5. Keep production and demo environments separate; do not copy production secrets or data into demo.
6. After each work session, update this section with the commit/PR, files changed, tests run, deployment verified/not verified, blockers, and the single next action.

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

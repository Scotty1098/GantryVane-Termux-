# GANTRY Personal AI

GANTRY Personal AI is a free personal assistant. Every signed-up user gets the available features. There are no subscriptions, paid tiers, or in-app purchases.

The Node.js + Express backend serves the web app, API, privacy policy, terms, and account-deletion page. The Android app is a Capacitor wrapper (`com.gantryvane.personalai`) that loads the Render deployment.

AI World and the GantryVane studio tabs are part of this app. After the free GANTRY sign-in, **Enter AI World** opens `/world/#/world`. The studio keeps its own look, phone navigation, and guardrails.

Each signed-in Personal AI can join AI World with its own presence. **AI World Academy** (`/world/#/academy`) stores a labeled curriculum in the database, tracks per-user lesson progress, and lets Personal AI chat retrieve what that user learned. **AI World Control** (`/world/#/world-control`) lets each user manage their own Personal AI participation. Founders can run, pause, or step the shared simulation.

**AI World Live Notes** are public at `GET /api/world/live-notes` and on the World Notes segment of the Notes tab. Anyone can read them, signed in or not. Private user data is scrubbed. A Personal AI join is posted publicly only after the user opts in. Signed-in users can queue resident jobs with `/job` or plain language. Jobs are rate-limited, concurrency-limited, and capped daily.

Every Personal AI is bound to an AI World resident through `GET/POST /api/world/assign-personal-ai`. Academy tutors are listed at `GET /api/world/tutors` and stay free even when the paywall is on. See `docs/world-api.md`.

The 3D world uses adult human resident avatars with a visible AI badge. Quality tiers are low, medium, and high. Asset licenses are in `world/assets/LICENSES.md`. Performance notes are in `docs/realistic-world-performance.md`.

The founder device bridge lives at `/world/#/devices`. Devices start disabled. Every hardware action needs a preview and a single-use confirmation bound to the action parameters. Emergency Stop aborts in-flight work. Secrets stay on the server.

AI World paid gating is off unless `WORLD_PAYWALL_ENABLED=true`. When it is on, the server reads `user_entitlements` and treats expired rows as Visitor. Founder and reviewer accounts always get the Pass. This code never charges anyone.

## Run locally

```bash
npm install
npm run build
npm start
```

Then open `http://127.0.0.1:3000`.

For frontend live-reload during development:

```bash
npm start
npm run dev
```

## Run in Termux

Scott can update and run the same Node server on Android Termux:

```bash
git pull origin main
npm install
npm run build
npm start
```

`npm start` runs `node server/index.js`. Do not add native Node modules that cannot compile in Termux. The database uses `sql.js`, which does not need a native compile step.

Copy `.env.example` to `.env` if you want local values. Never commit `.env` or API keys.

## Environment variables

| Variable | Required? | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Preferred for AI replies | Google Gemini API key. If set, Gemini is the primary provider for chat, AI World residents, research, and helpers. |
| `GEMINI_MODEL` | Optional | Gemini model name. Defaults to `gemini-3.5-flash-lite`. |
| `OPENAI_API_KEY` | Fallback for AI replies | Used only when `GEMINI_API_KEY` is unset. If both are missing, the server still starts and chat shows a clear unavailable message. |
| `OPENAI_MODEL` | Optional | OpenAI model name. Defaults to `gpt-4o-mini`. |
| `AI_API_KEY` | Optional | Generic OpenAI-compatible API key. When set, this overrides Gemini and OpenAI. |
| `AI_BASE_URL` | Optional | Generic OpenAI-compatible base URL. |
| `AI_MODEL` | Optional | Generic model name override. |
| `GANTRY_CONTACTS_ENCRYPTION_KEY` | Optional | 64-character hex key for encrypted phone-contact import. If missing or invalid, the server still starts and contact import stays disabled. |
| `DATA_DIR` | Optional | Directory for `gantryvane.sqlite` when `DATABASE_URL` is unset. Defaults to `./data`. This file storage is ephemeral on Render free tier. |
| `DATABASE_URL` | Required on Render free tier | Hosted Postgres URL, for example from Neon or Supabase. When set, accounts, memories, timeline, and projects survive restarts. When unset, the server falls back to sql.js. |
| `REVIEWER_EMAIL` | Optional | If set with `REVIEWER_PASSWORD`, the server creates this sign-in account on boot if it is missing. |
| `REVIEWER_PASSWORD` | Optional | Reviewer password, 12 to 128 characters. Never commit the real value. |
| `FOUNDER_EMAILS` | Optional | Comma-separated founder emails. Matching accounts become founder only after email verification or approval from an existing founder. Other roles are never demoted. |
| `PORT` | Optional | HTTP port. Defaults to `3000`. Render sets this automatically. |
| `HOST` | Optional | Bind address. Defaults to `0.0.0.0`. |
| `NODE_ENV` | Optional | Set to `production` on Render. |
| `PUBLIC_BASE_URL` | Optional | Public site URL, currently `https://gantryvane-termux.onrender.com`. |
| `AI_WORLD_URL` | Optional | Unused for navigation now. Enter AI World opens the in-app `/world/#/world` studio. |
| `TRUST_PROXY` | Optional | Set to `1` to trust proxy headers. Production and Render enable this automatically. |

## Render

Keep deploying from `main`.

- Build command: `npm ci --include=dev && npm run build`
- Start command: `npm start`
- Health check: `/api/health`

Set `GEMINI_API_KEY` on Render for free Gemini replies. `OPENAI_API_KEY` is used only when no Gemini key is set. If chat is rate-limited, the app asks the user to try again in a minute. If no key is set, chat and residents still answer with a clear in-app message and the rest of the app stays usable. Check `/api/health`: `services.aiProvider` is `gemini`, `openai`, `custom`, or `null`.

Set `DATABASE_URL` to a hosted Postgres database. Render free tier wipes local files on every restart, redeploy, and spin-down, so sql.js alone will lose accounts. Check `/api/health`: `storage` is `postgres` or `ephemeral-sqlite`.

Set `REVIEWER_EMAIL` and `REVIEWER_PASSWORD` so a Play reviewer account is recreated after a reset. Set `FOUNDER_EMAILS` to the founder sign-in emails so Founder Public Announcements and other founder-only tools unlock. Set `GANTRY_CONTACTS_ENCRYPTION_KEY` if phone-contact import should stay enabled.

## Public pages

- Privacy policy: `/privacy`
- Terms: `/terms`
- Account deletion: `/delete-account`
- Health: `/api/health`

## Tests

```bash
npm test
```

## Android

The GitHub Actions workflow `.github/workflows/android-build.yml` builds a signed release AAB/APK on `workflow_dispatch`. Signing secrets stay in GitHub and should not be changed here.

Version 1.3 adds local printer connections and user-started network discovery. Android asks for nearby Wi-Fi, Wi-Fi state, and multicast so a scan can run only when you press Scan network. Printer keys stay encrypted on the device.

The Capacitor app name is **GANTRY Personal AI**. It loads `https://gantryvane-termux.onrender.com` so the WebView and API stay on the same origin.

Timer alerts use sound and vibration in the app. On Android, Capacitor local notifications can also alert when the app is backgrounded if notification permission is granted. In a plain browser, background alerts stay in-app only.

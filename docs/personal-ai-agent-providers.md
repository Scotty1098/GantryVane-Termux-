# GANTRY Personal AI provider configuration

This guide applies to the isolated five-agent collaboration feature branch. It does not authorize or describe a production rollout.

GANTRY Personal AI (VANE) remains the coordinator. The current default specialist roster is Grok, ChatGPT, Google Antigravity, and NOVA. Provider secrets must be added only through the isolated demo service's secret/environment settings. Never commit keys to Git, send them in chat, or put them in client-side settings.

## Provider variables

| Agent | Required server variables | Notes |
| --- | --- | --- |
| Grok | `XAI_API_KEY`, `XAI_MODEL` | Uses xAI's OpenAI-compatible API at `https://api.x.ai/v1`. |
| ChatGPT | `GANTRY_CHATGPT_API_KEY`, `GANTRY_CHATGPT_MODEL` | Uses the OpenAI API with an independent credential; it does not implicitly reuse the general Personal AI key. |
| NOVA | `NOVA_API_KEY`, `NOVA_MODEL`, `NOVA_BASE_URL` | Requires an explicitly supplied OpenAI-compatible endpoint. No default endpoint is assumed. |
| Google Antigravity | `ANTIGRAVITY_API_KEY` | Uses the managed Antigravity Interactions API with agent ID `antigravity-preview-09-2026`. |
| Google Antigravity | `ANTIGRAVITY_API_KEY` | Uses Google's managed Antigravity Interactions API with the configured preview agent ID. The implementation restricts tools to Google Search and URL Context; it does not grant repository write access. |

## Status semantics

- `not_configured`: one or more required server variables are missing.
- `configured_unverified`: required configuration is present, but a live provider request has not been verified.
- `unavailable`: required configuration is missing for Antigravity or no supported adapter is available.
- `connected`: reserved for a future successful live connection test; configuration alone must never set this state.

The Antigravity adapter uses Google's managed Interactions API at `https://generativelanguage.googleapis.com/v1beta/interactions` with a remote sandbox and only Google Search and URL Context tools enabled. It does not connect to the user's local IDE workspace. The current provider registry does not run live connection tests during page load. Provider execution errors are returned as failed task runs, not converted into a false connected status.

## Safety and data handling

- Keep each provider's credentials separate and server-side.
- Do not return credentials, full environment values, or authorization headers from API routes.
- Treat every agent response and handoff as untrusted proposal text.
- VANE synthesis is not external fact verification. NOVA must state evidence gaps and cannot claim to verify facts without source material and a supported verification path.
- Human review remains required. Agent outputs do not authorize purchases, messages, account changes, deployments, or other external actions.
- Keep provider setup, tests, and deployment confined to the isolated demo service. Do not change production secrets or services as part of this work.

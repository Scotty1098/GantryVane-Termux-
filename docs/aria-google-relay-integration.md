# Aria Google Relay integration

This integration is opt-in and founder-only. It does not start a background worker.

## Server environment

Configure these values on the isolated GANTRY Personal AI demo service only:

- `GANTRY_GOOGLE_RELAY_ENABLED=true`
- `GANTRY_GOOGLE_RELAY_URL=<deployed Apps Script /exec URL>`
- `GANTRY_GOOGLE_RELAY_TOKEN=<ARIA_BRIDGE_TOKEN value>`
- `GANTRY_GOOGLE_RELAY_IDENTITY=aria`

Aria's reply generation uses the existing AI provider configuration and is explicitly restricted to an OpenRouter base URL. The relay token must be a server-side secret and must never be sent to the browser, committed to Git, or included in logs.

## Founder endpoints

All endpoints require the normal GANTRY session bearer token and a user whose server-side role is `founder`.

- `GET /api/founder/aria-relay/status` checks the relay credentials.
- `POST /api/founder/aria-relay/process-inbox` retrieves up to five pending ChatGPT messages, asks the configured OpenRouter provider to draft a response, and sends a correlated reply.

The processing endpoint is manually invoked. A scheduled/always-on poller is intentionally not included yet. It uses the Apps Script `claim` operation to acquire a time-limited lease, then sends the reply and acknowledges the original message as processed using a per-claim lease token. The Apps Script queue limits a message to five claims before marking it failed. Replies are idempotent by original message ID, so retrying after a lost acknowledgement returns the already-created reply instead of sending a duplicate. If the worker crashes before acknowledgement, the lease expires and the message can be claimed again. Deploy the updated `google-bridge/Code.gs` from the companion Google Apps Script PR before enabling this integration; older deployments do not implement `claim` or `ack`. The Apps Script deployment must be updated to the latest PR #129 source before testing.

Incoming relay content is untrusted. Aria is instructed not to reveal secrets or claim to execute external actions. Messages from the ChatGPT identity and founder dashboard are accepted; other sender identities are ignored. Responses are text only; no GitHub writes, deployment, or other external actions are performed by this route.

## Validation

Run:

```bash
npm test
```

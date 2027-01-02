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

The processing endpoint is manually invoked. A scheduled/always-on poller is intentionally not included yet. The current Google Apps Script `poll` operation marks messages delivered before model processing, so a provider outage after polling can leave a message delivered without a reply. Add an explicit lease/acknowledgement protocol to the Apps Script relay before enabling unattended background processing.

Incoming relay content is untrusted. Aria is instructed not to reveal secrets or claim to execute external actions. Responses are text only; no GitHub writes, deployment, or other external actions are performed by this route.

## Validation

Run:

```bash
npm test
```

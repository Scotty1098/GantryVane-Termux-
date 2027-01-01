# Aria OpenAI host runtime

The Personal AI server now assembles Aria's collaboration runtime during startup.

## Demo-host configuration

Set these variables only in the isolated GANTRY Personal AI demo service:

```env
ARIA_OPENAI_ENABLED=true
OPENAI_API_KEY=<server-side secret>
ARIA_OPENAI_MODEL=gpt-4.1-mini
ARIA_AUTONOMY_ENABLED=true
```

Optional worker supervision:

```env
ARIA_AUTONOMY_SUPERVISOR_ENABLED=true
```

The supervisor is an in-process recovery loop, not a platform process manager. Keep the deployment platform's health checks and restart policy enabled.

Never put OPENAI_API_KEY in client-side app configuration, a mobile bundle, source control, logs, or an agent prompt. A configured key is not proof of a working connection; verify a real task round-trip before declaring the provider connected.

## Authenticated task API

All requests require the normal GANTRY Personal AI bearer session.

Submit a task:

```http
POST /api/aria/tasks
Authorization: Bearer <session-token>
Content-Type: application/json

{
  "subject": "Check the latest build",
  "body": "Review the build status and summarize the next steps."
}
```

The server responds with HTTP 202 and a `correlationId` when the task is queued.

Poll for the result:

```http
GET /api/aria/tasks/<correlationId>
Authorization: Bearer <session-token>
```

The result endpoint reads only the inbox associated with the authenticated account. A task may remain queued if background autonomy is disabled or no live provider is available.

## Specialist agents and permissions

Specialist identities must be supplied by trusted server configuration through the `ariaAgentDirectory` startup option. Each enabled entry needs an `agentId` and `providerId`; provider readiness is checked before dispatch. Registering an identity does not connect the provider or execute its tasks.

Capability invocation defaults to denied. The host must explicitly inject an authorization callback before granting an agent access to a capability. GitHub writes remain behind the existing approval gate.

## Health

`GET /api/health` includes a limited `services.aria` summary. The provider state `configured` means only that the host has initialized a client from a server-side credential. It does not mean a successful API call has occurred.

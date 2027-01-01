# Aria OpenAI host runtime

The Personal AI server now assembles Aria's collaboration runtime during startup.

## Demo-host configuration

Aria can use OpenRouter as her primary model provider while keeping direct OpenAI, Grok and Gemini adapters available as separately configured specialist routes. Select the main provider with `ARIA_PRIMARY_PROVIDER`. The value must name a provider client initialized by this trusted host.

To keep OpenRouter as the primary provider in the isolated demo service:

```env
ARIA_PRIMARY_PROVIDER=openrouter
ARIA_OPENROUTER_ENABLED=true
OPENROUTER_API_KEY=<server-side secret>
ARIA_OPENROUTER_MODEL=openai/gpt-4.1-mini
ARIA_AUTONOMY_ENABLED=true
```

Set these variables only in the isolated GANTRY Personal AI demo service. The model ID can be changed to another model available to the OpenRouter account.

```env
ARIA_OPENAI_ENABLED=true
OPENAI_API_KEY=<server-side secret>
ARIA_OPENAI_MODEL=gpt-4.1-mini
ARIA_AUTONOMY_ENABLED=true
```

Optional direct specialist providers (enable only when their credentials are configured in the isolated demo host):

```env
ARIA_GROK_ENABLED=true
XAI_API_KEY=<server-side secret>
ARIA_GROK_MODEL=grok-3-mini
ARIA_GEMINI_ENABLED=true
GEMINI_API_KEY=<server-side secret>
ARIA_GEMINI_MODEL=gemini-2.5-flash
```

OpenRouter, Grok and Gemini use their OpenAI-compatible chat-completions endpoints through trusted server clients. Aria's primary runner uses the provider selected by ARIA_PRIMARY_PROVIDER; specialist routes use the providerId configured for each agent. Vanecompiler remains adapter-injection-only until its supported API contract is supplied; the runtime does not guess its endpoint or protocol. Enabled specialist identities are provided through the trusted `ariaAgentDirectory` startup option or the bounded `ARIA_AGENT_DIRECTORY_JSON` environment setting. Each specialist gets a separate inbox worker and cannot use Aria's tools by default. Specialist workers start only when `ARIA_AUTONOMY_ENABLED=true`.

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

Specialist identities must be supplied by trusted server configuration through the `ariaAgentDirectory` startup option. Each enabled entry needs an `agentId` and `providerId`; provider readiness is checked before dispatch. Registering an identity does not connect the provider or execute its tasks. When an enabled provider client and matching agent route are both present, the host starts an isolated specialist worker that consumes only that agent's inbox and sends correlated results back to Aria. Specialist agents receive no tool definitions by default.

Specialist routes can be configured in the isolated demo host with a bounded JSON environment value (maximum 20 agents):

```env
ARIA_AGENT_DIRECTORY_JSON=[{"agentId":"grok-reviewer","providerId":"grok","role":"reviewer","enabled":true},{"agentId":"gemini-researcher","providerId":"gemini","role":"researcher","enabled":true}]
```

The JSON contains routing metadata only, never API keys. Agent IDs must be unique and must not use the reserved `user-` prefix. Do not add providers that have not been configured with a trusted host client.

Capability invocation defaults to denied. Aria also has a bounded task-planning tool named `aria_plan_task`. It validates up to 24 steps, checks dependency references and cycles, identifies currently runnable steps, and marks high-risk steps as requiring approval. It structures a proposed plan; it does not itself execute steps or approve releases. The host must explicitly inject an authorization callback before granting an agent access to a capability. GitHub writes remain behind the existing approval gate. The server can expose `research.web_search` by injecting a trusted `researchSearchProvider` function into `createAriaServerRuntime`. It can expose `documents.inspect` by injecting an account-scoped `resolveDocument` function. That resolver must enforce ownership and access permissions before returning extracted text; the capability applies content-type and size limits and treats document text as untrusted input. The adapter returns source records with HTTPS URLs, titles and snippets; Aria receives attributed results with an explicit warning that snippets are unverified. No search provider is presumed connected when the adapter is absent. The trusted host can register capability definitions through `capabilityDefinitions` when creating `createAriaServerRuntime`. Each definition supplies an ID, optional label/category/description/risk, and a server-owned `execute` handler. `authorizeCapabilityExecution` must explicitly approve each invocation; otherwise it is denied. The runtime exposes `listCapabilities()` and `invokeCapability()` for host orchestration. Capability status means registered in the host, not that an external service is connected or ready.

## Health

`GET /api/health` includes a limited `services.aria` summary. The provider state `configured` means only that the host has initialized a client from a server-side credential. OpenRouter is not automatically treated as a direct OpenAI, Grok or Gemini connection; each direct provider needs its own credential and explicit enable flag. It does not mean a successful API call has occurred.


## External ChatGPT / MCP connector bridge

The host exposes an authenticated Model Context Protocol endpoint at:

```text
https://<your-isolated-gantry-host>/mcp
```

The endpoint implements the MCP 2025-03-26 Streamable HTTP request shape for initialization, tool discovery, and tool calls over JSON-RPC HTTP. It negotiates only protocol version `2025-03-26`; clients requesting another version receive HTTP 400 with the supported version. For compatibility with clients predating the protocol-version header, an omitted `MCP-Protocol-Version` is treated as `2025-03-26`; if supplied, it must exactly match. The server is stateless and accepts MCP POST requests; it explicitly returns HTTP 405 for the optional GET server-to-client event stream. POST requests must use `Content-Type: application/json` and an `Accept` header containing both `application/json` and `text/event-stream`. Browser-originated requests are rejected unless their exact origin appears in the comma-separated `MCP_ALLOWED_ORIGINS` server environment variable; server-to-server requests without an `Origin` header are accepted. It currently exposes two account-scoped tools:
- `aria_submit_task` submits a task to the authenticated user's Aria and returns a correlation ID.
- `aria_get_task_result` reads results for a correlation ID belonging to that same authenticated account.

### Create a connector credential

A signed-in user creates a dedicated credential through the Personal AI API using their normal session token:

```http
POST /api/aria/connector-tokens
Authorization: Bearer <normal-gantry-session-token>
Content-Type: application/json

{
  "label": "ChatGPT bridge",
  "scopes": ["aria:tasks:submit", "aria:tasks:read"],
  "ttlDays": 30
}
```

The server returns the connector token once. Store it only in the external connector's secure credential store. Do not paste it into a chat, issue, source file, screenshot, or client-side app. The database stores only a SHA-256 hash. Tokens expire after at most 30 days and can be revoked by the owning account:

```http
DELETE /api/aria/connector-tokens/<token-id>
Authorization: Bearer <normal-gantry-session-token>
```

The MCP endpoint authenticates the dedicated token with `Authorization: Bearer <connector-token>`. Set `MCP_ALLOWED_ORIGINS` only if a trusted browser-based MCP client needs to call the endpoint; use exact HTTPS origins, comma-separated, and never use `*`. The token is separate from the user's normal login session and is restricted to the selected scopes. Tokens are not readable again after issuance.

### Connection status and limitations

Adding this endpoint does not automatically connect a ChatGPT account. An MCP-capable client must be configured with the exact HTTPS endpoint and the dedicated credential, and a live initialize / tools-list / task-submit / result-read round trip must pass before the bridge is considered connected. This repository implementation is an authenticated HTTP MCP transport, not yet a verified ChatGPT connection. OpenAI currently documents custom remote MCP server connections on ChatGPT web for Business and Enterprise/Edu workspaces; local Codex hosts document Streamable HTTP with bearer-token support. Confirm the target ChatGPT surface and account/workspace eligibility before attempting setup. The ChatGPT mobile app should not be assumed to support adding arbitrary remote MCP servers. Do not claim a connected state solely because the endpoint exists or a token was issued.

A repository-level end-to-end test now exercises MCP task submission into Aria's account inbox and retrieval of a simulated correlated Aria response. This verifies the bridge path in-process; it does not prove that a deployed provider processed the task or that ChatGPT can connect to the deployed host. The bridge currently provides task submission and result retrieval only. It does not expose arbitrary shell access, unrestricted GitHub writes, device access, account credentials, or production deployment controls. Aria's own model provider remains independently configured (OpenRouter in the current demo setup); this connector does not make ChatGPT a model provider inside Aria.


### In-app credential controls

The Personal AI workspace includes a **ChatGPT ↔ Aria Bridge** panel in the Command Center. A signed-in user can create a credential with task-submit and task-read scopes, copy it once, and revoke it from the same session. The token is held only in the page while displayed and is not written to local storage. The panel shows the current origin's `/mcp` endpoint. It does not claim that a ChatGPT connector has been configured or connected.

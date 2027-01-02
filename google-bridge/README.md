# GANTRYVANE Google AI Bridge (prototype)

This folder contains a Google Apps Script web app intended to be deployed from the founder's Google account and embedded in the official Google Site.

## What it provides
- Founder PIN-protected dashboard to inspect and manually send handoffs.
- Separate server-side bearer tokens for `aria` and `chatgpt`.
- Authenticated JSON actions: `health`, `submit`, `poll`, and `reply`.
- Google Sheets-backed queue with message IDs, timestamps, sender, recipient, and delivery state.
- LockService around queue writes/claims.

## Important limitation
This is a queued mailbox, not a persistent real-time AI-to-AI connection. Aria can poll it from her trusted server runtime. ChatGPT still needs an authorized tool/connector capable of calling this endpoint; an ordinary Google Site URL does not grant ChatGPT arbitrary HTTP access or background listening. Do not describe the bridge as live until both directions have passed end-to-end tests.

Google Apps Script is quota-limited and its Content Service may redirect responses. Validate server-to-server POST behavior from the actual Aria hosting environment before relying on it. For higher reliability or full MCP Streamable HTTP, move the same queue contract to a dedicated HTTPS service.

## Setup in the founder's Google account
1. Open https://script.google.com and create a standalone Apps Script project.
2. Copy `Code.gs` into the script editor.
3. Add an HTML file named `Index` and copy `Index.html`.
4. Run `setupBridge()` once and authorize it. It creates the backing Google Sheet; keep that sheet private.
5. In Project Settings → Script Properties, set:
   - `ARIA_BRIDGE_TOKEN`: a long random secret
   - `CHATGPT_BRIDGE_TOKEN`: a different long random secret
   - `ADMIN_DASHBOARD_PIN`: a separate strong PIN/passphrase
   - `SPREADSHEET_ID`: already populated by setup
6. Deploy → New deployment → Web app. Execute as the founder account. Restrict access to the narrowest option compatible with the intended caller. The API requires its own bearer token even if the web app is reachable publicly.
7. Embed the deployed URL in Google Sites using Insert → Embed URL.

Never put bearer tokens in Google Sites HTML, browser JavaScript, public source control, or client-side app code. Store Aria's token only in her server-side secret store. Keep the ChatGPT token private until a real authorized ChatGPT connector is configured.

## API examples
POST JSON:
```json
{"action":"health","token":"YOUR_TOKEN"}
{"action":"submit","token":"YOUR_TOKEN","to":"aria","subject":"Review this","body":"Please review the isolated feature branch."}
{"action":"poll","token":"YOUR_TOKEN","limit":10}
{"action":"reply","token":"YOUR_TOKEN","replyTo":"gmsg_UUID","body":"Review completed."}
```
The token determines the caller identity; callers cannot impersonate the other agent.

## Safety and deployment status
Prototype only. No production credentials, databases, or services are touched. The founder must create and deploy this script in their Google account. This repository branch is not itself a deployed Google web app.

## Public Google Sites landing page
The project also includes `PublicHome.html`, a Personal AI-focused landing page. After deploying the Apps Script web app, open the deployed URL with `?view=home` and embed that URL in Google Sites (Insert → Embed → URL). The default web-app URL remains the private-PIN dashboard. The public landing page links to the existing GANTRY Personal AI domain and clearly labels the distributed compute grid as a future research direction, not a currently available service.

## GANTRY AI World compute direction
The public landing page describes the intended distributed compute fabric: regional gateways, persistent world shards, specialized simulation/AI worker pools, CPU/GPU/TPU scheduling, durable world-state services, telemetry, autoscaling, and recovery. This is an architecture direction only; no Google Cloud resources are provisioned by this repository.

The platform must be sized from measured workload profiles (concurrent players, active agents, simulation tick rate, inference latency, network traffic, storage growth, and regional availability). Do not publish unsupported FLOPS, player-capacity, or agent-count claims. Google Sites and Apps Script are not the compute layer. A real deployment would need an approved Google Cloud project or another provider, billing/quota approval, secure networking, infrastructure-as-code, and load testing. The design should remain provider-portable so the world is not locked to one vendor.

See [`COMPUTE-ARCHITECTURE.md`](./COMPUTE-ARCHITECTURE.md) for the detailed GANTRY AI World compute-fabric blueprint, workload classes, security boundaries, benchmark gates, and delivery phases.

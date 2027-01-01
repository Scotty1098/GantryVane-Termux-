# GANTRY AI World — Consumer Pricing and Cross-Platform VR Plan

**Status:** Product and implementation baseline; not a promise that every headset is already supported.
**Branch:** `feature/ai-world-civilization-foundation`
**Billing status:** Catalog only. Checkout is not active.
**Scope:** GANTRY AI World consumer subscriptions only. GANTRY Personal AI remains a separate, independently usable product and is not made paid by this plan.

## Product promise

One GANTRY identity and one AI World subscription should follow a user across supported desktop, mobile, and VR clients. A user should not need to buy a second subscription merely because they change headset brands.

AI World is a technology, research, engineering, and AI-collaboration environment—not a game-first product. Paid tiers differentiate research tools, project capacity, and AI/simulation allowances. They do not gate basic headset compatibility.

## Consumer pricing proposal

| Plan | Monthly | Annual (10 months' price) |
|---|---:|---:|
| Free Explorer | $0 | $0 |
| Basic | $9.99 | $99.90 |
| Advanced | $19.99 | $199.90 |
| Premium | $29.99 | $299.90 |

### Free Explorer
- Public AI World exploration.
- Public AI collaborators and research demonstrations.
- Standard cross-device entry where the client is supported.
- Limited usage and project capacity (limits must be defined from measured operating costs before launch).

### Basic
- Personal workspaces and saved projects.
- Expanded AI usage.
- Standard cross-device entry.

### Advanced
- Advanced research laboratories.
- Engineering and blueprint tools.
- Larger project allowances.
- Expanded AI usage.

### Premium
- Highest consumer usage allowance.
- Expanded simulation resources.
- Priority project capacity.
- All Advanced capabilities.

Do not advertise unlimited AI compute or unlimited simulation. Set clear, visible usage allowances and monitor per-user compute cost before launch. The exact quotas should be chosen from load tests and real inference/hosting costs.

## Device compatibility strategy

Use a layered strategy rather than claiming one browser technology works on every headset:

1. **Desktop and mobile web:** responsive 2D/3D entry for supported browsers.
2. **WebXR:** immersive browser entry on headsets and browsers that implement the required WebXR features. Detect actual runtime support at launch, not only user-agent strings.
3. **OpenXR native clients:** primary native integration target for supported standalone and PC VR devices. Certify specific headset/runtime combinations and publish a tested compatibility list.
4. **Platform-specific clients:** build separately where the platform requires it. Apple Vision Pro/visionOS and PlayStation VR2/PS5 must not be represented as supported merely because another OpenXR or WebXR client exists.

Potential target families for evaluation include Meta Quest, PICO, HTC Vive, Valve Index/SteamVR-compatible PC VR, and other OpenXR-capable devices. These are targets for compatibility testing, not a statement that the current build works on all of them.

PlayStation VR2 needs separate decisions for PC-connected use and native PS5 distribution. Native PS5 distribution requires PlayStation platform approval and a dedicated integration/release path. Do not promise native PS5 access until approved and tested.

## Shared experience and account architecture

- Keep the account identity, subscription entitlement, user projects, and world presence synchronized through secure server APIs.
- Keep AI World billing and entitlement records logically separate from GANTRY Personal AI data and billing.
- Store platform/device sessions separately from subscription ownership. A subscription belongs to the user, not a headset.
- Use a shared world protocol for presence, AI collaborators, project artifacts, and permissions. Device clients render and interact with the same authorized world state.
- Support reconnect, session handoff, and graceful degradation when a headset disconnects.
- Use per-device capability negotiation for hand tracking, controllers, room-scale boundaries, spatial audio, passthrough, and performance profiles.
- Provide comfort settings: teleport/snap movement, seated mode, adjustable height, vignette options, and locomotion preferences.

## Billing and entitlement implementation gates

The existing `server/subscription-schema.js` and `server/payments.js` protect the free GANTRY Personal AI product. Do not repurpose or weaken those routes for AI World billing.

The new `server/ai-world-plans.js` is a separate consumer plan catalog only. Before taking money, build a separate AI World billing boundary with:

- Server-side checkout session creation and authenticated user ownership.
- Stripe webhook signature verification against the raw request body.
- Idempotent webhook event handling and payment/subscription state reconciliation.
- Server-side entitlement checks on every protected AI World API and resource.
- Clear renewal, cancellation, refund, failed-payment, and grace-period behavior.
- User-visible plan, renewal date, usage, and cancellation controls.
- Tax, privacy, terms, refund policy, and store-platform billing review.
- No client-supplied plan name, price, entitlement, or payment status may be trusted.
- No billing secrets in browser code or repository files.

Stripe account connection and live checkout require explicit owner authorization. Until that is connected and configured, display plans as proposed or coming soon and do not accept payments.

## Launch sequence

1. Ship Free Explorer and test the experience on desktop/mobile.
2. Establish the first WebXR compatibility matrix from actual headset/browser testing.
3. Deliver an OpenXR native prototype and test Quest/PICO/PC VR runtime combinations.
4. Establish the shared account, project, and presence handoff across devices.
5. Add separate AI World billing and enforce entitlements server-side.
6. Launch paid tiers after compute quotas, support costs, cancellation, refunds, and payment reconciliation are tested.
7. Pursue platform-specific certification and distribution for additional headset ecosystems.

## Success measures

- New-user activation: account creation to first successful world entry.
- VR activation: supported headset detection to completed immersive session.
- Cross-device continuity: users resume the same authorized project and world context on another device.
- Paid conversion: Free Explorer to paid plan, measured by cohort.
- Retention: monthly active subscribers and project activity.
- Cost health: AI/compute cost per active user and gross margin by tier.
- Reliability: session crashes, reconnect success, latency, and headset-specific defect rates.

## Current implementation boundary

The plan catalog is not connected to checkout, does not grant live entitlements, and does not modify GANTRY Personal AI subscriptions. The VR code currently has a WebXR-oriented browser entry foundation; the compatibility matrix and native OpenXR client work remain to be implemented and tested.


## Entitlement foundation

The AI World service now has a separate `ai_world_entitlements` table keyed by GANTRY account ID. It is intentionally separate from Personal AI billing and profile data.

- `GET /api/ai-world/access` requires an authenticated GANTRY account and returns the effective AI World plan, feature list, device-access list, and entitlement status.
- New accounts default to Free Explorer when no AI World entitlement row exists.
- Expired or inactive paid rows resolve to Free Explorer in the access response.
- The endpoint is read-only. It does not accept a plan code from the browser and cannot grant paid access.
- No client endpoint can create or modify paid entitlements.
- Before launch, a billing integration must verify provider webhook signatures, map only approved price IDs to AI World plan codes, make event handling idempotent, and update entitlements only after confirmed provider events. Cancellation, refunds, chargebacks, retries, and period-end expiry must be covered by tests.
- Until that verified billing lifecycle exists, checkout remains disabled and paid memberships are not sold.

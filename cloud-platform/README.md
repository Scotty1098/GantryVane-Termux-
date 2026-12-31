# GANTRY Cloud

GANTRY Cloud is the provider-neutral control plane and deployment platform for GANTRY products. The first milestone is a safe foundation, not a replacement for Render or Railway.

## Product goals
- Render-style managed application hosting, health checks, logs, domains and scaling.
- Railway-style Git-driven builds, deployments, environment configuration and service relationships.
- Hybrid infrastructure initially: Render or another approved provider supplies compute while GANTRY owns the project model, deployment policy, product experience and provider adapters.
- Gradual migration toward GANTRY-operated infrastructure only after reliability, security, cost and operational readiness are demonstrated.

## Product boundaries

| Project | Boundary |
| --- | --- |
| GANTRY Personal AI | Existing accounts, authentication, database and app remain isolated |
| GANTRY AI World | Separate application and backend/data boundary |
| GANTRY New Earth | Separate research platform, workloads and data boundary |
| Partner demos | Dedicated demo projects, accounts, secrets and databases |
| Cloud control plane | Project metadata and deployment records; no product conversation or user data |

The cloud control plane must not read product databases or private user content. It manages infrastructure references and deployment metadata only.

## Architecture
1. Control API — project, service, deployment and audit APIs.
2. Identity and policy — organization membership, scoped roles, short-lived grants and deny-by-default authorization.
3. Project registry — project scope, environment and isolated data/network boundary identifiers.
4. Build service — GitHub webhook verification, source checkout, reproducible build jobs and artifact metadata.
5. Deployment orchestrator — provider-neutral lifecycle and reconciliation.
6. Provider adapters — Render first; Railway-compatible adapter later. Adapter contracts must not leak provider credentials to clients.
7. Secret broker — opaque secret references, encrypted storage and rotation. Never store raw secret values in Git or deployment manifests.
8. Observability — health, logs, metrics, deployment events and audit trail, with tenant-aware access filters.
9. Data services — PostgreSQL for control-plane metadata, object storage for build artifacts, managed backups and restore tests.

## Initial repository implementation
The pure policy layer lives in cloud-platform/core/policy.js. It validates project scopes, isolation boundaries, deployment requests, opaque secret references and time-limited cross-project grants. It is intentionally not wired into Personal AI or AI World request paths.

Run focused tests:
    node --test tests/cloud-platform.test.js

## Hybrid deployment strategy
- Render is the first execution provider for a dedicated GANTRY Cloud sandbox.
- Each product and partner demo receives a separate Render service/project and separate database credentials.
- Do not point a demo at Personal AI, AI World or founder production databases.
- Do not copy production secrets into demo environments.
- Provider credentials stay server-side in a secret manager.
- Deployment promotion is explicit: development → staging → production.
- No automatic production migration, DNS cutover, database migration or service deletion.

## Out of scope
No live cloud service is created by this code. No actual container scheduler, billing, scaling engine, secret vault, provider API integration or managed database service is implemented yet. Those require subsequent reviewed milestones and infrastructure approval.

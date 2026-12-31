# GANTRY Cloud — Architecture and Build Plan

**Status:** Foundation / design baseline  
**Scope:** Render-style hosting plus Railway-style Git deployment  
**Infrastructure:** Hybrid, provider-neutral control plane with approved external compute  
**Production changes:** None authorized by this document

## 1. Architecture principles
- Preserve current GANTRY products and production infrastructure.
- Keep Personal AI, AI World, New Earth and each partner demo as separate projects and security boundaries.
- Deny cross-project access by default.
- Store infrastructure metadata, not product conversations, personal memories, user files or agency data.
- Keep provider credentials and application secrets server-side; clients receive neither.
- Make deployment, rollback, restore and access changes auditable.
- Use adapters so provider-specific APIs do not become the platform's domain model.
- Require explicit approval for production promotion, data migration, DNS cutover and destructive operations.

## 2. Logical architecture

    GANTRY Cloud Console → Control API → Identity and Policy
                                  ├── Project Registry → Control-plane PostgreSQL
                                  ├── Deployment Orchestrator → Build Workers → Artifact Storage
                                  │                         └→ Provider Adapter Interface
                                  │                              ├→ Render Adapter
                                  │                              └→ Future Railway Adapter
                                  ├── Secret Broker
                                  └── Audit and Observability

The provider adapter deploys a service using scoped credentials. The cloud control plane never connects to product databases on behalf of operators.

## 3. Resource model
- Organization: billing and membership boundary.
- Project: product or demo boundary (personal-ai, ai-world, new-earth, partner-demo).
- Environment: development, staging, demo or production.
- Service: web app, API, worker, scheduled task or static site.
- Deployment: immutable source revision, build artifact, environment reference, state and timestamps.
- Secret reference: opaque identifier resolved by the server-side secret broker.
- Grant: explicit source/target project, purpose, capabilities, expiry and audit reference.

Every project has distinct database and network boundary identifiers. A partner demo cannot request founder-data access. Cross-project connections require a live, scoped, expiring grant and must be minimized to the specific capability required.

## 4. Deployment lifecycle
Queued → Building → Deploying → Healthy
                    ↘ Failed
Queued/Building/Deploying → Cancelled

Builds are tied to a commit SHA. Health checks must pass before traffic is switched. A failed deployment leaves the last healthy revision available for rollback. Production promotions require a separate approval step.

## 5. Hybrid provider plan

### Phase A — foundation
- Establish domain model and policy checks.
- Add unit tests for project isolation and deployment input validation.
- Document provider adapter contract and threat model.
- No production app changes or live provider writes.

### Phase B — Render sandbox
- Create a dedicated GANTRY Cloud sandbox service.
- Connect a least-privilege GitHub app/token.
- Add Render adapter for create/update/deploy/status/logs/rollback.
- Use an isolated control-plane database and non-production secrets.
- Verify deployment, health, logs, failure handling and rollback.

### Phase C — Railway adapter
- Implement the same provider interface for Railway.
- Compare reliability, cost, observability, data export and portability.
- Keep service definitions portable and avoid provider-specific application assumptions.

### Phase D — product onboarding
- Register Personal AI, AI World, New Earth and demos as separate projects.
- Start with non-production clones and synthetic data.
- Migrate one service at a time only after backup, restore, compatibility and rollback tests.

### Phase E — GANTRY-operated infrastructure
- Evaluate dedicated compute, container runtime, network isolation, object storage, managed PostgreSQL, secrets vault, monitoring and on-call operations.
- Self-host only when cost, staffing, uptime, security and recovery targets justify it.

## 6. Minimum security controls
- OIDC or equivalent identity; MFA for administrators.
- Role and project-scoped authorization.
- Separate secrets per project and environment.
- Encryption in transit and at rest.
- Signed and verified GitHub webhooks.
- Immutable deployment records and append-only audit events.
- Network egress controls and private service networking.
- Rate limits, resource quotas and abuse protection.
- Automated backup plus scheduled restore drills.
- Dependency and image scanning, SBOMs and provenance.
- No public access to control-plane database, provider tokens or build worker credentials.
- No claim of compliance certification until independently assessed.

## 7. Initial acceptance criteria
- Project boundary validation rejects shared production data.
- Partner demo project rejects founder data access.
- Deployment input validation rejects inline secret values.
- Cross-project connection is denied without a valid scoped and unexpired grant.
- Existing product tests continue to pass.
- No existing production service, database, domain, secret or DNS record is modified.
- Provider sandbox can deploy and rollback a non-production sample before any product is onboarded.

## 8. Explicit non-goals
This milestone does not create live compute, billing, a Kubernetes control plane, global CDN, self-hosted database service or production migration. It creates the safe domain and policy foundation on which those capabilities can be built.

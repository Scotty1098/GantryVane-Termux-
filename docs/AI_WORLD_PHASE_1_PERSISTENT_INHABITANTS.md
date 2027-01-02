# GANTRY AI World — Phase 1 persistent inhabitant foundation

## Scope

This milestone adds the first server-owned persistence layer for AI World inhabitants. It does not replace the existing Three.js scene, client-side settlement systems, Personal AI, or existing account model.

## Data model

- `world_ai_inhabitants`: owner-scoped AI identity, shard identifier, role, lifecycle status, profile JSON, memory JSON, and permission labels.
- `world_ai_activity_events`: append-only activity records linked to an inhabitant, owner, and shard.
- Indexes support owner/shard roster reads and owner/inhabitant activity history.

The first default shard identifier is `earth-main`. Shard identifiers are currently logical namespaces; this milestone does not implement distributed shard hosting or cross-shard transfer.

## Authenticated API

- `GET /api/world/civilization/inhabitants?shard=earth-main`
- `POST /api/world/civilization/inhabitants`
- `GET /api/world/civilization/inhabitants/:id`
- `POST /api/world/civilization/inhabitants/:id/activities`
- `GET /api/world/civilization/inhabitants/:id/activities`

Every query is scoped to the authenticated account. A different account receives a not-found response for another account's private inhabitant records. API payloads are bounded and validated. No delete endpoint is provided, preserving activity history through the API.

## Safety and evidence boundaries

- Creating an inhabitant is record creation only; it does not launch an autonomous agent or execute external actions.
- Permission labels are metadata, not executable grants. A future task runner must enforce permissions server-side before acting.
- Activity payloads can label a result as simulated; this API does not certify research or engineering outcomes.
- No provider credentials are accepted or returned by these endpoints.
- AI World and GANTRY Personal AI continue to share the existing application host in this repository, but this work does not merge their databases or authentication boundaries. A separate AI World service boundary remains future infrastructure work.

## Validation

Automated tests cover authentication, create/list/detail, activity history, account isolation, and invalid/oversized payload rejection. The repository's AI World GitHub Actions workflow is the authoritative build/test check for this branch.

## Next work

1. Add a server-side task and permission evaluator; do not treat metadata labels as authorization.
2. Add lifecycle updates and audited human approvals for consequential actions.
3. Add AI resident scheduling and region-level simulation workers.
4. Connect the world UI to authenticated inhabitant and activity APIs.
5. Add shard metadata, snapshots, recovery, and streaming before scaling population.

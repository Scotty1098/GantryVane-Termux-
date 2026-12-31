# GANTRY Agency AI — Reference Architecture

## Architecture principles

1. **One deployment per agency:** independent tenant, data plane, secrets, keys, and administrators.
2. **Default deny:** every request is authenticated, authorized for a specific resource, and logged.
3. **Separation of duties:** agency administration, security review, case access, and legal disclosure are distinct permissions.
4. **Data minimization:** collect and disclose only what is necessary for an approved purpose.
5. **Human accountability:** AI provides assistance and traceable suggestions, never autonomous enforcement decisions.
6. **Portable deployment:** agencies choose and control their approved hosting environment.

## Logical components

- **Client applications:** mobile/web interfaces, accessible controls, voice input/output.
- **Identity gateway:** agency-approved identity provider, MFA, device/session policy, lifecycle and revocation.
- **Policy enforcement point:** tenant isolation, role/attribute checks, case membership, purpose, and resource scope.
- **AI orchestration service:** model gateway, prompt templates, tool allowlists, output labeling, safety checks, and provider routing.
- **Knowledge service:** retrieval from agency-approved repositories with per-document authorization and source citations.
- **Case workspace:** case records, evidence metadata, attachments, provenance, versioning, and retention controls.
- **Collaboration gateway:** explicit, time-limited, case-scoped sharing between separately approved deployments.
- **Audit service:** append-only security and data-access events exported to agency-controlled monitoring.
- **Data plane:** agency-owned relational database, encrypted object store, backup store, and key-management service.

## Trust boundaries

The public internet, model providers, agency networks, partner agencies, user devices, and administrative consoles are separate trust zones. No component should assume that a request is safe because it originated from an agency network or a logged-in user.

Model-provider requests must be reviewed for data residency, retention, training use, contractual controls, and authorization for the data category. If an approved provider is unavailable, the system must fail closed for restricted data rather than silently sending it to an unapproved provider.

## Authorization model

Use RBAC for broad job functions and ABAC for tenant, case, purpose, classification, jurisdiction, and time constraints. Example roles:
- agency user;
- case contributor;
- case supervisor;
- agency identity administrator;
- security auditor;
- legal disclosure reviewer;
- deployment operator.

Do not create a universal role with access to every case. A deployment operator should not automatically have content access. Founder identity is not an agency role and must not be mapped to one.

## Cross-agency exchange

Sharing requires an approved agreement and a grant specifying source agency, recipient agency, case or dataset, permitted actions, purpose, fields, expiry, and approving officials. Both sides record the transaction. The recipient cannot expand the scope or re-share unless the grant explicitly permits it.

## Data flow

1. User authenticates with the agency identity provider and MFA.
2. Policy gateway validates tenant, role, resource, case membership, purpose, and session.
3. Authorized source content is retrieved with document-level permissions.
4. AI service receives only the minimum necessary context through an approved provider.
5. Output includes source references and an AI-generated label.
6. User reviews and approves any operational use or export.
7. Access, model use, edits, exports, and sharing are recorded in the agency audit system.

## Operational requirements

Use TLS in transit, encryption at rest, managed keys, secrets rotation, secure build pipelines, dependency scanning, signed releases, backup encryption, tested restoration, vulnerability response, and least-privilege service identities. Agencies must set recovery objectives and retention rules before pilot use.

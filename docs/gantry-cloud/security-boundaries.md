# GANTRY Cloud — Security Boundaries

## Trust zones
1. Cloud control plane: project metadata, deployment configuration, provider resource IDs and audit records.
2. Build plane: isolated ephemeral workers with narrowly scoped source and artifact permissions.
3. Provider plane: Render initially; future adapters such as Railway.
4. Product planes: Personal AI, AI World, New Earth and partner demos. Each remains independently secured.
5. Secret plane: server-side secret broker; values are never returned to browser clients or written to repository files.

## Non-negotiable isolation rules
- A project cannot reuse another project's production database credentials.
- A demo cannot connect to founder accounts, conversations, memories, files or production databases.
- New Earth research workloads do not gain access to Personal AI or AI World data by default.
- Cloud administrators manage infrastructure but do not gain product-user content access.
- Product services do not receive Render/Railway account credentials.
- Cross-project access requires a named purpose, minimum capabilities, expiry, approval and audit record.
- Deleting a project requires confirmation and a verified backup/retention policy.

## Threats and mitigations

| Threat | Required mitigation |
| --- | --- |
| Compromised GitHub webhook | Signature verification, replay protection and repository allowlist |
| Malicious build script | Ephemeral isolated worker, no production secrets during build |
| Secret leakage | Secret references, redaction, rotation and access audit |
| Cross-project access | Project-scoped policy and independent data/network boundaries |
| Supply-chain compromise | Lockfile, dependency scanning, artifact provenance and pinned build inputs |
| Failed deploy | Health gate, immutable revisions and rollback |
| Provider outage | Exportable configuration, backups and documented recovery |
| Privileged misuse | MFA, least privilege, just-in-time access and append-only audit |

## Current implementation boundary
The first repository policy module validates project descriptors, deployment inputs and scoped grants. It is not a complete authorization server, secret vault, provider integration or production security control. Passing unit tests is not a security certification.

# Space & Aerospace sign-in portal

GANTRY adds one **Space & Aerospace** sign-in destination with two separate organization choices:

- **NASA** — for personnel whose identity and NASA affiliation are verified through an authorized NASA identity process.
- **SpaceX** — for personnel whose identity and SpaceX affiliation are verified through an authorized SpaceX identity process.

These are separate tenants, not a shared NASA/SpaceX account. Each organization has its own personnel, invitations, workspaces, memberships and audit events. A NASA user cannot see SpaceX workspaces, and a SpaceX user cannot see NASA workspaces. No account or affiliation is pre-created or presumed; onboarding remains pending until the organization authorizes and verifies it.

The portal is an independent aerospace workspace and does not grant access to NASA or SpaceX internal systems, launch controls, spacecraft command systems, mission operations, proprietary data or restricted networks. Any future integration requires the organization's explicit authorization, approved identity provider, security review and scoped connector.

Migration `003_aerospace_portal.sql` creates separate aerospace tenant and identity tables with tenant-scoped PostgreSQL row-level security. Apply it only after migrations 001 and 002 in the dedicated GANTRY Agency/Aerospace database. Live migration, identity-provider integration, organization verification and login UI remain to be implemented and validated.

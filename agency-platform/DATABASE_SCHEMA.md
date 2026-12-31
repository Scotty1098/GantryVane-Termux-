# Agency Platform Database Design

This PostgreSQL 15+ migration is for a dedicated database belonging to one agency deployment. It is not a migration for GANTRY Personal AI, GANTRY AI World, or the founder account.

## Tables
- `agency_tenants`: verified U.S. agency identity and lifecycle.
- `agency_personnel`: agency-local personnel identity, role, and verification state.
- `agency_invitations`: hashed, expiring enrollment tokens.
- `agency_cases`: agency-owned case workspaces and classification labels.
- `agency_case_memberships`: explicit case access grants.
- `agency_cross_agency_grants`: bilateral, case-scoped, expiring sharing approvals.
- `agency_disclosure_requests`: scoped lawful disclosure request and review record.
- `agency_audit_events`: agency-local audit trail.

## Required runtime behavior
1. Authenticate personnel with an agency-approved identity provider and MFA.
2. Start a database transaction and set `SET LOCAL gantry.agency_id = <verified agency id>` before tenant queries.
3. Use a database role that does not own tables and does not have `BYPASSRLS`; do not connect as a superuser.
4. Resolve case membership and action permissions server-side. Never trust tenant, role, or case IDs supplied by the client.
5. Record access, denied attempts, exports, approvals, sharing, and administrative changes in audit events.
6. Keep audit records append-only through a separately controlled database role/trigger policy before production.

## Important limitations
- This migration has not been run against a live PostgreSQL instance.
- Row-level security is defense in depth, not a substitute for application authorization.
- The deployment must test RLS under the exact non-owner application role and transaction pooling mode.
- Agency verification, SSO, MFA, key management, immutable audit export, and deployment isolation still need implementation.
- No classified, CUI, ITAR, CJIS, or other regulated data should be loaded until the agency validates the complete system and provider authorization.
- Founder accounts have no agency role, credentials, or database access.

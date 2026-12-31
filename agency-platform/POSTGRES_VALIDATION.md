# PostgreSQL RLS validation runbook

This procedure is for a **disposable PostgreSQL 15+ test database dedicated to GANTRY Agency AI**. Never run it against Personal AI, AI World, or a live agency database. It creates test roles and fixture records.

## 1. Apply the migration

Connect as a database owner to a newly created, empty test database and apply:

```sh
psql "$AGENCY_TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -f agency-platform/schema/postgres/001_initial.sql
```

## 2. Provision a non-owner test role

As a database administrator, create a dedicated role that does not own the tables and does not have BYPASSRLS. Use a unique role name if the database already has one.

```sql
CREATE ROLE gantry_agency_rls_test NOLOGIN NOSUPERUSER NOBYPASSRLS;
GRANT CONNECT ON DATABASE your_agency_test_database TO gantry_agency_rls_test; -- replace with the actual test database name
GRANT USAGE ON SCHEMA public TO gantry_agency_rls_test;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO gantry_agency_rls_test;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO gantry_agency_rls_test;
```

Do not grant table ownership, superuser, or BYPASSRLS. In an actual deployment, use the agency application's narrowly scoped role rather than this test role.

## 3. Verify role properties

```sql
SELECT rolname, rolsuper, rolbypassrls
FROM pg_roles
WHERE rolname = 'gantry_agency_rls_test';
```

Expected: `rolsuper = false` and `rolbypassrls = false`. Verify the role is not the owner of any agency table:

```sql
SELECT c.relname
FROM pg_class c
JOIN pg_roles r ON r.oid = c.relowner
WHERE c.relname LIKE 'agency_%'
  AND r.rolname = 'gantry_agency_rls_test';
```

Expected: zero rows.

## 4. Two-tenant isolation test

As the database owner, insert two clearly synthetic agency tenants and related personnel/case fixtures. Record their generated IDs. Then connect as `gantry_agency_rls_test` and, **inside a transaction**, set the tenant context with `SET LOCAL gantry.agency_id = '<tenant-A-id>'`.

For each agency table, verify that tenant A can see only A's rows and cannot read or write tenant B's rows. Repeat with tenant B's ID. Include:
- tenants, personnel, invitations, cases and case memberships;
- cross-agency grants (verify only rows where the active tenant is source or recipient);
- disclosure requests and audit events.

Also verify that no tenant context yields no tenant rows, that a forged client-supplied tenant ID is ignored by the application layer, and that changing context outside a transaction cannot leak across pooled connections.

## 5. Append-only audit test

As the non-owner application role, attempt to update and delete a synthetic audit event. Both operations must fail with the migration's append-only trigger exception. Confirm ordinary inserts are permitted only for the active tenant and are recorded with the correct actor and purpose.

## 6. Acceptance criteria

Do not mark this migration production-ready until all of the following pass:
- clean database migration succeeds on PostgreSQL 15+;
- tenant A/B isolation passes for every table under the real non-owner, non-BYPASSRLS role;
- cross-agency grant visibility is limited to source/recipient tenants and is still checked for action, case, status and expiry by the application;
- append-only audit update/delete attempts fail;
- tests pass with the actual connection-pool mode and transaction boundaries;
- provisioning, SSO/MFA, key management, backup/restore, audit export and incident response are separately reviewed.

This runbook does not authorize use of classified, CUI, ITAR, CJIS, criminal justice, or other regulated data. It is not evidence of agency certification or authorization.

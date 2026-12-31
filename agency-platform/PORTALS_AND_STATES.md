# Agency AI sign-in portals and U.S. state coverage

GANTRY Agency AI has three separate sign-in destinations:

1. **Government** — for verified federal, state, county, municipal and other eligible government organizations.
2. **Military** — for verified U.S. military organizations and authorized personnel. A national military tenant may have no state selected; a state-based installation can be associated with its state.
3. **Local Law Enforcement** — for verified state, county, municipal and other eligible local law-enforcement agencies. A state is required.

## All 50 states

Government and local-law-enforcement users select their state before choosing their verified agency. The directory contains all 50 U.S. states. It is a routing directory only: selecting a state does not establish eligibility or grant access.

Each agency must be separately onboarded and verified. Multiple independent agencies can exist in the same state. There is no shared statewide password and no universal login. Personnel authenticate through the agency's approved identity provider and MFA, then receive access only to their own tenant and explicitly assigned workspaces.

## Separation and security

- The three portal types are distinct entry points, not three shared credential pools.
- Portal type, agency tenant, state, identity subject and active status are checked server-side.
- State selection cannot be used to impersonate an agency.
- Cross-agency access remains unavailable unless a specific, active, approved, expiring, action-scoped grant exists.
- Founder/Personal AI identities do not receive agency access.
- No classified, CUI, ITAR, CJIS or other regulated data until the deployment has agency authorization and validated controls.

Migration `002_portals_50_states.sql` adds the state directory, tenant jurisdiction metadata and portal directory views. It must be applied only after migration 001 in a dedicated Agency AI PostgreSQL database. The sign-in UI, identity-provider integrations, agency verification and live database migration remain separate implementation and validation tasks.

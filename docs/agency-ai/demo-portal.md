# GANTRY Agency AI — isolated demo portal

This is a deliberately isolated demonstration shell. It does not use Personal AI or AI World accounts, sessions, databases, or founder privileges.

## Runtime configuration

Set `AGENCY_DEMO_USERS_JSON` in the deployment secret manager to a JSON array of individual demonstration accounts. Example shape (replace all placeholders; do not commit real credentials):

```json
[
  {"email":"reviewer-one@example.gov","password":"REPLACE_WITH_UNIQUE_16_PLUS_CHAR_SECRET","role":"agency-reviewer","tenantId":"demo-agency-a"},
  {"email":"reviewer-two@example.gov","password":"REPLACE_WITH_DIFFERENT_16_PLUS_CHAR_SECRET","role":"agency-counsel","tenantId":"demo-agency-a"}
]
```

Supported roles: `agency-admin`, `agency-counsel`, `agency-analyst`, `agency-trainer`, `agency-reviewer`. Use separate credentials for each person. Users from different agencies must have different tenant IDs. The demo service rejects founder roles and never reads founder identity data.

## Routes

- `GET /agency-demo/` — demo sign-in page.
- `POST /api/agency-demo/login` — individual sign-in; rate-limited.
- `GET /api/agency-demo/me` — current demo identity.
- `GET /api/agency-demo/workspace` — demo module manifest.
- `POST /api/agency-demo/logout` — revoke current session.

Passwords are scrypt-hashed at startup. Session tokens are random, returned only at login, stored as SHA-256 hashes server-side and expire after eight hours. Sessions and user records are in memory: restarting the service revokes all sessions. This is suitable only for a short-lived sample-data demonstration, not production agency identity or casework.

## Boundaries

- Sample content only; no real case, personnel, classified, controlled, CJIS, CUI, ITAR, medical, or other sensitive data.
- No live agency connectors are activated. Connector requests need a separately deployed secret broker, agency authorization, security review, and per-connector implementation.
- Legal content is workflow support, not legal advice or a substitute for counsel.
- Training is illustrative, not accredited or certification-bearing.
- The portal is not evidence of government affiliation, endorsement, or authorization.

Before sending access details, deploy to a dedicated demo service, configure individual accounts through the deployment secret manager, test sign-in/logout on the public HTTPS URL, and verify tenant separation. Do not put passwords in email; send individual one-time onboarding links or credentials through an approved secure channel.

# GANTRY Government, Military and Local Law Enforcement Workspaces

These are independent GANTRY workspaces modeled on publicly described responsibilities and public reference material. They do not confer official status, agency employment, system access, authority or endorsement.

## Government AI
Focus: citizen service information, policy and legislative research, grants, procurement documentation, budget/performance reporting, emergency preparedness, continuity planning, records management, privacy/accessibility review and defensive cybersecurity hygiene.
Sources: USA.gov, Federal Register, Grants.gov, FEMA and CISA.

The assistant prepares drafts and analysis for authorized personnel. It must not autonomously decide benefits, eligibility, enforcement, rights-affecting outcomes or procurement awards. Public and explicitly approved information only.

## Military AI
Focus: non-operational readiness administration, logistics and supply accountability, maintenance records, training administration, personnel services, family support, safety, compliance and lessons-learned documentation.
Sources: Department of Defense public directives, Defense Logistics Agency, Military OneSource and Government Publishing Office.

The assistant is not a combat, targeting, intelligence collection, weapons employment, tactical planning or command-and-control system. Do not process classified, CUI, export-controlled, personal military or operationally sensitive information. Any future defense deployment requires formal authorization, security accreditation and environment-specific review.

## Local Law Enforcement AI
Focus: community engagement, prevention, public policy reference, records completeness, training, de-escalation education, staffing/equipment administration, complaint workflow tracking, audits and accountability reporting.
Sources: DOJ COPS Office, National Institute of Justice, Office of Justice Programs, applicable state law and POST standards.

Prohibited functions: suspect identification, individual criminality prediction/scoring, predictive policing, facial recognition, covert surveillance, automated stops/searches/arrests/charging/bail/sentencing, force recommendations or guilt determinations. The assistant must not make enforcement decisions. Criminal-justice information, including CJIS data, must not be entered until formal authorization and applicable security controls are in place.

## Shared security and execution requirements
- Separate tenant identity, data stores, retrieval indexes, keys, invitations, audit records and access policies for each agency.
- Verify organization and personnel authorization before any agency access; state selection or email domain is not proof.
- Require MFA/SSO as appropriate, least privilege, encryption, retention controls, auditability and incident response.
- Never expose API keys in browser code; all connectors are server-side and approved.
- Cite source URLs and dates; distinguish fact, assumption, estimate and recommendation.
- Human review for consequential, legal, safety-critical and rights-affecting decisions.
- No live integrations, internal systems, classified/CUI/CJIS processing or production deployment are implemented by the current frontend.

## UI status
Three distinct workspace routes, domain task templates, public resource links and local task-brief preparation are implemented. Specialized AI execution, agency identity provider, live connectors and audited tenant-bound retrieval are not connected.

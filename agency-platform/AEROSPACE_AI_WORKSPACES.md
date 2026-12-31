# GANTRY Space & Aerospace Workspaces

## Product structure

The Space & Aerospace entry point contains two independent organization workspaces:
- **NASA** — a research, science, aeronautics, exploration, space-operations and mission-assurance copilot.
- **SpaceX** — a launch, vehicle engineering, reusable systems, Dragon, Starship, Starlink, payload-integration and manufacturing copilot.

These are GANTRY-designed workspaces based on publicly described mission areas. They are not official NASA or SpaceX portals and do not establish affiliation, endorsement, employment or access.

## NASA AI role

The NASA copilot should help authorized users:
1. Discover and summarize public scientific datasets and literature.
2. Draft mission concepts, requirements, assumptions and trade studies.
3. Support Earth/planetary science, aeronautics, robotics and space-technology research.
4. Organize mission operations concepts, communications planning and public mission information.
5. Prepare systems-engineering artifacts: requirements traceability, verification matrices, hazard logs, configuration records and review packages.
6. Produce reproducible analysis plans with source provenance, units, uncertainty and validation notes.

Preferred public source families: NASA Open Data, NASA APIs, NASA mission/directorate pages, JPL Solar System Dynamics and published technical reports. API integrations must use server-side secrets, documented endpoints, caching, rate limits and source timestamps. Check API lifecycle changes before integration; do not build new dependencies on retired endpoints.

## SpaceX AI role

The SpaceX copilot should help authorized users:
1. Research public launch services, mission profiles and published launch information.
2. Draft payload-integration and launch-readiness checklists.
3. Compare publicly documented Falcon, Dragon, Starship and Super Heavy architectures.
4. Organize reusability, inspection, refurbishment and turnaround studies.
5. Support public Starlink and satellite-communications research.
6. Prepare manufacturing, quality, supplier-risk, nonconformance and configuration-control documents.

SpaceX does not provide a generally supported official public developer API for all company operations. Use official public pages and explicitly authorized data feeds. Do not present unofficial community APIs as SpaceX-authoritative, and never scrape private employee or customer systems.

## AI execution contract

The current UI implements workspace-specific task templates and public-source navigation. It does **not** yet execute aerospace AI analysis. The UI must show this honestly until the backend is implemented.

Before enabling AI execution:
- Add separate NASA and SpaceX tenant identity and authorization, MFA/SSO as required, and per-tenant data isolation.
- Implement separate system prompts, tools, retrieval indexes, audit logs and retention policies.
- Route requests through server-side services; never expose API keys in browser code.
- Record source URL, retrieval timestamp, source type, confidence, assumptions and generated output provenance.
- Require human review for safety-critical engineering and mission decisions.
- Do not permit the assistant to command, configure or control spacecraft, aircraft, launch vehicles, satellites, ground stations or mission systems.
- No live telemetry, internal documents, mission-control access or employee data unless the organization explicitly authorizes a secure integration.
- Keep NASA and SpaceX data, accounts, invitations, memberships, audit records and retrieval indexes strictly separated.

## UI implementation status

- Two distinct frontend workspace routes: `#aerospace-nasa` and `#aerospace-spacex`.
- Distinct domain responsibilities and task categories.
- Official public-source links.
- Local task-brief preparation and copy.
- AI execution: not connected.
- SSO/MFA, organization verification, live data connectors, tenant-bound retrieval and audited AI execution: not implemented.

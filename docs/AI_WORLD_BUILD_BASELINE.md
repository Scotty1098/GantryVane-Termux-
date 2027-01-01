# GANTRY AI World — Build Baseline and Civilization Foundation

**Status:** Initial source audit; implementation roadmap, not a completion claim.  
**Branch:** `feature/ai-world-civilization-foundation`  
**Base:** `main`  
**Related tracking issue:** #87

## Purpose

Build GANTRY AI World as a realistic, world-scale technology, research, engineering, and AI-collaboration environment. It is not a game-first product. Users should be able to work with AI specialists, design infrastructure, observe simulated construction and operations, conduct research, and connect their independent GANTRY Personal AI product through permissioned APIs.

## Guardrails

- Keep GANTRY Personal AI independently usable.
- Keep Personal AI and AI World services and databases separate; integrate only through authenticated, permissioned APIs.
- Do not modify production Personal AI services, credentials, or databases as part of this work.
- Preserve existing accounts and user data; any migration requires verified backups and a separately approved migration plan.
- Institutional workspaces are fictional/demo environments unless the institution explicitly authorizes a real integration.
- Founder privileges do not grant agency, government, military, or law-enforcement access.
- Safety-critical designs remain preliminary until reviewed and approved by qualified professionals and relevant authorities.
- Keep human approval, audit trails, tenant isolation, and least-privilege permissions in safety-critical and institutional workflows.

## Initial repository observations

The following files and modules were inspected on the current `main` baseline:

- `world/src/App.tsx`: routes to a substantial set of world, research, engineering, construction, space, and utility modules.
- `world/src/modules/WorldHub.tsx`: large world experience coordinating settlements, citizens, transport, civic systems, economy, weather, space, and the 3D scene.
- `world/src/modules/VillageScene3D.tsx`: Three.js scene with terrain, tile-based buildings, simulated vehicle traffic, and pedestrian agents.
- `world/src/lib/worldModel.ts`: extensive world state and simulation model, including settlements, residents, economy, civic systems, weather, space, and other world features.
- `world/src/lib/globalSettlements.ts`: settlement and regional expansion foundations.
- `world/src/modules/ConstructionHub.tsx` and `world/src/lib/construction.ts`: construction calculations, material estimates, project phases, trade guides, checklists, and 2D sketch functionality.
- `server/blueprints.js`: currently exports SVG blueprint generation and a basic box-shaped STL generator. This is a limited maker-drawing foundation, not a general architectural/engineering design system.
- `agency-platform/access-control.js`: fail-closed agency authorization with an explicit denial for founder-role agency access.
- `government-platform/connectors.js`: connector catalog with explicit scopes, MFA-verified agency-admin approval, expiration, and tenant-sharing restrictions.
- `training-simulations/README.md`: fictional, decision-based government, law-enforcement, military/humanitarian, and joint-team training scenarios with safety boundaries.
- Root `package.json`: build script builds the Personal AI app and the world app; test script runs `tests/*.test.js`.

These observations establish that several foundations already exist. They do not establish that every feature is complete, integrated, deployed, or passing tests. A full test run and deeper route/API audit remain required.

## Target capability map

### 1. World engine and city infrastructure
- Move beyond a small tile-settlement presentation toward scalable regions, districts, roads, parcels, terrain, buildings, and utilities.
- Support streamed/partitioned world areas and performance budgets.
- Support day/night, weather, traffic, pedestrian movement, and persistent simulation state.
- Provide reusable building footprints, floors, rooms, interiors, and service connections.

### 2. AI Blueprint Studio
- Accept natural-language project briefs and structured constraints.
- Generate editable concept layouts and 2D/3D representations for buildings and infrastructure.
- Track dimensions, components, materials, assumptions, revisions, provenance, and collaborators.
- Produce preliminary quantities, cost ranges, schedules, and review checklists.
- Validate geometry and flag missing inputs; do not claim code compliance or certified engineering.
- Export project packages and common exchange formats where supported.

### 3. Construction and public infrastructure
- Simulate sites, crews, equipment, materials, logistics, work stages, inspections, and project progress.
- Reuse a common project model for residential, commercial, industrial, civic, healthcare, and transport projects.
- Add roads, bridges, rail, airports, ports, water, sanitation, energy, communications, and waste systems.

### 4. Healthcare and medical research
- Build simulated hospitals, clinics, emergency departments, laboratories, pharmacies, ambulances, and public-health facilities.
- Model facility layouts, staffing, equipment, patient-flow scenarios, and research workflows.
- Keep all clinical activity simulated and clearly separated from real medical care or records.

### 5. Government and civic administration
- Build simulated civic campuses and workflows for public works, permitting, budgeting, public information, and emergency management.
- Clearly distinguish demo spaces from official government systems and data.

### 6. Police and public safety
- Build simulated stations, dispatch/coordination, forensics, evidence-integrity, de-escalation, and community-safety training.
- No real dispatch, surveillance, enforcement, suspect scoring, or access to agency systems by default.

### 7. Military, aerospace, and defense research
- Build simulated research campuses, logistics, aerospace engineering, disaster response, rescue, and defensive cybersecurity education.
- Exclude autonomous weapons, targeting, offensive operational planning, and real command-and-control.

### 8. Manufacturing, logistics, and energy
- Build factories, warehouses, robotics cells, production lines, inventory, maintenance, quality, and supply-chain simulations.
- Expand existing solar, battery, power, and space research into connected infrastructure systems.

### 9. Education and research ecosystem
- Connect existing schools, learning, programming, mathematics, science, space, environmental, and engineering modules to physical research facilities and shared projects.

### 10. AI workforce and user collaboration
- Introduce specialized AI roles (architect, engineer, planner, estimator, researcher, inspector, operations coordinator, and others).
- Make assignments, agent-to-agent communication, artifacts, decisions, and progress visible to users.
- Require human approval for safety-critical decisions and external actions.

### 11. Personal AI interoperability
- Preserve independent Personal AI operation and data stores.
- Use documented, authenticated, scoped APIs for user-approved collaboration.
- Enforce tenant boundaries, audit events, revocation, and explicit user consent.

## Recommended implementation sequence

1. **Baseline and safeguards:** map current routes, state persistence, APIs, tests, deployment boundaries, and dependencies. Verify the world build and test suite before major changes.
2. **Reusable world/infrastructure model:** define versioned schemas for districts, parcels, buildings, floors, rooms, roads, utilities, projects, and simulation entities. Establish migration/compatibility strategy for existing world saves.
3. **Blueprint Studio vertical slice:** create one project brief, editable site/building concept, preliminary drawing and 3D representation, materials/schedule estimate, revision history, and export. Clearly label assumptions and professional-review requirements.
4. **Construction simulation vertical slice:** place the same project in a site, represent work stages, equipment, materials, and inspection checkpoints.
5. **Hospital campus showcase:** reuse the common building and construction model to create a hospital with departments and simulated workflows.
6. **Reusable institutional templates:** government, public safety, defense/aerospace research, education, and industrial campuses.
7. **Connected city operations:** transportation, utilities, population, economy, weather, and supply chains.
8. **AI workforce:** multi-agent task orchestration, shared artifacts, user-visible collaboration, review, and audit.
9. **Personal AI integration:** implement only after independent operation and service/database boundaries are verified.
10. **Release readiness:** performance, accessibility, mobile/desktop, security, recovery, and deployment validation.

## Immediate next engineering tasks

- Inventory all world modules, route registrations, server endpoints, and existing tests.
- Establish a baseline build/test result and record failures without changing production.
- Trace how world saves are loaded, validated, migrated, and persisted.
- Trace how `VillageScene3D` receives tile data and how scene objects map to world state.
- Identify existing hospital, clinic, police, government, factory, road, and utility tile/entity types before designing replacements.
- Define the shared infrastructure schema and compatibility tests before changing world persistence.
- Build the Blueprint Studio vertical slice on this feature branch only.

## Definition of done for the first vertical slice

A user can create a clearly labeled preliminary project from a brief, edit its dimensions/layout, view a corresponding 3D concept in the world, see material and schedule assumptions, save/reopen revisions, export the project, and place it into a simulated construction site. All data remains in the AI World demo environment, and no production Personal AI data or real institutional system is accessed.

## Explicit non-claims

This document does not claim that the full civilization, advanced AI blueprint generation, hospitals, institutional campuses, or connected AI workforce have already been implemented. It records the source baseline and the work required to build and verify them.

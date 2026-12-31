# Government, Military and Local Law-Enforcement Platform

## Purpose
A configurable, isolated workspace for agency-approved training, public career discovery and authorized integrations. It is not an official government system, academy, recruiter, hiring authority or credentialing body.

## Training research baseline
The curriculum map is informed by public descriptions of:
- FBI Academy basic field training: law, behavioral science, report writing, forensic science, investigative topics, leadership and scenario exercises.
- Nevada POST: academy curriculum, legal procedures, patrol/investigations, performance skills, ethics, community policing, crisis intervention, report writing and continuing education.
- California POST: basic-course learning domains including leadership/ethics, criminal justice, community policing, victimology/crisis intervention and criminal law.
- U.S. Army training doctrine: initial entry training and progressive, career-long professional military education.
- FLETC public course catalog and agency training requirements should be reviewed with agency partners before claiming curriculum alignment.

GANTRY tracks are a high-level curriculum map, not copied official courseware. Each agency must map the material to current doctrine, state POST standards, approved lesson plans, instructors and assessment requirements. Do not claim accreditation or POST/DoD/FBI credit.

## Training capabilities to build
- Academy onboarding, cohort and instructor workspaces.
- Foundational, intermediate and advanced learning paths.
- Scenario-based practice with fictional cases and decision feedback.
- Lesson pages, quizzes, knowledge checks and instructor-led sessions.
- Progress dashboards, attendance records and completion evidence.
- Accessibility, captions, language support and mobile learning.
- Agency-owned course approval, versioning and retention settings.
- Instructor review and learner appeals/corrections.
- No automated hiring, discipline, fitness-for-duty or operational-readiness decisions.

## Recruitment and academy pathways
The initial career directory links to official destinations:
- USAJOBS for federal vacancy search and official applications.
- FBI Jobs for FBI career pathways.
- Nevada POST for academy requirements and official enrollment information.
- Nevada POST online training for current sworn-officer continuing education.

USAJOBS documents a public Search API that requires an API key and required request headers. GANTRY must request its own key, follow the API terms and show public vacancy data with a direct link to the official announcement. Do not scrape logged-in data or submit applications as if GANTRY were USAJOBS.

Application flow:
1. Browse a public opportunity.
2. Read eligibility and the official announcement.
3. Continue to the official agency/USAJOBS/POST application portal.
4. Optionally record a minimal, consented GANTRY interest request for follow-up by an authorized participating agency.
5. Clearly state that an interest request is not an application, offer, academy admission or eligibility determination.

Do not collect SSNs, dates of birth, medical information, biometrics, background-check answers, criminal history or identity documents in the initial GANTRY interest form. Actual applications and background checks belong in the official agency process.

## Connectors: "connect what the agency needs", safely
The connector catalog is extensible, not unlimited or automatically enabled. Each agency can request an integration such as:
- Agency identity provider / SSO.
- Agency LMS / training records.
- Calendar and scheduling.
- Document repository.
- Public recruitment/job feeds.
- Approved case-management metadata, only after legal/security approval.

Every connector requires agency-admin approval with MFA, an explicit purpose, minimum scopes, tenant isolation, expiration, secret-vault storage, logging and revocation. Do not connect personal accounts or third-party systems without their owners' permission. No broad mailbox, device, camera, location, surveillance or unrestricted case-file access. No classified, CUI, CJIS or similarly regulated data until the exact deployment is authorized and independently assessed.

## Security architecture
- Separate tenant, database, encryption keys, identity provider and audit trail for every participating agency.
- No founder access to agency users, cases, training records or private AI sessions.
- No cross-agency sharing by default.
- Least-privilege API scopes, short-lived credentials and revocation.
- Append-only audit events for connector approvals, data access and application referrals.
- Data minimization, retention schedule, access/export/delete workflows and incident response.
- Synthetic demo data only until an agency authorizes a specific data classification and use case.

## Research references
- FBI training: https://www.fbi.gov/investigate/how-we-investigate/training
- FBI new-agent training FAQ: https://www.fbi.gov/about/faqs/what-kind-of-training-does-an-agent-go-through
- Nevada POST academy: https://www.post.nv.gov/training/post-academy/
- Nevada POST curriculum overview: https://www.post.nv.gov/training/post-academy/academy-curriculum-overview/
- Nevada POST CAT II hybrid academy: https://www.post.nv.gov/training/post-academy/cat-ii-hybrid-academy/
- Nevada POST online training: https://www.post.nv.gov/training/online_training/
- California POST basic-course specifications: https://post.ca.gov/regular-basic-course-training-specifications
- U.S. Army TRADOC training pamphlet: https://adminpubs.tradoc.army.mil/pamphlets/TP350-70-13.pdf
- USAJOBS official site: https://www.usajobs.gov/
- USAJOBS Search API tutorial: https://developer.usajobs.gov/tutorials/search-jobs
- USAJOBS API terms and access: https://developer.usajobs.gov/apirequest/

These references are public descriptions and starting points. Agency-specific requirements change and must be verified with the relevant authority before deployment.
